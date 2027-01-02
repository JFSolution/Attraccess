import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Which device values the page of a resource shows, and to whom. */
export class ResourceDeviceValues1799500000000 implements MigrationInterface {
  name = 'ResourceDeviceValues1799500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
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
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "resource_device_value"`);
  }
}
