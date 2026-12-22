import { Module } from '@nestjs/common';
import { TwilioService } from './twilio.service.js';

@Module({
  providers: [TwilioService]
})
export class TwilioModule {}
