import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1700000000000 implements MigrationInterface {
  name = 'Init1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        email varchar(255) UNIQUE NOT NULL,
        phone varchar(50),
        locale varchar(5) DEFAULT 'ru',
        status varchar(32) DEFAULT 'active',
        password_hash varchar(255),
        roles text[] DEFAULT '{}',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        name_ru varchar(255) NOT NULL,
        name_cn varchar(255),
        inn varchar(20),
        ogrn varchar(20),
        address_ru text,
        address_cn text,
        kyb_status varchar(32) DEFAULT 'pending',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS org_members (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role varchar(64) NOT NULL,
        created_at timestamptz DEFAULT now(),
        UNIQUE(org_id, user_id, role)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deals (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        importer_org_id uuid REFERENCES organizations(id),
        supplier_org_id uuid REFERENCES organizations(id),
        title_ru varchar(255) NOT NULL,
        title_cn varchar(255),
        incoterm varchar(16),
        hs_code varchar(16),
        goods_desc jsonb,
        budget numeric,
        status varchar(32) DEFAULT 'draft',
        current_stage varchar(64) DEFAULT 'RFQ',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deal_stages (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        status varchar(32) DEFAULT 'pending',
        sla_due_at timestamptz,
        created_at timestamptz DEFAULT now(),
        UNIQUE(deal_id, code)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deal_participants (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        org_id uuid NOT NULL REFERENCES organizations(id),
        role varchar(64) NOT NULL,
        created_at timestamptz DEFAULT now(),
        UNIQUE(deal_id, org_id, role)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deal_items (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        name_ru varchar(255) NOT NULL,
        name_cn varchar(255),
        hs_code varchar(16),
        qty numeric,
        unit varchar(32),
        price numeric,
        currency varchar(8),
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deal_documents (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        type varchar(64) NOT NULL,
        version int DEFAULT 1,
        version_of uuid,
        storage_key varchar(512) NOT NULL,
        filename varchar(255) NOT NULL,
        mime varchar(128) NOT NULL,
        size int NOT NULL,
        uploader_id uuid REFERENCES users(id),
        visibility varchar(32) DEFAULT 'all',
        locale varchar(8) DEFAULT 'ru',
        hash varchar(255),
        created_at timestamptz DEFAULT now(),
        UNIQUE(deal_id, version_of, version)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS deal_messages (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        author_id uuid REFERENCES users(id),
        body text NOT NULL,
        lang varchar(8) DEFAULT 'ru',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS shipments (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        mode varchar(32),
        carrier varchar(64),
        booking_ref varchar(64),
        eta timestamptz,
        origin varchar(255),
        destination varchar(255),
        status varchar(32) DEFAULT 'ShipmentBooked',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS shipment_events (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
        status varchar(32) NOT NULL,
        ts timestamptz NOT NULL DEFAULT now(),
        location varchar(255),
        note text
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS customs_checklists (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        status varchar(32) DEFAULT 'pending',
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS customs_items (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        checklist_id uuid NOT NULL REFERENCES customs_checklists(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        title varchar(255) NOT NULL,
        status varchar(32) DEFAULT 'pending',
        comment text
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS inspections (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
        status varchar(32) DEFAULT 'pending',
        report_doc_id uuid REFERENCES deal_documents(id),
        summary text,
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id uuid NOT NULL,
        channel varchar(16) NOT NULL,
        payload jsonb NOT NULL,
        read boolean DEFAULT false,
        created_at timestamptz DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        ts timestamptz DEFAULT now(),
        actor_user_id uuid,
        actor_org_id uuid,
        deal_id uuid,
        action varchar(128) NOT NULL,
        payload jsonb,
        hash varchar(255),
        prev_hash varchar(255)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS idempotency_keys (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        key varchar(255) NOT NULL,
        user_id uuid NOT NULL,
        method varchar(16) NOT NULL,
        path varchar(255) NOT NULL,
        request_hash varchar(255),
        response jsonb,
        created_at timestamptz DEFAULT now(),
        UNIQUE(key, user_id, method, path)
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS idempotency_keys`);
    await queryRunner.query(`DROP TABLE IF EXISTS audit_log`);
    await queryRunner.query(`DROP TABLE IF EXISTS notifications`);
    await queryRunner.query(`DROP TABLE IF EXISTS inspections`);
    await queryRunner.query(`DROP TABLE IF EXISTS customs_items`);
    await queryRunner.query(`DROP TABLE IF EXISTS customs_checklists`);
    await queryRunner.query(`DROP TABLE IF EXISTS shipment_events`);
    await queryRunner.query(`DROP TABLE IF EXISTS shipments`);
    await queryRunner.query(`DROP TABLE IF EXISTS deal_messages`);
    await queryRunner.query(`DROP TABLE IF EXISTS deal_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS deal_items`);
    await queryRunner.query(`DROP TABLE IF EXISTS deal_participants`);
    await queryRunner.query(`DROP TABLE IF EXISTS deal_stages`);
    await queryRunner.query(`DROP TABLE IF EXISTS deals`);
    await queryRunner.query(`DROP TABLE IF EXISTS org_members`);
    await queryRunner.query(`DROP TABLE IF EXISTS organizations`);
    await queryRunner.query(`DROP TABLE IF EXISTS users`);
  }
}
