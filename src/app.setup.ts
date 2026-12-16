import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Configuração compartilhada entre o main e os testes. */
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, stopAtFirstError: true }),
  );
  app.enableShutdownHooks();
}
