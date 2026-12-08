import { Logger, ValidationPipe } from '@nestjs/common';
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
 * helmet ships separate ESM and CommonJS typings, and Vercel's build type-checks
 * them in a mode where neither a default import nor `.default` is callable.
 * Resolve the function at runtime instead: it is the module itself under
 * CommonJS and its `default` export under ESM.
 */
function helmet(): Middleware {
  const mod = helmetModule as unknown as { default?: unknown };
  const fn = (typeof mod === 'function' ? mod : mod.default) as
    (() => Middleware) | { default?: () => Middleware };
  return typeof fn === 'function' ? fn() : fn.default!();
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new PrismaExceptionFilter());

  const origins = (
    process.env.CORS_ORIGIN ?? 'http://localhost:8000,http://localhost:3000'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins,
    credentials: true,
  });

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

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  logger.log(`MineNet API running on http://localhost:${port}/api/v1`);
  logger.log(`Swagger docs available at http://localhost:${port}/docs`);
}

await bootstrap();
