import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import helmet from 'helmet';
import { TypeOrmExceptionFilter } from './common/typeorm-exception.filter.js';

function mensajesDeValidacion(errores: ValidationError[]): string[] {
  return errores.flatMap((error) => [
    ...Object.entries(error.constraints ?? {}).map(([regla, mensaje]) =>
      regla === 'whitelistValidation'
        ? `El campo ${error.property} no está permitido`
        : mensaje,
    ),
    ...mensajesDeValidacion(error.children ?? []),
  ]);
}

// Configuración común: la usan main.ts y las pruebas e2e
export function configurarApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? 'http://localhost:4200',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errores) =>
        new BadRequestException(mensajesDeValidacion(errores)),
    }),
  );
  app.useGlobalFilters(new TypeOrmExceptionFilter());
}
