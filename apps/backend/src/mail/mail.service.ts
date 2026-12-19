
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: Number(this.configService.get<string>('SMTP_PORT')),
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async sendPasswordResetEmail(
    email: string,
    resetUrl: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.configService.get<string>('SMTP_FROM'),
      to: email,
      subject: 'WorkSphere - Password Reset',
      html: `
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your WorkSphere password.</p>
        <p>Click the button below to reset your password:</p>

        <a href="${resetUrl}"
           style="background-color:#eab308;
           padding:12px 20px;
           color:#000;
           text-decoration:none;
           border-radius:6px;">
           Reset Password
        </a>

        <p>This link expires in 15 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      `,
    });
  }
}
