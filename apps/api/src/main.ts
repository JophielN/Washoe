import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Server } from 'node:http';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = app.get(ConfigService).get<number>('PORT', 3001);
  await app.listen(port);
  // Bawaan Node menutup koneksi yang menganggur 5 detik. Proxy web sempat
  // memakai ulang koneksi yang baru ditutup itu dan gagal (ECONNRESET).
  const server = app.getHttpServer() as Server;
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  console.log(`Washoe API running on http://localhost:${port}/api`);
}

await bootstrap();
