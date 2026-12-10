
import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminService {
  getDashboard() {
    return {
      success: true,
      message: 'Welcome to WorkSphere Admin Dashboard',
      role: 'ADMIN',
    };
  }
}

