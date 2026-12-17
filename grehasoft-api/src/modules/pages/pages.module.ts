import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PagesController } from './pages.controller';
import { ContactController } from './contact.controller';
import { ClientsController } from './clients.controller';
import { OurServicesController } from './our-services.controller';
import { PagesService } from './pages.service';
import { WordPressClientModule } from '../wordpress-client/wordpress-client.module';
import { MailModule } from '../mail/mail.module';
import { ContactSubmission } from './entities/contact-submission.entity';

const pagesImports: any[] = [WordPressClientModule, MailModule];
if (process.env.DATABASE_ENABLED === 'true') {
  pagesImports.push(TypeOrmModule.forFeature([ContactSubmission]));
}

@Module({
  imports: pagesImports,
  controllers: [
    PagesController,
    ContactController,
    ClientsController,
    OurServicesController,
  ],
  providers: [PagesService],
  exports: [PagesService],
})
export class PagesModule {}
