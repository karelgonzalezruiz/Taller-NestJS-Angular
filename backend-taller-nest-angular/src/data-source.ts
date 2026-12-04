import 'dotenv/config';
import { DataSource } from 'typeorm';
import { opcionesBD } from './config/database.js';

// DataSource para la CLI de TypeORM (generar y ejecutar migraciones)
export default new DataSource(opcionesBD());
