import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateContactSubmissionsTable1765950000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'contact_submissions',
        columns: [
          {
            name: 'id',
            type: 'char',
            length: '36',
            isPrimary: true,
          },
          {
            name: 'enquiry_type',
            type: 'varchar',
            length: '32',
            default: "'general'",
          },
          {
            name: 'name',
            type: 'varchar',
            length: '120',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '254',
          },
          {
            name: 'phone',
            type: 'varchar',
            length: '25',
            isNullable: true,
          },
          {
            name: 'subject',
            type: 'varchar',
            length: '200',
            isNullable: true,
          },
          {
            name: 'message',
            type: 'text',
          },
          {
            name: 'source',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'recipient',
            type: 'varchar',
            length: '254',
          },
          {
            name: 'email_status',
            type: 'varchar',
            length: '16',
            default: "'pending'",
          },
          {
            name: 'email_error',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'smtp_message_id',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'retry_count',
            type: 'int',
            default: 0,
          },
          {
            name: 'created_at',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
          },
          {
            name: 'updated_at',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
            onUpdate: 'CURRENT_TIMESTAMP(6)',
          },
        ],
      }),
      true,
    );

    const indexes = [
      new TableIndex({
        name: 'idx_contact_submissions_email',
        columnNames: ['email'],
      }),
      new TableIndex({
        name: 'idx_contact_submissions_email_status',
        columnNames: ['email_status'],
      }),
      new TableIndex({
        name: 'idx_contact_submissions_created_at',
        columnNames: ['created_at'],
      }),
    ];

    for (const index of indexes) {
      await queryRunner.createIndex('contact_submissions', index);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('contact_submissions', true);
  }
}
