
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module.js';
import Joi from 'joi';


export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
   ConfigModule.forRoot({
  isGlobal: true,

  validationSchema: Joi.object({
    PORT: Joi.number().default(3001),

    DATABASE_URL: Joi.string().required(),
  }),
}),
    PrismaModule,
    UsersModule,
    

    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),

    AuthModule,

    AdminModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

