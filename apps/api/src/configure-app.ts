import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FriendlyErrorFilter } from './common/friendly-error.filter.js';
import { SerializeInterceptor } from './common/serialize.interceptor.js';
import { validationException } from './common/validation-messages.js';

export function configureApp(app: INestApplication) {
  const config = app.get(ConfigService);
  const frontendUrl = config.get<string>(
    'FRONTEND_URL',
    'http://localhost:3000',
  );

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const allowed = [
        frontendUrl,
        'https://washoe-web.vercel.app',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
      ];
      if (
        !origin ||
        allowed.includes(origin) ||
        /\.vercel\.app$/i.test(origin) ||
        /\.trycloudflare\.com$/i.test(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked: ${origin}`), false);
    },
    credentials: true,
  });

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new FriendlyErrorFilter());
  app.useGlobalInterceptors(new SerializeInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      forbidNonWhitelisted: true,
      exceptionFactory: validationException,
    }),
  );
}
