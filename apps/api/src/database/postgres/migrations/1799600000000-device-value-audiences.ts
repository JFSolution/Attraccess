import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Who sees a device value on the resources whose flows use the device. A value without a row is shown to nobody. */
export class DeviceValueAudiences1799600000000 implements MigrationInterface {
  name = 'DeviceValueAudiences1799600000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "device_value_audience" (
        "id" SERIAL NOT NULL,
        "provider" text NOT NULL,
        "deviceId" text NOT NULL,
        "part" text NOT NULL,
        "state" text NOT NULL,
        "audience" text NOT NULL,
        CONSTRAINT "PK_device_value_audience" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_device_value_audience_value" ON "device_value_audience" ("provider", "deviceId", "part", "state")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "device_value_audience"`);
  }
}
