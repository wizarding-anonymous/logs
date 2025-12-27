import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventConsumption1700000000003 implements MigrationInterface {
  name = 'EventConsumption1700000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS event_consumption (
        consumer varchar(64) NOT NULL,
        event_id uuid NOT NULL,
        processed_at timestamptz DEFAULT now(),
        PRIMARY KEY (consumer, event_id)
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS event_consumption`);
  }
}

