import { MigrationInterface, QueryRunner } from 'typeorm';

export class DescripcionPresentacion1796000000000 implements MigrationInterface {
  name = 'DescripcionPresentacion1796000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "presentacion" ADD "descripcion" varchar(255)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "presentacion" DROP COLUMN "descripcion"');
  }
}
