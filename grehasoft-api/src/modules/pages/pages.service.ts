import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import type { Repository } from 'typeorm';
import { WordPressClientService } from '../wordpress-client/wordpress-client.service';
import { CacheService } from '../wordpress-client/cache.service';
import { MailDeliveryError, MailService, sanitizeMailError } from '../mail/mail.service';
import type { EnquiryType } from '../mail/templates/contact-email.template';
import { ContactSubmission } from './entities/contact-submission.entity';
import type { SubmitContactDto } from './contact.controller';

const DUPLICATE_WINDOW_MS = 60 * 1000;
const MAX_RETRY_ATTEMPTS = 5;

@Injectable()
export class PagesService {
  private readonly logger = new Logger(PagesService.name);
  private readonly inFlightRequests = new Map<string, Promise<any>>();
  private readonly inFlightSubmissions = new Set<string>();
  private readonly recentSubmissions = new Map<string, number>();

  constructor(
    private readonly wpClient: WordPressClientService,
    private readonly cacheService: CacheService,
    private readonly mailService: MailService,
    @Optional()
    @InjectRepository(ContactSubmission)
    private readonly contactRepo?: Repository<ContactSubmission>,
  ) {}

  /**
   * Retrieves a generic page by slug or numeric ID.
   */
  async getPage(slug: string): Promise<any | null> {
    const isNumeric = /^\d+$/.test(slug);
    const cacheKey = isNumeric ? `page_id_${slug}` : `page_${slug}`;

    const cached = this.cacheService.get<any>(cacheKey);
    if (cached !== null) return cached;

    if (this.inFlightRequests.has(cacheKey)) {
      this.logger.debug(`Sharing in-flight page promise for: ${slug}`);
      return this.inFlightRequests.get(cacheKey);
    }

    const promise = (async () => {
      try {
        let pageData: any = null;

        if (isNumeric) {
          pageData = await this.wpClient.fetchWP<any>(`/wp-json/wp/v2/pages/${slug}`);
        } else {
          const data = await this.wpClient.fetchWP<any[]>(`/wp-json/wp/v2/pages?slug=${slug}`);
          pageData = Array.isArray(data) && data.length > 0 ? data[0] : null;
        }

        if (slug === 'brand-story' && pageData?.acf) {
          const acf = pageData.acf;
          if (acf.story_image && !isNaN(Number(acf.story_image))) {
            const media = await this.wpClient.fetchWP<any>(`/wp-json/wp/v2/media/${acf.story_image}`);
            pageData.storyImageUrl = media?.source_url || '';
          }
          if (acf.story_pdf && !isNaN(Number(acf.story_pdf))) {
            const media = await this.wpClient.fetchWP<any>(`/wp-json/wp/v2/media/${acf.story_pdf}`);
            pageData.storyPdfUrl = media?.source_url || '';
          }
        }

        if (slug === 'products' && pageData?.acf) {
          const acf = pageData.acf;
          const adv = acf.advantage_section;
          if (adv && adv.bg_image && !isNaN(Number(adv.bg_image))) {
            const media = await this.wpClient.fetchWP<any>(`/wp-json/wp/v2/media/${adv.bg_image}`);
            adv.bgImageUrl = media?.source_url || '';
          }
        }

        if (pageData) {
          this.cacheService.set(cacheKey, pageData, 600);
        }
        return pageData;
      } finally {
        this.inFlightRequests.delete(cacheKey);
      }
    })();

    this.inFlightRequests.set(cacheKey, promise);
    return promise;
  }

