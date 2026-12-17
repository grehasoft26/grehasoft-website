import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ContactSubmission } from '../modules/pages/entities/contact-submission.entity';
import { CreateContactSubmissionsTable1765950000000 } from '../migrations/1765950000000-CreateContactSubmissionsTable';
import {
  buildSharedMysqlOptions,
  resolveDatabaseSettings,
} from './database-config';

const dbSettings = resolveDatabaseSettings(process.env);

export default new DataSource({
  ...buildSharedMysqlOptions(dbSettings),
  entities: [ContactSubmission],
  migrations: [CreateContactSubmissionsTable1765950000000],
});
