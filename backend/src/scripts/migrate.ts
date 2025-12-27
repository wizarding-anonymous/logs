import 'reflect-metadata';
import AppDataSource from '../data-source';
import * as argon2 from 'argon2';
import { User } from '../modules/auth/user.entity';
import { DocumentTemplate } from '../modules/dossier/document-template.entity';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const attempts = Number(process.env.MIGRATE_WAIT_ATTEMPTS || 60);
  const delayMs = Number(process.env.MIGRATE_WAIT_DELAY_MS || 2000);
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      await AppDataSource.initialize();
      break;
    } catch (e) {
      lastError = e;
      // eslint-disable-next-line no-console
      console.warn(`[migrate] database not ready (${i}/${attempts}), retrying in ${delayMs}ms`);
      try {
        if (AppDataSource.isInitialized) await AppDataSource.destroy();
      } catch {}
      await sleep(delayMs);
    }
  }
  if (!AppDataSource.isInitialized) throw lastError || new Error('database not ready');

  await AppDataSource.runMigrations();

  const email = process.env.BOOTSTRAP_BACKOFFICE_EMAIL;
  const password = process.env.BOOTSTRAP_BACKOFFICE_PASSWORD;
  if (email && password) {
    const repo = AppDataSource.getRepository(User);
    const existing = await repo.findOne({ where: { email } });
    if (!existing) {
      const password_hash = await argon2.hash(password);
      await repo.save(repo.create({ email, password_hash, locale: 'ru', roles: ['backoffice'] }));
      // eslint-disable-next-line no-console
      console.log(`[seed] backoffice user created: ${email}`);
    } else if (!existing.roles?.includes('backoffice')) {
      existing.roles = Array.from(new Set([...(existing.roles || []), 'backoffice']));
      await repo.save(existing);
      // eslint-disable-next-line no-console
      console.log(`[seed] backoffice role added: ${email}`);
    }
  }

  const templateRepo = AppDataSource.getRepository(DocumentTemplate);
  await templateRepo
    .createQueryBuilder()
    .insert()
    .into(DocumentTemplate)
    .values([
      { code: 'contract', title_ru: 'Контракт', title_cn: '合同', stage_code: 'Contracted', required: true, allowed_uploader_roles: ['importer_admin', 'supplier_manager'] },
      { code: 'specification', title_ru: 'Спецификация', title_cn: '规格书', stage_code: 'Contracted', required: true, allowed_uploader_roles: ['importer_admin', 'supplier_manager'] },
      { code: 'pi', title_ru: 'Proforma Invoice (PI)', title_cn: '形式发票', stage_code: 'Contracted', required: true, allowed_uploader_roles: ['supplier_manager'] },
      { code: 'invoice', title_ru: 'Инвойс (Commercial Invoice)', title_cn: '商业发票', stage_code: 'ExportPrep', required: true, allowed_uploader_roles: ['supplier_manager'] },
      { code: 'packing_list', title_ru: 'Упаковочный лист', title_cn: '装箱单', stage_code: 'ExportPrep', required: true, allowed_uploader_roles: ['supplier_manager'] },
      { code: 'bl_awb', title_ru: 'Коносамент / Авианакладная', title_cn: '提单 / 空运单', stage_code: 'Shipped', required: false, allowed_uploader_roles: ['logistics_agent'] },
      { code: 'export_decl', title_ru: 'Экспортная декларация (КНР)', title_cn: '出口报关单', stage_code: 'ExportPrep', required: false, allowed_uploader_roles: ['supplier_manager', 'customs_broker'] },
      { code: 'inspection_report', title_ru: 'Отчет инспекции (QC)', title_cn: '验货报告', stage_code: 'InspectionDone', required: false, allowed_uploader_roles: ['qc_inspector'] },
      { code: 'cert_docs', title_ru: 'Разрешительные документы (РФ)', title_cn: '认证/许可文件', stage_code: 'ImportCustoms', required: false, allowed_uploader_roles: ['cert_agent', 'customs_broker'] },
    ])
    .orIgnore()
    .execute();

  await AppDataSource.destroy();
}

// eslint-disable-next-line no-console
main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
