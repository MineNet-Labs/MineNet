import { Logger } from '@nestjs/common';
import { createApp } from './app.setup.js';

/** Local and Docker entrypoint: builds the API and listens on $PORT. */
async function bootstrap() {
  const app = await createApp();
  const logger = new Logger('Bootstrap');
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  logger.log(`MineNet API running on http://localhost:${port}/api/v1`);
  logger.log(`Swagger docs available at http://localhost:${port}/docs`);
}

await bootstrap();
