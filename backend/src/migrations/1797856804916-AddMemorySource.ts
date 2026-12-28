import type{ MigrationInterface, QueryRunner } from "typeorm";

export class AddMemorySource1797856804916 implements MigrationInterface {
    name = 'AddMemorySource1797856804916'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "memories" ADD "source" character varying(20) NOT NULL DEFAULT 'manual'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "memories" DROP COLUMN "source"`);
    }

}
