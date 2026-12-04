import { environment } from '../environments/environment';

// La URL depende del ambiente: localhost en desarrollo y la URL pública en producción
export const API_URL = environment.apiUrl;
