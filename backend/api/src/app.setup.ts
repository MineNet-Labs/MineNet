import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as helmetModule from 'helmet';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';

/** An Express-style middleware, as `helmet()` returns. */
type Middleware = (
  req: unknown,
  res: unknown,
  next: (err?: unknown) => void,
) => void;

/**
 * helmet ships separate ESM and CommonJS typings; resolve the function at
 * runtime so no call depends on which typings a build uses: it is the module
 * itself under CommonJS and its `default` export under ESM.
 */
function helmet(): Middleware {
  const mod = helmetModule as unknown as { default?: unknown };
  const fn = (typeof mod === 'function' ? mod : mod.default) as
    (() => Middleware) | { default?: () => Middleware };
  return typeof fn === 'function' ? fn() : fn.default!();
}

/**
 * Builds the fully configured API (security headers, `api/v1` prefix, CORS,
 * validation, error mapping, Swagger at `/docs`) without listening. Used by
 * `main.ts` (local / Docker server) and by `api/index.js` (Vercel Function).
 * @returns The Nest application, ready for `listen()` or `init()`.
 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new PrismaExceptionFilter());

  const origins = (
    process.env.CORS_ORIGIN ?? 'http://localhost:8000,http://localhost:3000'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('MineNet API')
    .setDescription(
      'Off-chain API, encrypted document store, and Base L2 integration layer for MineNet.',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  return app;
}
