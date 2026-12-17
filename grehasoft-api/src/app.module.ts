import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { typeOrmAsyncConfig } from './config/typeorm.config';
import { HealthModule } from './modules/health/health.module';
import { WordPressClientModule } from './modules/wordpress-client/wordpress-client.module';
import { MenusModule } from './modules/menus/menus.module';
import { HomeModule } from './modules/home/home.module';
import { PortfolioModule } from './modules/portfolio/portfolio.module';
import { BlogsModule } from './modules/blogs/blogs.module';
import { ServicesModule } from './modules/services/services.module';
import { PagesModule } from './modules/pages/pages.module';
import { MailModule } from './modules/mail/mail.module';

const imports: any[] = [
  // Global Configuration
  ConfigModule.forRoot({
    isGlobal: true,
    load: [configuration],
  }),

  // Rate limiting for protected mutation endpoints (5 req / 60s / IP)
  ThrottlerModule.forRoot([
    {
      ttl: 60000,
      limit: 5,
    },
  ]),

  // Application Feature Modules
  HealthModule,
  MailModule,
  WordPressClientModule,
  MenusModule,
  HomeModule,
  PortfolioModule,
  BlogsModule,
  ServicesModule,
  PagesModule,
];

// Conditionally mount TypeORM connection when DATABASE_ENABLED is true
if (process.env.DATABASE_ENABLED === 'true') {
  imports.push(TypeOrmModule.forRootAsync(typeOrmAsyncConfig));
}

@Module({
  imports,
})
export class AppModule {}
