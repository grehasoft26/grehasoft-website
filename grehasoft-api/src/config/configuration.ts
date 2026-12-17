import {
  resolveDatabaseSettings,
  type ResolvedDatabaseSettings,
} from './database-config';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  corsOrigins: string | string[];
  wordpress: {
    baseUrl: string;
    maxConcurrency: number;
    requestDelayMs: number;
  };
  cache: {
    ttlMenus: number;
    ttlHome: number;
    ttlServices: number;
    ttlClients: number;
    ttlPortfolio: number;
    ttlPortfolioCategories: number;
    ttlProjectGallery: number;
    ttlBlogs: number;
    ttlPages: number;
  };
  database: ResolvedDatabaseSettings;
  mail: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    fromName: string;
    fromEmail: string;
    contactToEmail: string;
    hrEmail: string;
    adminAlertEmail: string;
    connectionTimeoutMs: number;
    greetingTimeoutMs: number;
    socketTimeoutMs: number;
  };
  contactRetryToken: string;
}

export default (): AppConfig => {
  const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);
  const smtpSecureEnv = (process.env.SMTP_SECURE || '').trim().toLowerCase();
  const smtpSecure = smtpSecureEnv ? smtpSecureEnv === 'true' : smtpPort === 465;

  return {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigins: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
      : ['http://localhost:3000'],
    wordpress: {
      baseUrl: (process.env.WORDPRESS_BASE_URL || 'https://cms.grehasoft.com').replace(/\/$/, ''),
      maxConcurrency: parseInt(process.env.WORDPRESS_MAX_CONCURRENCY || '1', 10),
      requestDelayMs: parseInt(process.env.WORDPRESS_REQUEST_DELAY_MS || '100', 10),
    },
    cache: {
      ttlMenus: parseInt(process.env.CACHE_TTL_MENUS || '600', 10),
      ttlHome: parseInt(process.env.CACHE_TTL_HOME || '300', 10),
      ttlServices: parseInt(process.env.CACHE_TTL_SERVICES || '600', 10),
      ttlClients: parseInt(process.env.CACHE_TTL_CLIENTS || '600', 10),
      ttlPortfolio: parseInt(process.env.CACHE_TTL_PORTFOLIO || '300', 10),
      ttlPortfolioCategories: parseInt(process.env.CACHE_TTL_PORTFOLIO_CATEGORIES || '600', 10),
      ttlProjectGallery: parseInt(process.env.CACHE_TTL_PROJECT_GALLERY || '600', 10),
      ttlBlogs: parseInt(process.env.CACHE_TTL_BLOGS || '300', 10),
      ttlPages: parseInt(process.env.CACHE_TTL_PAGES || '600', 10),
    },
    database: resolveDatabaseSettings(process.env),
    mail: {
      host: (process.env.SMTP_HOST || 'smtp.hostinger.com').trim(),
      port: Number.isFinite(smtpPort) ? smtpPort : 465,
      secure: smtpSecure,
      user: (process.env.SMTP_USER || '').trim(),
      pass: process.env.SMTP_PASS || '',
      fromName: (process.env.CONTACT_FROM_NAME || 'Grehasoft').trim(),
      fromEmail: (process.env.CONTACT_FROM_EMAIL || process.env.SMTP_USER || 'info@grehasoft.com').trim(),
      contactToEmail: (process.env.CONTACT_TO_EMAIL || 'info@grehasoft.com').trim(),
      hrEmail: (process.env.HR_EMAIL || 'hr@grehasoft.com').trim(),
      adminAlertEmail: (process.env.ADMIN_ALERT_EMAIL || 'admin@grehasoft.com').trim(),
      connectionTimeoutMs: parseInt(process.env.SMTP_CONNECTION_TIMEOUT_MS || '10000', 10),
      greetingTimeoutMs: parseInt(process.env.SMTP_GREETING_TIMEOUT_MS || '10000', 10),
      socketTimeoutMs: parseInt(process.env.SMTP_SOCKET_TIMEOUT_MS || '15000', 10),
    },
    contactRetryToken: (process.env.CONTACT_RETRY_TOKEN || '').trim(),
  };
};
