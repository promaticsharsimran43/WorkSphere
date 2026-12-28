
import {
  Injectable,
  OnModuleInit,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import {
  cert,
  getApps,
  initializeApp,
  App,
} from 'firebase-admin/app';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);

  private firebaseApp!: App;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    try {
      const serviceAccountJson =
        this.configService.getOrThrow<string>(
          'FIREBASE_SERVICE_ACCOUNT_JSON',
        );

      const serviceAccount = JSON.parse(serviceAccountJson);

      if (
        !serviceAccount.project_id ||
        !serviceAccount.client_email ||
        !serviceAccount.private_key
      ) {
        throw new Error('Firebase service account credentials are incomplete');
      }

      const privateKey = serviceAccount.private_key.replace(
        /\\n/g,
        '\n',
      );

      this.firebaseApp =
        getApps().length > 0
          ? getApps()[0]!
          : initializeApp({
              credential: cert({
                projectId: serviceAccount.project_id,
                clientEmail: serviceAccount.client_email,
                privateKey,
              }),
            });

      this.logger.log(
        'Firebase Admin initialized successfully',
      );
    } catch (error) {
      this.logger.error('Firebase initialization failed', error);

      throw new InternalServerErrorException(
        'Firebase initialization failed',
      );
    }
  }

  getApp(): App {
    return this.firebaseApp;
  }
}
