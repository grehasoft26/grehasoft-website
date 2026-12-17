import type { MysqlConnectionOptions } from 'typeorm/driver/mysql/MysqlConnectionOptions';

export interface ResolvedDatabaseSettings {
  enabled: boolean;
  hasDatabaseUrl: boolean;
  host: string;
  port: number;
  user: string;
  pass: string;
  name: string;
  ssl: boolean;
}

function parseBooleanFlag(value: string | undefined): boolean {
  const normalized = (value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function parsePort(rawPort: string | undefined, fallback = 3306): number {
  const parsed = parseInt(rawPort || '', 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 65535) {
    return fallback;
  }
  return parsed;
}

/**
 * Parses a MySQL DATABASE_URL safely without leaking credentials in thrown errors.
 */
export function parseDatabaseUrl(rawUrl: string): {
  host: string;
  port: number;
  user: string;
  pass: string;
  name: string;
  ssl: boolean;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(
      'Invalid DATABASE_URL format. Expected mysql://username:password@host:port/database',
    );
  }

  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
    throw new Error(
      'Unsupported DATABASE_URL protocol. Expected mysql:// or mysql2://',
    );
  }

  const host = parsed.hostname;
  const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  const user = decodeURIComponent(parsed.username);
  const pass = decodeURIComponent(parsed.password);
  const port = parsed.port ? parsePort(parsed.port, 3306) : 3306;

  if (!host || !name) {
    throw new Error(
      'Invalid DATABASE_URL: hostname and database name are required.',
    );
  }

  const sslParam =
    parsed.searchParams.get('ssl') ||
    parsed.searchParams.get('sslmode') ||
    parsed.searchParams.get('ssl-mode') ||
    '';
  const ssl = ['true', '1', 'required', 'verify_ca', 'verify_identity'].includes(
    sslParam.trim().toLowerCase(),
  );

  return { host, port, user, pass, name, ssl };
}

/**
 * Resolves database settings from Hostinger DATABASE_URL (preferred) or individual DATABASE_* variables.
 */
export function resolveDatabaseSettings(
  env: NodeJS.ProcessEnv = process.env,
): ResolvedDatabaseSettings {
  const enabled = parseBooleanFlag(env.DATABASE_ENABLED);
  const rawUrl = (env.DATABASE_URL || '').trim();
  const envSsl = parseBooleanFlag(env.DATABASE_SSL);

  if (rawUrl) {
    const parsed = parseDatabaseUrl(rawUrl);
    return {
      enabled,
      hasDatabaseUrl: true,
      host: parsed.host,
      port: parsed.port,
      user: parsed.user,
      pass: parsed.pass,
      name: parsed.name,
      ssl: parsed.ssl || envSsl,
    };
  }

  return {
    enabled,
    hasDatabaseUrl: false,
    host: (env.DATABASE_HOST || 'localhost').trim(),
    port: parsePort(env.DATABASE_PORT, 3306),
    user: (env.DATABASE_USER || 'root').trim(),
    pass: env.DATABASE_PASSWORD || '',
    name: (env.DATABASE_NAME || 'grehasoft_db').trim(),
    ssl: envSsl,
  };
}

/**
 * Shared TypeORM MySQL base options used by both NestJS runtime and migration CLI.
 */
export function buildSharedMysqlOptions(
  db: Pick<ResolvedDatabaseSettings, 'host' | 'port' | 'user' | 'pass' | 'name' | 'ssl'>,
): MysqlConnectionOptions {
  return {
    type: 'mysql',
    host: db.host,
    port: db.port,
    username: db.user,
    password: db.pass,
    database: db.name,
    synchronize: false, // Always false in production; manage via migrations
    ...(db.ssl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}
