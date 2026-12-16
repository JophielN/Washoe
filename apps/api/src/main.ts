import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = app.get(ConfigService).get<number>('PORT', 3001);
  await app.listen(port);
  console.log(`Washoe API running on http://localhost:${port}/api`);
}

await bootstrap();
