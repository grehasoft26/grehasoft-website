import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  NotFoundException,
  UnauthorizedException,
  ServiceUnavailableException,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { Transform } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  IsIn,
} from 'class-validator';
import { timingSafeEqual } from 'crypto';
import { PagesService } from './pages.service';
import type { EnquiryType } from '../mail/templates/contact-email.template';

const NO_HEADER_BREAKS_REGEX = /^[^\r\n\0]*$/;
const PHONE_FORMAT_REGEX = /^[0-9+\-\s()]{7,25}$/;

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const normalizeEnquiryType = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class SubmitContactDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(120, { message: 'Name must not exceed 120 characters' })
  @Matches(NO_HEADER_BREAKS_REGEX, { message: 'Name contains invalid line-break characters' })
  name: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Invalid email format' })
  @IsNotEmpty({ message: 'Email is required' })
  @MaxLength(254, { message: 'Email must not exceed 254 characters' })
  @Matches(NO_HEADER_BREAKS_REGEX, { message: 'Email contains invalid line-break characters' })
  email: string;

  @Transform(trimOptionalString)
  @IsString()
  @IsOptional()
  @MaxLength(25, { message: 'Phone number must not exceed 25 characters' })
  @Matches(PHONE_FORMAT_REGEX, { message: 'Invalid phone number format' })
  phone?: string;

  @Transform(trimOptionalString)
  @IsString()
  @IsOptional()
  @MaxLength(200, { message: 'Subject must not exceed 200 characters' })
  @Matches(NO_HEADER_BREAKS_REGEX, { message: 'Subject contains invalid line-break characters' })
  subject?: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Message is required' })
  @MinLength(10, { message: 'Message must be at least 10 characters' })
  @MaxLength(5000, { message: 'Message must not exceed 5000 characters' })
  message: string;

  @Transform(normalizeEnquiryType)
  @IsOptional()
  @IsIn(['general', 'proposal', 'careers'], {
    message: 'Enquiry type must be general, proposal, or careers',
  })
  enquiryType?: EnquiryType;

  @Transform(trimOptionalString)
  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'Source URL must not exceed 500 characters' })
  @Matches(NO_HEADER_BREAKS_REGEX, { message: 'Source URL contains invalid characters' })
  sourceUrl?: string;

  /** Honeypot trap field; legitimate visitors never fill this field. */
  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}

@Controller('contact')
export class ContactController {
  constructor(
    private readonly pagesService: PagesService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  async getContact() {
    const data = await this.pagesService.getContact();
    if (!data) {
      throw new NotFoundException('Contact data not found.');
    }
    return data;
  }

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async submitContact(@Body() submitContactDto: SubmitContactDto) {
    return this.pagesService.submitContact(submitContactDto);
  }

  @Post(':id/retry')
  async retryContact(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers('x-admin-token') token?: string,
  ) {
    const expected = this.configService.get<string>('contactRetryToken') || '';
    if (!expected) {
      throw new ServiceUnavailableException('Controlled retry endpoint is not configured.');
    }

    const providedBuf = Buffer.from(String(token || ''), 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !timingSafeEqual(providedBuf, expectedBuf)
    ) {
      throw new UnauthorizedException('Invalid retry authorization token.');
    }

    return this.pagesService.retryContactSubmission(id);
  }
}
