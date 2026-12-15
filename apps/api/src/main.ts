import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  app.useBodyParser('json', { limit: '1mb' });
  app.useBodyParser('urlencoded', { limit: '1mb', extended: true });
  configureApp(app);

  const configService = app.get(ConfigService);
  const port = Number(process.env.PORT) || configService.get<number>('API_PORT', 4000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');

  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`DevTrack API listening on http://localhost:${port}/${apiPrefix}`);
}

void bootstrap();
