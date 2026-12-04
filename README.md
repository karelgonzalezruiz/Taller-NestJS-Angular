# Álbum de Fotos con NestJS y Angular

Aplicación web para gestionar un álbum de fotos, formada por dos proyectos independientes que se comunican únicamente por HTTP: una API REST desarrollada con NestJS y PostgreSQL, y un cliente web desarrollado con Angular. La API se encarga de la persistencia, la validación, la autenticación JWT y los permisos por rol; el cliente consume esa API para mostrar la galería, iniciar sesión y administrar las fotos.

```text
album-web (Angular)  ──HTTP + JWT──▶  album-api (NestJS)  ──TypeORM──▶  PostgreSQL
localhost:4200                        localhost:3000/api                localhost:5432
```

| Carpeta | Proyecto | Contenido |
| --- | --- | --- |
| [`backend-taller-nest-angular`](backend-taller-nest-angular) | `album-api` | API REST con NestJS, TypeORM y PostgreSQL. Su [README](backend-taller-nest-angular/README.md) detalla las rutas, los filtros, las validaciones y las pruebas |
| [`frontend-taller-nest-angular`](frontend-taller-nest-angular) | `album-web` | Cliente web con Angular |

## Desarrollo del proyecto

El desarrollo comenzó por la API. Primero se construyó el CRUD de fotos con PostgreSQL y después se incorporaron los álbumes, las etiquetas, los filtros, la paginación, la validación con DTOs y el manejo de errores. Luego se añadieron usuarios, registro, inicio de sesión con JWT, permisos por rol y la relación de cada foto con su autor. Cada una de estas etapas está descrita en el [README del backend](backend-taller-nest-angular/README.md) y comprobada en los PDF de pruebas que acompañan a ese proyecto.

La etapa más reciente integra la API con un cliente web. Como el cliente se ejecuta en `localhost:4200` y la API en `localhost:3000`, el navegador los trata como orígenes distintos y aplica la política CORS. Por eso la API incorporó `helmet`, que agrega cabeceras HTTP de protección, y `enableCors`, que permite únicamente los orígenes indicados en la variable `CORS_ORIGIN`.

Sobre esa base se creó el proyecto Angular `album-web`. La URL de la API y los modelos (`Etiqueta`, `Foto`, `Pagina<T>` y `NuevaFoto`) reflejan el JSON que devuelve el backend. `AuthService` guarda el token en una signal y en `localStorage`, y expone `autenticado` como una signal computada para que la interfaz se actualice sola al iniciar o cerrar sesión. `FotosService` arma los filtros con `HttpParams` y ofrece las operaciones de listar, crear, actualizar y eliminar.

El token se adjunta a cada petición mediante un interceptor funcional, registrado con `provideHttpClient(withInterceptors([authInterceptor]))`. Si la API responde `401` con un token guardado, el interceptor cierra la sesión. La ruta `fotos/nueva` está protegida por un guard funcional que redirige a `/login` cuando no hay sesión; aun así, la API sigue verificando el token y el rol en cada petición.

La galería carga las fotos al iniciar, permite buscar por título y muestra el botón Eliminar solo con sesión. Si un usuario sin rol `admin` intenta eliminar, la API responde `403` y la tarjeta muestra el aviso. El formulario de nueva foto no repite las reglas del servidor: muestra los mensajes de class-validator tal como los devuelve el `ValidationPipe` de NestJS.

Por último se completó el reto de la sesión. Cada tarjeta permite cambiar la calificación mediante `PATCH /api/fotos/:id` sin recargar la página; la galería se pagina con los botones Anterior y Siguiente, calculando el total de páginas con `total` y `limit`; y la página `/registro` crea la cuenta con `POST /api/auth/registro` e inicia sesión automáticamente.

## Tecnologías

- Node.js, TypeScript y npm en ambos proyectos.
- NestJS 12, PostgreSQL y TypeORM para la API.
- class-validator y class-transformer para validar los datos de entrada.
- @nestjs/jwt y bcryptjs para los tokens y los hashes de contraseñas.
- helmet y CORS para preparar la API para el navegador.
- Angular 22 con componentes standalone, signals y el control de flujo `@if` y `@for`.
- `HttpClient` con interceptor funcional y guard funcional de rutas.
- Bootstrap 5.3 como base de estilos, con una hoja de estilos propia y la tipografía Archivo.
- Vitest en ambos proyectos y Supertest para las pruebas E2E de la API.

## Estructura

Cada proyecto mantiene su propia configuración, dependencias y pruebas:

```text
.
├── backend-taller-nest-angular/
│   ├── src/
│   │   ├── auth/                  # Registro, login, JWT, guards y decoradores
│   │   ├── fotos/                 # CRUD de fotos, etiquetas, filtros y paginación
│   │   ├── albumes/               # CRUD de álbumes
│   │   ├── usuarios/              # Entidad de usuario y administrador de prueba
│   │   ├── common/                # Filtro de errores de PostgreSQL
│   │   ├── main.ts                # helmet, CORS e inicio del servidor
│   │   └── seed.ts                # Datos de ejemplo
│   ├── test/                      # Pruebas E2E
│   ├── api.http                   # Peticiones para REST Client
│   ├── auth.http                  # Registro, login y permisos
│   ├── .env.example               # Plantilla de configuración
│   └── Pruebas - *.pdf            # Evidencias de cada etapa
├── frontend-taller-nest-angular/
│   └── src/
│       ├── app/
│       │   ├── api.config.ts      # URL base de la API
│       │   ├── app.config.ts      # Router, HttpClient e interceptor
│       │   ├── app.routes.ts      # Rutas; fotos/nueva usa el guard
│       │   ├── core/              # auth-interceptor.ts y auth-guard.ts
│       │   ├── models/foto.ts     # Interfaces de la respuesta de la API
│       │   ├── services/          # AuthService y FotosService
│       │   └── pages/             # galeria, login, registro y nueva-foto
│       ├── index.html             # Bootstrap y tipografía
│       └── styles.css             # Estilos globales y animaciones
└── README.md
```

