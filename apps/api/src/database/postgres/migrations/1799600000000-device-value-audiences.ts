import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Who sees a device value is chosen once for the device, no longer for each resource. Where resources differed, the
 * choice that fewest people see stays.
 */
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
    await queryRunner.query(
      `INSERT INTO "device_value_audience" ("provider", "deviceId", "part", "state", "audience")
       SELECT DISTINCT ON ("provider", "deviceId", "part", "state") "provider", "deviceId", "part", "state", "audience"
       FROM "resource_device_value"
       ORDER BY "provider", "deviceId", "part", "state", array_position(ARRAY['managers', 'allowed', 'everyone'], "audience")`,
    );
    await queryRunner.query(`DROP TABLE "resource_device_value"`);
  }

  /** The choices are not given back: nothing says for which resource they were. */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "resource_device_value" (
        "id" SERIAL NOT NULL,
        "resourceId" integer NOT NULL,
        "provider" text NOT NULL,
        "deviceId" text NOT NULL,
        "part" text NOT NULL,
        "state" text NOT NULL,
        "audience" text NOT NULL,
        CONSTRAINT "PK_resource_device_value" PRIMARY KEY ("id"),
        CONSTRAINT "FK_resource_device_value_resource" FOREIGN KEY ("resourceId") REFERENCES "resource"("id") ON DELETE CASCADE
      )`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_resource_device_value_value" ON "resource_device_value" ("resourceId", "provider", "deviceId", "part", "state")`,
    );
    await queryRunner.query(`DROP TABLE "device_value_audience"`);
  }
}
