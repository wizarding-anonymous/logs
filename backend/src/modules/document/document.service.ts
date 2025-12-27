import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';
import { DealDocument } from './deal-document.entity';
import { DocumentComment } from './document-comment.entity';
import { Deal } from '../deal/deal.entity';
import { AuditService } from '../audit/audit.service';
import { createHash } from 'crypto';
import { AccessContextService } from '../../access/access-context.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class DocumentService {
  private readonly s3: S3Client;
  private readonly s3Public: S3Client;
  private readonly bucket: string;

  constructor(
    @InjectRepository(DealDocument) private readonly docs: Repository<DealDocument>,
    @InjectRepository(DocumentComment) private readonly comments: Repository<DocumentComment>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    private readonly audit: AuditService,
    private readonly access: AccessContextService,
    private readonly bus: EventBus,
  ) {
    this.bucket = process.env.S3_BUCKET || 'docs';
    const region = process.env.S3_REGION || 'ru-msk';
    const credentials = {
      accessKeyId: process.env.S3_KEY || 'dev',
      secretAccessKey: process.env.S3_SECRET || 'devdevdev',
    };
    const internalEndpoint = process.env.S3_ENDPOINT;
    const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT || internalEndpoint;

    this.s3 = new S3Client({
      endpoint: internalEndpoint,
      forcePathStyle: true,
      region,
      credentials,
    });
    this.s3Public = new S3Client({
      endpoint: publicEndpoint,
      forcePathStyle: true,
      region,
      credentials,
    });
  }

  private async allowedDocVisibilities(req: any, dealId: string): Promise<string[]> {
    const isBackoffice = req.user?.roles?.includes('backoffice');
    if (isBackoffice) return ['all', 'importer', 'supplier', 'logistics', 'customs', 'qc', 'cert', 'backoffice'];
    const ctx = await this.access.getDealParticipantContext(req, dealId);
    const participantRole = ctx?.role;
    return ['all', participantRole].filter(Boolean) as string[];
  }

  async upload(
    dealId: string,
    uploaderId: string,
    actorOrgId: string | undefined,
    file: Express.Multer.File,
    meta: { type: string; visibility: string; locale?: string; version_of?: string },
  ) {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');
    if (!meta.type) throw new BadRequestException('type is required');
    const versionOf = meta.version_of || uuid();
    const existingMax = await this.docs
      .createQueryBuilder('d')
      .select('MAX(d.version)', 'max')
      .where('d.deal_id = :dealId', { dealId })
      .andWhere('d.version_of = :versionOf', { versionOf })
      .getRawOne<{ max: string | null }>();
    const nextVersion = (existingMax?.max ? Number(existingMax.max) : 0) + 1;
    const safeName = file.originalname.replace(/[^\w.\-()\s]/g, '_');
    const key = `deal/${dealId}/${meta.type}/${versionOf}/v${nextVersion}-${safeName}`;
    const hash = createHash('sha256').update(file.buffer).digest('hex');
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: { sha256: hash, deal_id: dealId, type: meta.type, version_of: versionOf, version: String(nextVersion) },
      }),
    );
    const entity = this.docs.create({
      deal,
      type: meta.type,
      storage_key: key,
      filename: file.originalname,
      mime: file.mimetype,
      size: file.size,
      visibility: meta.visibility,
      locale: meta.locale || 'ru',
      version: nextVersion,
      version_of: versionOf,
      uploader: { id: uploaderId } as any,
      hash,
    });
    const saved = await this.docs.save(entity);
    await this.audit.append({
      actor_user_id: uploaderId,
      actor_org_id: actorOrgId,
      deal_id: deal.id,
      action: 'DocumentUploaded',
      payload: { doc_id: saved.id, key },
    });
    this.bus.publish('doc.events', 'uploaded', {
      type: 'DocumentUploaded',
      actor: { user_id: uploaderId, org_id: actorOrgId },
      deal_id: deal.id,
      payload: { doc_id: saved.id, type: saved.type, version: saved.version, version_of: saved.version_of, visibility: saved.visibility },
    });
    this.bus.publish('doc.jobs', 'scan', {
      type: 'DocumentScanRequested',
      actor: { user_id: uploaderId, org_id: actorOrgId },
      deal_id: deal.id,
      payload: { doc_id: saved.id },
    });
    return saved;
  }

  async list(req: any, dealId: string) {
    const allowed = await this.allowedDocVisibilities(req, dealId);
    return this.docs.find({
      where: { deal: { id: dealId } as any, visibility: In(allowed) } as any,
      order: { created_at: 'DESC' },
    });
  }

  private async getDocumentForUser(req: any, dealId: string, docId: string) {
    const doc = await this.docs.findOne({ where: { id: docId, deal: { id: dealId } as any } });
    if (!doc) throw new NotFoundException('Document not found');
    const allowed = await this.allowedDocVisibilities(req, dealId);
    if (!allowed.includes(doc.visibility)) throw new NotFoundException('Document not found');
    return doc;
  }

  async getDownload(req: any, dealId: string, docId: string) {
    const doc = await this.getDocumentForUser(req, dealId, docId);
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: doc.storage_key });
    const url = await getSignedUrl(this.s3Public, command, { expiresIn: 600 });
    return { url, filename: doc.filename, mime: doc.mime };
  }

  async listComments(req: any, dealId: string, docId: string) {
    const doc = await this.getDocumentForUser(req, dealId, docId);
    return this.comments.find({ where: { document: { id: doc.id } as any }, order: { created_at: 'ASC' } });
  }

  async addComment(req: any, dealId: string, docId: string, authorId: string, body: string) {
    const doc = await this.getDocumentForUser(req, dealId, docId);
    const c = this.comments.create({ document: doc, author: { id: authorId } as any, body });
    const saved = await this.comments.save(c);
    const ctx = await this.access.getDealParticipantContext(req, dealId);
    await this.audit.append({
      actor_user_id: authorId,
      actor_org_id: ctx?.org_id,
      deal_id: dealId,
      action: 'DocumentCommented',
      payload: { document_id: docId, comment_id: saved.id },
    });
    this.bus.publish('doc.events', 'commented', {
      type: 'DocumentCommented',
      actor: { user_id: authorId, org_id: ctx?.org_id },
      deal_id: dealId,
      payload: { document_id: docId, comment_id: saved.id },
    });
    return saved;
  }
}
