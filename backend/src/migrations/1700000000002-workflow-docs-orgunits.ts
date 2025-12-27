import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkflowDocsOrgunits1700000000002 implements MigrationInterface {
  name = 'WorkflowDocsOrgunits1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE organizations ADD COLUMN IF NOT EXISTS requisites jsonb`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS org_units (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name_ru varchar(255) NOT NULL,
        name_cn varchar(255),
        address_ru text,
        address_cn text,
        created_at timestamptz DEFAULT now()
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_org_units_org_id ON org_units(org_id)`);

    await queryRunner.query(`ALTER TABLE deal_stages ADD COLUMN IF NOT EXISTS started_at timestamptz`);
    await queryRunner.query(`ALTER TABLE deal_stages ADD COLUMN IF NOT EXISTS completed_at timestamptz`);
    await queryRunner.query(`ALTER TABLE deal_stages ADD COLUMN IF NOT EXISTS last_sla_notified_at timestamptz`);
    await queryRunner.query(`ALTER TABLE deal_stages ADD COLUMN IF NOT EXISTS blocked_reason text`);

    await queryRunner.query(`ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS scan_status varchar(32) DEFAULT 'pending'`);
    await queryRunner.query(`ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS scan_checked_at timestamptz`);
    await queryRunner.query(`ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS metadata jsonb`);

    await queryRunner.query(`ALTER TABLE deal_messages ADD COLUMN IF NOT EXISTS translations jsonb`);
    await queryRunner.query(`ALTER TABLE deal_messages ADD COLUMN IF NOT EXISTS translation_status varchar(32) DEFAULT 'none'`);

    await queryRunner.query(`ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS ip varchar(64)`);
    await queryRunner.query(`ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS user_agent text`);
    await queryRunner.query(`ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS request_id varchar(64)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE audit_log DROP COLUMN IF EXISTS request_id`);
    await queryRunner.query(`ALTER TABLE audit_log DROP COLUMN IF EXISTS user_agent`);
    await queryRunner.query(`ALTER TABLE audit_log DROP COLUMN IF EXISTS ip`);

    await queryRunner.query(`ALTER TABLE deal_messages DROP COLUMN IF EXISTS translation_status`);
    await queryRunner.query(`ALTER TABLE deal_messages DROP COLUMN IF EXISTS translations`);

    await queryRunner.query(`ALTER TABLE deal_documents DROP COLUMN IF EXISTS metadata`);
    await queryRunner.query(`ALTER TABLE deal_documents DROP COLUMN IF EXISTS scan_checked_at`);
    await queryRunner.query(`ALTER TABLE deal_documents DROP COLUMN IF EXISTS scan_status`);

    await queryRunner.query(`ALTER TABLE deal_stages DROP COLUMN IF EXISTS blocked_reason`);
    await queryRunner.query(`ALTER TABLE deal_stages DROP COLUMN IF EXISTS last_sla_notified_at`);
    await queryRunner.query(`ALTER TABLE deal_stages DROP COLUMN IF EXISTS completed_at`);
    await queryRunner.query(`ALTER TABLE deal_stages DROP COLUMN IF EXISTS started_at`);

    await queryRunner.query(`DROP TABLE IF EXISTS org_units`);
    await queryRunner.query(`ALTER TABLE organizations DROP COLUMN IF EXISTS requisites`);
  }
}

