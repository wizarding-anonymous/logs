import { MigrationInterface, QueryRunner } from 'typeorm';

export class MvpExtensions1700000000001 implements MigrationInterface {
  name = 'MvpExtensions1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS rfq_quotes (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        supplier_org_id uuid NOT NULL REFERENCES organizations(id),
        total_price numeric,
        currency varchar(8),
        incoterm varchar(16),
        lead_time_days int,
        note text,
        status varchar(32) DEFAULT 'submitted',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_rfq_quotes_deal_id ON rfq_quotes(deal_id)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS payment_milestones (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        title varchar(255) NOT NULL,
        amount numeric NOT NULL,
        currency varchar(8) NOT NULL,
        due_at timestamptz,
        status varchar(32) DEFAULT 'planned',
        confirmed_by_user_id uuid REFERENCES users(id),
        confirmed_at timestamptz,
        note text,
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_payment_milestones_deal_id ON payment_milestones(deal_id)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS document_templates (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        code varchar(64) NOT NULL UNIQUE,
        title_ru varchar(255) NOT NULL,
        title_cn varchar(255),
        stage_code varchar(64),
        required boolean DEFAULT false,
        allowed_uploader_roles text[] DEFAULT '{}',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS document_comments (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        document_id uuid NOT NULL REFERENCES deal_documents(id) ON DELETE CASCADE,
        author_id uuid REFERENCES users(id),
        body text NOT NULL,
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_document_comments_document_id ON document_comments(document_id)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS certification_checklists (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        status varchar(32) DEFAULT 'pending',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS certification_items (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        checklist_id uuid NOT NULL REFERENCES certification_checklists(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        title varchar(255) NOT NULL,
        status varchar(32) DEFAULT 'pending',
        comment text
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS certification_items`);
    await queryRunner.query(`DROP TABLE IF EXISTS certification_checklists`);
    await queryRunner.query(`DROP TABLE IF EXISTS document_comments`);
    await queryRunner.query(`DROP TABLE IF EXISTS document_templates`);
    await queryRunner.query(`DROP TABLE IF EXISTS payment_milestones`);
    await queryRunner.query(`DROP TABLE IF EXISTS rfq_quotes`);
  }
}

