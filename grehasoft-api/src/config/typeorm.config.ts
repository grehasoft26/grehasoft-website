import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleAsyncOptions, TypeOrmModuleOptions } from '@nestjs/typeorm';
import {
  buildSharedMysqlOptions,
  resolveDatabaseSettings,
  type ResolvedDatabaseSettings,
} from './database-config';

export const typeOrmAsyncConfig: TypeOrmModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
    const dbConfig =
      configService.get<ResolvedDatabaseSettings>('database') ||
      resolveDatabaseSettings(process.env);

    return {
      ...buildSharedMysqlOptions(dbConfig),
      entities: [__dirname + '/../**/*.entity.{js,ts}'],
      logging: configService.get<string>('nodeEnv') === 'development',
      autoLoadEntities: true,
    };
  },
};