## Cliente web

| Ruta | Página | Acceso |
| --- | --- | --- |
| `/` | Galería con buscador, calificación, eliminación y paginación | Público; las acciones requieren sesión |
| `/login` | Inicio de sesión | Público |
| `/registro` | Creación de cuenta | Público |
| `/fotos/nueva` | Formulario con vista previa de la imagen | Sesión (`authGuard`) |

Los permisos los decide la API. La interfaz solo oculta las acciones que no corresponden y muestra los avisos `401` y `403` que recibe:

| Acción | Sin sesión | Usuario | Administrador |
| --- | --- | --- | --- |
| Ver, buscar y paginar fotos | Sí | Sí | Sí |
| Subir una foto | No | Sí | Sí |
| Calificar una foto | No | Solo las propias | Todas |
| Eliminar una foto | No | No | Sí |

La interfaz incluye animaciones que responden a lo que ocurre en la página. Las fotos aparecen "reveladas", pasando de sobreexpuestas a nítidas cuando termina de cargar la imagen. El cambio de página usa la View Transitions API mediante `withViewTransitions()`, y al eliminar una foto la tarjeta se retira con `animate.leave` antes de salir del DOM. Si el sistema tiene activada la preferencia de movimiento reducido, las animaciones se desactivan.

## Ejecución

1. Instalar Node.js 22 o superior, npm y PostgreSQL, y crear la base de datos:

   ```sql
   CREATE DATABASE album;
   ```

2. Revisar la conexión en `backend-taller-nest-angular/src/app.module.ts`. Actualmente usa `localhost`, puerto `5432`, usuario `postgres` y base de datos `album`. Ajustar el usuario y la contraseña según la instalación local.

3. Instalar las dependencias de la API y crear su `.env` a partir de la plantilla, reemplazando el valor de `JWT_SECRET` por una clave propia:

   ```powershell
   cd backend-taller-nest-angular
   npm ci
   Copy-Item .env.example .env
   ```

   | Variable | Uso |
   | --- | --- |
   | `JWT_SECRET` | Clave para firmar y verificar tokens; es obligatoria |
   | `JWT_EXPIRES_IN` | Duración de los tokens; usa `1h` si se omite |
   | `PORT` | Puerto HTTP; usa `3000` si se omite |
   | `CORS_ORIGIN` | Orígenes que pueden llamar a la API, separados por comas; usa `http://localhost:4200` si se omite |

4. Cargar los datos de ejemplo e iniciar la API:

   ```bash
   npm run seed
   npm run start:dev
   ```

   El seed crea 3 álbumes, 6 etiquetas, 20 fotos y un administrador con correo `admin@album.com` y contraseña `Admin12345`. **Este comando reinicia las tablas de fotos, álbumes y etiquetas.**

5. En otra terminal, instalar las dependencias del cliente e iniciarlo:

   ```bash
   cd frontend-taller-nest-angular
   npm ci
   npm start
   ```

La aplicación queda disponible en `http://localhost:4200` y la API en `http://localhost:3000/api`. La dirección de la API que usa el cliente está en `frontend-taller-nest-angular/src/app/api.config.ts`.

## Pruebas

| Proyecto | Comando | Uso |
| --- | --- | --- |
| API | `npm test` | Pruebas unitarias de controladores, guards y servicios |
| API | `npm run test:e2e` | Flujo completo con PostgreSQL: CRUD, validación, autenticación y permisos |
| Cliente | `npm test` | Pruebas unitarias de componentes, servicios, interceptor y guard |
| Cliente | `npm run build` | Compilación de producción en `dist/album-web` |

La integración también se puede comprobar desde las herramientas de desarrollo del navegador, en la pestaña Red. Después de iniciar sesión, las peticiones llevan la cabecera `Authorization: Bearer ...`, y las respuestas de la API incluyen `Access-Control-Allow-Origin: http://localhost:4200` junto con las cabeceras de helmet, como `X-Content-Type-Options: nosniff`.

Las comprobaciones de cada etapa del backend están en [Pruebas del backend](backend-taller-nest-angular/Pruebas%20-%20Taller_NestJS-Backend.pdf), [Pruebas de relaciones](backend-taller-nest-angular/Pruebas%20-%20Taller_NestJS-Backend-Relaciones.pdf), [Pruebas de CRUD, validación y errores](backend-taller-nest-angular/Pruebas%20-%20Taller_NestJS-Backend-CRUD.pdf) y [Pruebas de autenticación](backend-taller-nest-angular/Pruebas%20-%20Taller_Autenticacion.pdf).

## Referencias

- NestJS, CORS: <https://docs.nestjs.com/security/cors>
- NestJS, Helmet: <https://docs.nestjs.com/security/helmet>
- Angular, interceptores HTTP: <https://angular.dev/guide/http/interceptors>
- Angular, guards de rutas: <https://angular.dev/guide/routing/route-guards>
- MDN, CORS: <https://developer.mozilla.org/es/docs/Web/HTTP/CORS>

## Autor

Proyecto desarrollado como práctica de NestJS, Angular y PostgreSQL.
