import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
await app.listen(app.get(ConfigService).get<number>('PORT', 3002));
