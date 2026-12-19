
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

  // Existing password reset email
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

  // New email verification method
  async sendVerificationEmail(
    email: string,
    verificationUrl: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.configService.get<string>('SMTP_FROM'),
      to: email,
      subject: 'WorkSphere - Verify Your Email Address',
      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 25px;
          background-color: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
        ">

          <h2 style="color: #ca8a04;">
            Welcome to WorkSphere!
          </h2>

          <p>
            Thank you for registering with WorkSphere.
          </p>

          <p>
            Please verify your email address by clicking
            the button below.
          </p>

          <a href="${verificationUrl}"
             style="
               display: inline-block;
               background-color: #eab308;
               padding: 12px 22px;
               color: #000000;
               text-decoration: none;
               border-radius: 6px;
               font-weight: bold;
             ">
             Verify Email Address
          </a>

          <p style="margin-top: 25px;">
            This verification link expires in 24 hours.
          </p>

          <p>
            If you did not create a WorkSphere account,
            please ignore this email.
          </p>

          <hr style="border: 0; border-top: 1px solid #e5e7eb;">

          <p style="font-size: 12px; color: #6b7280;">
            WorkSphere Account Security Team
          </p>

        </div>
      `,
    });
  }
}
