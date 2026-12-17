import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import type { ConfigService } from '@nestjs/config';
import {
  buildSharedMysqlOptions,
  parseDatabaseUrl,
  resolveDatabaseSettings,
} from './database-config';
import configuration from './configuration';
import { typeOrmAsyncConfig } from './typeorm.config';
import cliDataSource from './data-source';

describe('Shared TypeORM DATABASE_URL configuration', () => {
  it('parses Hostinger MySQL DATABASE_URL with percent-encoded password and SSL option', () => {
    const parsed = parseDatabaseUrl(
      'mysql://u513136609_gs_contactuser:MyP%40ss%23word@127.0.0.1:3306/u513136609_gs_contacts?ssl=true',
    );

    assert.equal(parsed.host, '127.0.0.1');
    assert.equal(parsed.port, 3306);
    assert.equal(parsed.user, 'u513136609_gs_contactuser');
    assert.equal(parsed.pass, 'MyP@ss#word');
    assert.equal(parsed.name, 'u513136609_gs_contacts');
    assert.equal(parsed.ssl, true);
  });

  it('never leaks credentials in errors for malformed or unsupported DATABASE_URL values', () => {
    assert.throws(
      () => parseDatabaseUrl('not-a-valid-url-with-SuperSecretPassword123'),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /Invalid DATABASE_URL/);
        assert.doesNotMatch(err.message, /SuperSecretPassword123/);
        return true;
      },
    );

    assert.throws(
      () => parseDatabaseUrl('postgres://user:AnotherSecret99@db.example.com:5432/appdb'),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /Unsupported DATABASE_URL protocol/);
        assert.doesNotMatch(err.message, /AnotherSecret99/);
        return true;
      },
    );
  });

  it('prefers DATABASE_URL over individual DATABASE_* fields and falls back cleanly when unset', () => {
    const withUrl = resolveDatabaseSettings({
      DATABASE_ENABLED: 'true',
      DATABASE_URL:
        'mysql://u513136609_gs_contactuser:hostingerPass@mysql.hostinger.internal:3307/u513136609_gs_contacts',
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: '3306',
      DATABASE_USER: 'root',
      DATABASE_PASSWORD: 'localPassword',
      DATABASE_NAME: 'grehasoft_db',
    } as NodeJS.ProcessEnv);

    assert.equal(withUrl.enabled, true);
    assert.equal(withUrl.hasDatabaseUrl, true);
    assert.equal(withUrl.host, 'mysql.hostinger.internal');
    assert.equal(withUrl.port, 3307);
    assert.equal(withUrl.user, 'u513136609_gs_contactuser');
    assert.equal(withUrl.pass, 'hostingerPass');
    assert.equal(withUrl.name, 'u513136609_gs_contacts');

    const fallback = resolveDatabaseSettings({
      DATABASE_ENABLED: 'false',
      DATABASE_HOST: '127.0.0.1',
      DATABASE_PORT: '3306',
      DATABASE_USER: 'local_user',
      DATABASE_PASSWORD: 'local_password',
      DATABASE_NAME: 'local_db',
    } as NodeJS.ProcessEnv);

    assert.equal(fallback.enabled, false);
    assert.equal(fallback.hasDatabaseUrl, false);
    assert.equal(fallback.host, '127.0.0.1');
    assert.equal(fallback.port, 3306);
    assert.equal(fallback.user, 'local_user');
    assert.equal(fallback.pass, 'local_password');
    assert.equal(fallback.name, 'local_db');
  });

  it('produces identical MySQL options with synchronize:false across runtime TypeORM and CLI DataSource', async () => {
    const prevEnv = {
      DATABASE_ENABLED: process.env.DATABASE_ENABLED,
      DATABASE_URL: process.env.DATABASE_URL,
      NODE_ENV: process.env.NODE_ENV,
    };

    try {
      process.env.DATABASE_ENABLED = 'true';
      process.env.DATABASE_URL =
        'mysql://u513136609_gs_contactuser:unitPass%21@10.0.0.5:3306/u513136609_gs_contacts';
      process.env.NODE_ENV = 'production';

      const appCfg = configuration();
      const mockConfigService = {
        get: (key: string) =>
          key === 'database'
            ? appCfg.database
            : key === 'nodeEnv'
              ? appCfg.nodeEnv
              : undefined,
      } as unknown as ConfigService;

      const runtimeOpts = (await typeOrmAsyncConfig.useFactory!(mockConfigService)) as any;
      const sharedCliOpts = buildSharedMysqlOptions(resolveDatabaseSettings(process.env));

      assert.equal(runtimeOpts.type, 'mysql');
      assert.equal(runtimeOpts.host, sharedCliOpts.host);
      assert.equal(runtimeOpts.port, sharedCliOpts.port);
      assert.equal(runtimeOpts.username, sharedCliOpts.username);
      assert.equal(runtimeOpts.password, sharedCliOpts.password);
      assert.equal(runtimeOpts.database, sharedCliOpts.database);
      assert.equal(runtimeOpts.synchronize, false);
      assert.equal(sharedCliOpts.synchronize, false);
      assert.equal(cliDataSource.options.synchronize, false);
      assert.equal(cliDataSource.options.type, 'mysql');
    } finally {
      process.env.DATABASE_ENABLED = prevEnv.DATABASE_ENABLED;
      process.env.DATABASE_URL = prevEnv.DATABASE_URL;
      process.env.NODE_ENV = prevEnv.NODE_ENV;
    }
  });
});
