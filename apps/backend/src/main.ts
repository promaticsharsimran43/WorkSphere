
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    bodyParser: false,
  });

  // Register JSON parser before other middleware
  app.use(express.json());

  // Debug incoming login requests
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.url.includes('/auth/login')) {
      console.log('Content-Type:', req.headers['content-type']);
      console.log('Parsed request body:', req.body);
    }

    next();
  });

  // Enable CORS
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
    credentials: true,
  });

  // Enable validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') ?? 3001;

  await app.listen(port);

  console.log(`Server running at http://localhost:${port}`);
}

await bootstrap();
