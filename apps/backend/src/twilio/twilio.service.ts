
import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Twilio from 'twilio';

@Injectable()
export class TwilioService {
  private readonly client: Twilio.Twilio;
  private readonly verifyServiceSid: string;

  constructor(
    private readonly configService: ConfigService,
  ) {
    const accountSid =
      this.configService.getOrThrow<string>(
        'TWILIO_ACCOUNT_SID',
      );

    const authToken =
      this.configService.getOrThrow<string>(
        'TWILIO_AUTH_TOKEN',
      );

    this.verifyServiceSid =
      this.configService.getOrThrow<string>(
        'TWILIO_VERIFY_SERVICE_SID',
      );

    this.client = Twilio(accountSid, authToken);
  }

  // Send OTP using Twilio Verify
  async sendVerificationCode(
    phone: string,
  ): Promise<void> {
    try {
      await this.client.verify.v2
        .services(this.verifyServiceSid)
        .verifications.create({
          to: phone,
          channel: 'sms',
        });
    } catch (error) {
      console.error(
        'Twilio OTP sending failed:',
        error,
      );

      throw new InternalServerErrorException(
        'Unable to send verification code',
      );
    }
  }

  // Verify OTP using Twilio Verify
  async verifyCode(
    phone: string,
    code: string,
  ): Promise<boolean> {
    try {
      const verificationCheck =
        await this.client.verify.v2
          .services(this.verifyServiceSid)
          .verificationChecks.create({
            to: phone,
            code,
          });

      return verificationCheck.status === 'approved';
    } catch (error) {
      console.error(
        'Twilio OTP verification failed:',
        error,
      );

      throw new InternalServerErrorException(
        'Unable to verify the verification code',
      );
    }
  }
}
