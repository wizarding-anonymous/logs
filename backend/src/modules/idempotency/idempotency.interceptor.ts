import { CallHandler, ExecutionContext, Injectable, NestInterceptor, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Observable, from } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { createHash } from 'crypto';
import { IdempotencyKey } from './idempotency-key.entity';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(@InjectRepository(IdempotencyKey) private readonly repo: Repository<IdempotencyKey>) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const key = req.headers['idempotency-key'] as string | undefined;
    if (!key) return next.handle();
    const userId = req.user?.userId;
    if (!userId) return next.handle();
    const method = req.method;
    const path = (req.originalUrl || req.url || '').split('?')[0];
    const bodyHash = createHash('sha256').update(JSON.stringify(req.body || {})).digest('hex');
    return from(this.repo.findOne({ where: { key, user_id: userId, method, path } })).pipe(
      switchMap((existing) => {
        if (existing) {
          if (existing.request_hash && existing.request_hash !== bodyHash) {
            throw new ConflictException('Idempotency conflict');
          }
          return from(Promise.resolve(existing.response));
        }
        return next.handle().pipe(
          map(async (res) => {
            const entity = this.repo.create({ key, user_id: userId, method, path, request_hash: bodyHash, response: res });
            await this.repo.save(entity);
            return res;
          }),
          switchMap((p) => from(p)),
        );
      }),
    );
  }
}
