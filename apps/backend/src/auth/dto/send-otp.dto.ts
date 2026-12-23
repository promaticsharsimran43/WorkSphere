
import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

export class ResendPhoneOtpDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message: 'Please enter a valid phone number with country code, e.g. +919876543210',
  })
  phone: string;
}