  /**
   * Retrieves contact data.
   */
  async getContact(): Promise<any> {
    const cacheKey = 'contact_data';
    const cached = this.cacheService.get<any>(cacheKey);
    if (cached !== null) return cached;

    if (this.inFlightRequests.has(cacheKey)) {
      this.logger.debug('Sharing in-flight contact data promise');
      return this.inFlightRequests.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const data = await this.wpClient.fetchWP<any[]>('/wp-json/wp/v2/contact');
        if (data) {
          this.cacheService.set(cacheKey, data, 600);
        }
        return data;
      } finally {
        this.inFlightRequests.delete(cacheKey);
      }
    })();

    this.inFlightRequests.set(cacheKey, promise);
    return promise;
  }

  /**
   * Retrieves clients list.
   */
  async getClients(): Promise<any> {
    const cacheKey = 'clients_data';
    const cached = this.cacheService.get<any>(cacheKey);
    if (cached !== null) return cached;

    if (this.inFlightRequests.has(cacheKey)) {
      this.logger.debug('Sharing in-flight clients data promise');
      return this.inFlightRequests.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const data = await this.wpClient.fetchAllPagesWP<any>(
          '/wp-json/wp/v2/clients?per_page=100&orderby=menu_order&order=asc',
        );
        if (data) {
          this.cacheService.set(cacheKey, data, 600);
        }
        return data;
      } finally {
        this.inFlightRequests.delete(cacheKey);
      }
    })();

    this.inFlightRequests.set(cacheKey, promise);
    return promise;
  }

  /**
   * Retrieves "ourservices" CPT list for StickyScrollServices.
   */
  async getOurServices(): Promise<any> {
    const cacheKey = 'ourservices_data';
    const cached = this.cacheService.get<any>(cacheKey);
    if (cached !== null) return cached;

    if (this.inFlightRequests.has(cacheKey)) {
      this.logger.debug('Sharing in-flight ourservices data promise');
      return this.inFlightRequests.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const data = await this.wpClient.fetchWP<any[]>(
          '/wp-json/wp/v2/ourservices?_embed&per_page=100&orderby=menu_order&order=asc',
        );
        if (data) {
          this.cacheService.set(cacheKey, data, 600);
        }
        return data;
      } finally {
        this.inFlightRequests.delete(cacheKey);
      }
    })();

    this.inFlightRequests.set(cacheKey, promise);
    return promise;
  }

  private buildSubmissionFingerprint(
    enquiryType: EnquiryType,
    dto: SubmitContactDto,
  ): string {
    const raw = [
      enquiryType,
      dto.email.toLowerCase(),
      dto.subject || '',
      dto.message,
    ].join('|');
    return createHash('sha256').update(raw).digest('hex');
  }

  private pruneRecentSubmissions(now: number): void {
    for (const [key, expiresAt] of this.recentSubmissions.entries()) {
      if (expiresAt <= now) {
        this.recentSubmissions.delete(key);
      }
    }
  }

  private resolveEnquiryType(dto: SubmitContactDto): EnquiryType {
    if (dto.enquiryType === 'proposal' || dto.enquiryType === 'careers' || dto.enquiryType === 'general') {
      return dto.enquiryType;
    }
    return 'general';
  }

  /**
   * Persists contact/enquiry submission (when DB is enabled) and delivers email via Hostinger SMTP.
   */
  async submitContact(payload: SubmitContactDto): Promise<{
    success: boolean;
    submissionId?: string;
    status: 'sent' | 'ignored';
    message: string;
  }> {
    if (payload.website && payload.website.trim().length > 0) {
      this.logger.warn('Blocked contact submission caught by honeypot field.');
      return {
        success: true,
        status: 'ignored',
        message: 'Message received.',
      };
    }

    const enquiryType = this.resolveEnquiryType(payload);
    const fingerprint = this.buildSubmissionFingerprint(enquiryType, payload);
    const now = Date.now();
    this.pruneRecentSubmissions(now);

    if (
      this.inFlightSubmissions.has(fingerprint) ||
      (this.recentSubmissions.get(fingerprint) ?? 0) > now
    ) {
      this.logger.warn(`Rejected duplicate contact submission [type=${enquiryType}]`);
      throw new ConflictException(
        'Duplicate submission detected. Please wait a moment before sending again.',
      );
    }

    this.inFlightSubmissions.add(fingerprint);
    const submissionId = randomUUID();
    const submittedAt = new Date();
    const recipient = this.mailService.resolveRecipient(enquiryType);

    let savedRecord: ContactSubmission | null = null;

    try {
      if (this.contactRepo) {
        const entity = this.contactRepo.create({
          id: submissionId,
          enquiryType,
          name: payload.name,
          email: payload.email,
          phone: payload.phone || null,
          subject: payload.subject || null,
          message: payload.message,
          source: payload.sourceUrl || null,
          recipient,
          emailStatus: 'pending',
          emailError: null,
          smtpMessageId: null,
          retryCount: 0,
        });
        savedRecord = await this.contactRepo.save(entity);
      }

      const sendResult = await this.mailService.sendEnquiry({
        submissionId,
        enquiryType,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        subject: payload.subject,
        message: payload.message,
        sourceUrl: payload.sourceUrl,
        submittedAt,
      });

      if (this.contactRepo && savedRecord) {
        savedRecord.emailStatus = 'sent';
        savedRecord.smtpMessageId = sendResult.messageId || null;
        savedRecord.emailError = null;
        await this.contactRepo.save(savedRecord);
      }

      this.recentSubmissions.set(fingerprint, Date.now() + DUPLICATE_WINDOW_MS);
      this.logger.log(
        `Contact submission completed [submissionId=${submissionId}, type=${enquiryType}, recipient=${recipient}, dbPersisted=${Boolean(savedRecord)}]`,
      );

      return {
        success: true,
        submissionId,
        status: 'sent',
        message: 'Message sent successfully!',
      };
    } catch (error) {
      const sanitizedError =
        error instanceof MailDeliveryError
          ? error.sanitizedReason
          : sanitizeMailError(error).message;

      if (this.contactRepo && savedRecord) {
        try {
          savedRecord.emailStatus = 'failed';
          savedRecord.emailError = sanitizedError.slice(0, 500);
          await this.contactRepo.save(savedRecord);
        } catch (dbErr) {
          this.logger.error(
            `Failed to update failed email status in DB [submissionId=${submissionId}]: ${
              dbErr instanceof Error ? dbErr.message : 'DB error'
            }`,
          );
        }
      }

      this.logger.error(
        `Contact submission email delivery failed [submissionId=${submissionId}, type=${enquiryType}, recipient=${recipient}, dbPreserved=${Boolean(savedRecord)}]: ${sanitizedError}`,
      );

      throw new ServiceUnavailableException(
        'Your enquiry could not be emailed right now. Please try again shortly or email info@grehasoft.com.',
      );
    } finally {
      this.inFlightSubmissions.delete(fingerprint);
    }
  }

  /**
   * Controlled retry for a previously persisted submission whose email failed.
   */
  async retryContactSubmission(submissionId: string): Promise<{
    success: boolean;
    submissionId: string;
    status: 'sent' | 'failed';
    retryCount: number;
  }> {
    if (!this.contactRepo) {
      throw new ServiceUnavailableException(
        'Submission retry requires DATABASE_ENABLED=true.',
      );
    }

    const record = await this.contactRepo.findOne({ where: { id: submissionId } });
    if (!record) {
      throw new NotFoundException(`Submission ${submissionId} not found.`);
    }

    if (record.emailStatus === 'sent') {
      throw new ConflictException(`Submission ${submissionId} was already delivered.`);
    }

    if (record.retryCount >= MAX_RETRY_ATTEMPTS) {
      await this.mailService.sendAdminAlert({
        event: 'Contact Email Retry Exhausted',
        submissionId: record.id,
        summary: `Submission ${record.id} (${record.enquiryType}) exceeded max retry limit (${MAX_RETRY_ATTEMPTS}). Last error: ${record.emailError || 'unknown'}`,
        occurredAt: new Date(),
      });
      throw new ConflictException(
        `Submission ${submissionId} reached maximum retry attempts (${MAX_RETRY_ATTEMPTS}).`,
      );
    }

    record.retryCount += 1;

    try {
      const result = await this.mailService.sendEnquiry({
        submissionId: record.id,
        enquiryType: record.enquiryType,
        name: record.name,
        email: record.email,
        phone: record.phone || undefined,
        subject: record.subject || undefined,
        message: record.message,
        sourceUrl: record.source || undefined,
        submittedAt: record.createdAt || new Date(),
      });

      record.emailStatus = 'sent';
      record.smtpMessageId = result.messageId || null;
      record.emailError = null;
      await this.contactRepo.save(record);

      return {
        success: true,
        submissionId: record.id,
        status: 'sent',
        retryCount: record.retryCount,
      };
    } catch (error) {
      const sanitizedError =
        error instanceof MailDeliveryError
          ? error.sanitizedReason
          : sanitizeMailError(error).message;

      record.emailStatus = 'failed';
      record.emailError = sanitizedError.slice(0, 500);
      await this.contactRepo.save(record);

      throw new ServiceUnavailableException(
        `Retry attempt failed for submission ${submissionId}: ${sanitizedError}`,
      );
    }
  }
}
