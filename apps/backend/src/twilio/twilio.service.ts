
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Twilio from 'twilio';

@Injectable()
export class TwilioService {
  private readonly client: Twilio.Twilio;

  constructor(private readonly configService: ConfigService) {
    const accountSid =
      this.configService.getOrThrow<string>('TWILIO_ACCOUNT_SID');

    const authToken =
      this.configService.getOrThrow<string>('TWILIO_AUTH_TOKEN');

    this.client = Twilio(accountSid, authToken);
  }

  async sendSms(phone: string, message: string): Promise<void> {
    const from = this.configService.getOrThrow<string>('TWILIO_PHONE_NUMBER');

    try {
      await this.client.messages.create({
        body: message,
        from,
        to: phone,
      });
    } catch (error) {
      console.error('Twilio SMS delivery failed:', error);

      throw new InternalServerErrorException(
        'Unable to send verification SMS',
      );
    }
  }
}
