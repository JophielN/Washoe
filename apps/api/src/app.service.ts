import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      name: 'Washoe POS API',
      version: '0.1.0',
      docs: '/api/health',
    };
  }
}
