import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

const server = express();
let ready: Promise<void> | null = null;

function init() {
  ready ??= (async () => {
    const app = await NestFactory.create(
      AppModule,
      new ExpressAdapter(server),
    );
    configureApp(app);
    await app.init();
  })();
  return ready;
}

export default function handler(req: Request, res: Response) {
  init()
    .then(() => server(req, res))
    .catch((error: unknown) => {
      console.error(error);
      if (!res.headersSent) {
        res.status(500).json({ message: 'API gagal dimulai' });
      }
    });
}
