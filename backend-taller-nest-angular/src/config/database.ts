import { fileURLToPath } from 'node:url';
import type { DataSourceOptions } from 'typeorm';

// fileURLToPath (en lugar de .pathname) convierte bien las rutas con espacios en Windows
const ruta = (relativa: string) =>
  fileURLToPath(new URL(relativa, import.meta.url));

// Conexión a PostgreSQL: la usan app.module.ts y la CLI de TypeORM (data-source.ts)
export function opcionesBD(env = process.env): DataSourceOptions {
  const produccion = env.NODE_ENV === 'production';
  return {
    type: 'postgres',
    // En la nube suele haber una sola URL de conexión (DATABASE_URL) con SSL
    ...(env.DATABASE_URL
      ? { url: env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
      : {
          host: env.DB_HOST ?? 'localhost',
          port: Number(env.DB_PORT ?? 5432),
          username: env.DB_USER,
          password: env.DB_PASSWORD,
          database: env.DB_NAME,
        }),
    entities: [ruta('../**/*.entity.js')],
    migrations: [ruta('../migrations/*.js')],
    synchronize: !produccion, // en producción, SOLO migraciones
    migrationsRun: produccion, // aplica migraciones pendientes al arrancar
  };
}
