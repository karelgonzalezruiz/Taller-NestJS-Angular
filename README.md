# Álbum de Fotos con NestJS y Angular

Aplicación web para gestionar un álbum de fotos, formada por dos proyectos independientes que se comunican únicamente por HTTP: una API REST desarrollada con NestJS y PostgreSQL, y un cliente web desarrollado con Angular. La API se encarga de la persistencia, la validación, la autenticación JWT y los permisos por rol; el cliente consume esa API para mostrar la galería, iniciar sesión y administrar las fotos.

```text
album-web (Angular)  ──HTTP + JWT──▶  album-api (NestJS)  ──TypeORM──▶  PostgreSQL
localhost:4200                        localhost:3000/api                localhost:5432
Render (Static Site)                  Render (Web Service)              Neon
```

La segunda fila corresponde al equipo local y la tercera a la versión publicada.

| Carpeta | Proyecto | Contenido |
| --- | --- | --- |
| [`backend-taller-nest-angular`](backend-taller-nest-angular) | `album-api` | API REST con NestJS, TypeORM y PostgreSQL |
| [`frontend-taller-nest-angular`](frontend-taller-nest-angular) | `album-web` | Cliente web con Angular |

## Aplicación en línea

| Recurso | Dirección |
| --- | --- |
| Cliente web | <https://album-web-c5u9.onrender.com> |
| Documentación de la API (Swagger) | <https://album-api-n1tk.onrender.com/docs> |
| API REST | <https://album-api-n1tk.onrender.com/api/fotos> |

Para probar las acciones protegidas se puede crear una cuenta desde `/registro` o ingresar con el administrador de prueba (`admin@album.com` / `Admin12345`), que además puede eliminar fotos. La API usa el plan gratuito de Render y se suspende tras unos minutos sin uso; la primera visita puede tardar cerca de un minuto mientras se reactiva, y el botón **Reintentar** de la galería vuelve a cargar las fotos.

## Desarrollo del proyecto

El desarrollo comenzó con la API de fotos: se definieron los datos de cada imagen, la conexión a PostgreSQL y las operaciones para crear, listar, consultar, actualizar y eliminar registros. Con ello, las fotos pasaron a guardarse en la base de datos y a conservarse al reiniciar el servidor.

Después se incorporaron los álbumes y las etiquetas para organizar las fotos. Se estableció la relación de un álbum con muchas fotos y la asociación de muchas fotos con muchas etiquetas. A partir de esas relaciones se añadieron la consulta de fotos de un álbum, el filtro por etiqueta, la búsqueda por título, el rango de calificación, la paginación y el orden de los resultados.

Sobre esa base se añadieron los DTOs y la validación global para revisar los datos antes de llegar a los servicios. La API rechaza campos desconocidos, títulos vacíos, calificaciones fuera de rango, direcciones de imagen inválidas y parámetros de consulta incorrectos, con mensajes en español. La actualización parcial reutiliza las reglas de creación y conserva los valores que no se envían.

La creación y edición de fotos también se ampliaron para recibir `albumId` y etiquetas como texto. Las etiquetas se normalizan, se reutilizan cuando ya existen y se crean cuando son nuevas, sin duplicarlas. Estas operaciones usan transacciones para revertir sus cambios si ocurre un error.

Luego se completó el CRUD de álbumes con nombres únicos y se incorporó el manejo de errores de PostgreSQL: un nombre duplicado devuelve `409` y una referencia inexistente devuelve `400`. Al eliminar un álbum, sus fotos permanecen con `album: null`.

Después se incorporaron usuarios, registro, inicio de sesión y consulta del perfil autenticado. Las contraseñas se guardan como hashes bcrypt y el login entrega un JWT con el identificador, correo y rol del usuario. Los guards globales comprueban primero la autenticación y después los permisos: las consultas de fotos son públicas, crear y editar exige sesión, y eliminar requiere el rol `admin`. El seed incorpora un administrador de prueba y las pruebas E2E verifican el flujo completo con PostgreSQL.

A continuación se relacionó cada foto con su autor. Al crear una foto, la API la asigna al usuario que inició sesión, tomando su identificador del token. La edición quedó reservada al autor de la foto y a los administradores; cualquier otro usuario recibe `403`. Para obtener el usuario autenticado en los controladores se añadió el decorador `@UsuarioActual()`, y las pruebas E2E comprueban estos permisos con PostgreSQL.

La etapa más reciente integra la API con un cliente web. Como el cliente se ejecuta en `localhost:4200` y la API en `localhost:3000`, el navegador los trata como orígenes distintos y aplica la política CORS. Por eso la API incorporó `helmet`, que agrega cabeceras HTTP de protección (`X-Content-Type-Options`, `Strict-Transport-Security`, `Content-Security-Policy`, entre otras), y `enableCors`, que permite únicamente los orígenes indicados en la variable `CORS_ORIGIN`. También se corrigió el seed, que usaba una imagen de Picsum inexistente (`id/150`).

Sobre esa base se creó el proyecto Angular `album-web`. La URL de la API y los modelos (`Etiqueta`, `Foto`, `Pagina<T>` y `NuevaFoto`) reflejan el JSON que devuelve el backend. `AuthService` guarda el token en una signal y en `localStorage`, y expone `autenticado` como una signal computada para que la interfaz se actualice sola al iniciar o cerrar sesión. `FotosService` arma los filtros con `HttpParams` y ofrece las operaciones de listar, crear, actualizar y eliminar.

El token se adjunta a cada petición mediante un interceptor funcional, registrado con `provideHttpClient(withInterceptors([authInterceptor]))`. Si la API responde `401` con un token guardado, el interceptor cierra la sesión. La ruta `fotos/nueva` está protegida por un guard funcional que redirige a `/login` cuando no hay sesión; aun así, la API sigue verificando el token y el rol en cada petición.

La galería carga las fotos al iniciar, permite buscar por título y muestra el botón Eliminar solo con sesión. Si un usuario sin rol `admin` intenta eliminar, la API responde `403` y la tarjeta muestra el aviso. El formulario de nueva foto no repite las reglas del servidor: muestra los mensajes de class-validator tal como los devuelve el `ValidationPipe` de NestJS.

Con la integración funcionando se completó el reto de esa etapa. Cada tarjeta permite cambiar la calificación mediante `PATCH /api/fotos/:id` sin recargar la página; la galería se pagina con los botones Anterior y Siguiente, calculando el total de páginas con `total` y `limit`; y la página `/registro` crea la cuenta con `POST /api/auth/registro` e inicia sesión automáticamente.

La última etapa preparó el proyecto para producción. La API se documentó con Swagger: el plugin de `@nestjs/swagger` lee los DTOs y las reglas de class-validator, `@ApiTags()` agrupa las rutas de cada controlador y `@ApiBearerAuth()` marca con un candado las que piden token. La documentación queda en `/docs`, con el botón **Authorize** para probar las rutas protegidas pegando el JWT.

La configuración común de la aplicación (prefijo, helmet, CORS, `ValidationPipe` y filtro de errores) se reunió en la función `configurarApp()` de `app.setup.ts`, que usan tanto `main.ts` como las pruebas. Así las pruebas e2e se ejecutan con las mismas reglas que producción. Sobre esa base se añadió `test/fotos.e2e-spec.ts`, que levanta la aplicación completa con el seed cargado e inicia sesión como administrador para comprobar los códigos `200`, `201`, `204`, `400`, `401` y `404`.

La conexión a PostgreSQL dejó de estar escrita en `app.module.ts`: ahora `src/config/database.ts` la arma a partir de `DATABASE_URL` o de las variables `DB_*`. En producción se desactiva `synchronize` y la estructura se aplica con migraciones; la migración `Inicial` se generó con la CLI de TypeORM sobre una base vacía y se ejecuta automáticamente al arrancar. Por último, la base se publicó en Neon, la API en Render como Web Service y el cliente como sitio estático, que usa la URL pública de la API mediante los *environments* de Angular.

## Tecnologías

- Node.js, TypeScript y npm en ambos proyectos.
- NestJS 12, PostgreSQL, TypeORM y el controlador `pg` para la API.
- class-validator, class-transformer y @nestjs/mapped-types para validar los DTOs.
- @nestjs/jwt y bcryptjs para tokens y hashes de contraseñas; @nestjs/config para cargar la configuración desde `.env`.
- helmet para las cabeceras de seguridad y CORS de Express para el acceso desde el cliente web.
- @nestjs/swagger para la documentación OpenAPI, y la CLI de TypeORM con dotenv para las migraciones.
- ES Modules en la API: las importaciones relativas utilizan la extensión `.js`.
- Angular 22 con componentes standalone, signals y el control de flujo `@if` y `@for`.
- `HttpClient` con interceptor funcional y guard funcional de rutas.
- Bootstrap 5.3 como base de estilos, con una hoja de estilos propia y la tipografía Archivo.
- Vitest en ambos proyectos, Supertest para las pruebas E2E de la API, y Oxlint y Prettier para revisión y formato.
- Neon para PostgreSQL en la nube y Render para publicar la API y el cliente.

## Estructura

Cada proyecto mantiene su propia configuración, dependencias y pruebas. En la API, la organización del código mantiene separados los módulos, los controladores, los servicios, los DTOs y las entidades:

```text
.
├── backend-taller-nest-angular/
│   ├── src/
│   │   ├── albumes/
│   │   │   ├── dto/                    # CreateAlbumDto y UpdateAlbumDto
│   │   │   ├── entities/album.entity.ts
│   │   │   ├── albumes.controller.ts
│   │   │   ├── albumes.service.ts
│   │   │   └── albumes.module.ts
│   │   ├── auth/
│   │   │   ├── dto/                    # RegistroDto y LoginDto
│   │   │   ├── auth.controller.ts      # Registro, login y perfil
│   │   │   ├── auth.service.ts         # Hash bcrypt y firma de JWT
│   │   │   ├── auth.module.ts          # Configuración de JWT y guards globales
│   │   │   ├── auth.guard.ts           # Verificación del token Bearer
│   │   │   ├── roles.guard.ts          # Autorización por rol
│   │   │   ├── decorators.ts           # @Public(), @Roles() y @UsuarioActual()
│   │   │   └── *.spec.ts               # Pruebas de autenticación, roles y rutas
│   │   ├── fotos/
│   │   │   ├── dto/                    # CreateFotoDto, UpdateFotoDto y QueryFotosDto
│   │   │   ├── entities/               # foto.entity.ts y etiqueta.entity.ts
│   │   │   ├── fotos.controller.ts
│   │   │   ├── fotos.controller.spec.ts
│   │   │   ├── fotos.service.ts
│   │   │   └── fotos.module.ts
│   │   ├── usuarios/
│   │   │   ├── entities/usuario.entity.ts
│   │   │   ├── usuarios.service.ts
│   │   │   ├── usuarios.module.ts
│   │   │   └── seed-admin.ts           # Administrador de prueba con bcrypt
│   │   ├── common/typeorm-exception.filter.ts
│   │   ├── config/database.ts          # Conexión con DATABASE_URL o DB_*, synchronize y migraciones
│   │   ├── migrations/                 # Migración Inicial generada con la CLI de TypeORM
│   │   ├── app.setup.ts                # configurarApp(): prefijo, helmet, CORS, validación y errores
│   │   ├── app.module.ts               # Módulos de la API y conexión a PostgreSQL
│   │   ├── data-source.ts              # DataSource para la CLI de TypeORM
│   │   ├── main.ts                     # configurarApp, Swagger en /docs e inicio del servidor
│   │   └── seed.ts                     # Datos de ejemplo y administrador
│   ├── test/
│   │   ├── app.e2e-spec.ts             # Validaciones, CRUD, filtros y paginación
│   │   ├── auth.e2e-spec.ts            # Autenticación, permisos y autoría
│   │   ├── fotos.e2e-spec.ts           # Aplicación completa con el seed: 200, 201, 204, 400, 401 y 404
│   │   └── metadata-plugin.ts          # Metadatos de decoradores para Vitest
│   ├── api.http                        # Peticiones para REST Client
│   ├── auth.http                       # Registro, login, perfil y permisos de fotos
│   ├── nest-cli.json                   # Plugin de Swagger
│   └── .env.example                    # Plantilla de configuración sin secretos reales
├── frontend-taller-nest-angular/
│   └── src/
│       ├── app/
│       │   ├── api.config.ts           # URL base de la API, tomada del environment
│       │   ├── app.config.ts           # Router, HttpClient e interceptor
│       │   ├── app.routes.ts           # Rutas; fotos/nueva usa el guard
│       │   ├── core/                   # auth-interceptor.ts y auth-guard.ts
│       │   ├── models/foto.ts          # Interfaces de la respuesta de la API
│       │   ├── services/               # AuthService y FotosService
│       │   └── pages/                  # galeria, login, registro y nueva-foto
│       ├── environments/               # URL de la API en desarrollo y en producción
│       ├── index.html                  # Bootstrap y tipografía
│       └── styles.css                  # Estilos globales y animaciones
└── README.md
```

## Modelo de datos

La entidad `Foto` contiene `id`, `titulo`, `descripcion`, `calificacion`, `ruta`, `fotografo`, `creadoEn` y `actualizadoEn`, además de las relaciones `album`, `etiquetas` y `autor`. La descripción y el fotógrafo son opcionales. La base conserva el valor predeterminado `0` para la calificación, pero el DTO de creación exige enviarla entre `0` y `5`.

La entidad `Usuario` contiene `id`, `nombre` de hasta 80 caracteres, `email` único, `password`, `rol`, `createdAt` y la colección `fotos`. Los roles disponibles son `usuario` y `admin`; el registro asigna `usuario` de forma predeterminada. La contraseña usa un hash bcrypt con factor de costo `10`, se excluye de las consultas habituales mediante `select: false` y no se devuelve al registrar un usuario ni al consultar su perfil.

### Relaciones

- **Álbum y fotos (1:N):** un `Album` tiene `id`, `nombre` único y la colección `fotos`. Cada foto puede pertenecer a un álbum o tener la relación en `null`. Al eliminar un álbum, sus fotos se conservan y la relación queda en `null`.
- **Fotos y etiquetas (N:M):** una `Etiqueta` tiene `id`, `texto` único y su colección `fotos`. Una foto puede tener varias etiquetas y una etiqueta puede estar asociada a varias fotos. La tabla intermedia `foto_etiquetas` registra estas asociaciones usando las columnas `fotoId` y `etiqueta_id`.
- **Usuario y fotos (1:N):** cada foto guarda a su autor en la columna `autorId` y un usuario puede ser autor de muchas fotos. El autor se asigna al crear la foto con el usuario del token. Al eliminar un usuario, sus fotos se conservan con `autor: null`.

El listado y la consulta individual de fotos cargan el álbum, las etiquetas y el autor. Como estas consultas son públicas, del autor solo se devuelven `id` y `nombre`; el correo no se muestra. La consulta de fotos de un álbum devuelve el objeto del álbum con su colección `fotos`.

## Rutas de la API

Todas las rutas comienzan con `/api`.

| Método | Ruta | Descripción | Acceso | Respuestas |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/registro` | Registra un usuario sin devolver la contraseña | Público | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Valida credenciales y devuelve `access_token` | Público | `200`, `400`, `401` |
| `GET` | `/api/auth/perfil` | Consulta los datos del usuario autenticado | Sesión | `200`, `401` |
| `GET` | `/api/fotos` | Lista fotos con filtros y paginación | Público | `200`, `400` |
| `GET` | `/api/fotos/:id` | Consulta una foto con su álbum, etiquetas y autor | Público | `200`, `400`, `404` |
| `POST` | `/api/fotos` | Crea una foto con álbum y etiquetas opcionales; el autor es el usuario del token | Sesión | `201`, `400`, `401` |
| `PATCH` | `/api/fotos/:id` | Actualiza los campos enviados | Autor o `admin` | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/fotos/:id` | Elimina una foto, sin cuerpo de respuesta | `admin` | `204`, `400`, `401`, `403`, `404` |
| `GET` | `/api/albumes` | Lista los álbumes ordenados por `id` | Público | `200` |
| `GET` | `/api/albumes/:id` | Consulta un álbum | Público | `200`, `400`, `404` |
| `GET` | `/api/albumes/:id/fotos` | Consulta un álbum con sus fotos | Público | `200`, `400`, `404` |
| `POST` | `/api/albumes` | Crea un álbum con nombre único | Público | `201`, `400`, `409` |
| `PATCH` | `/api/albumes/:id` | Actualiza el nombre de un álbum | Público | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/albumes/:id` | Elimina un álbum y conserva sus fotos, sin cuerpo de respuesta | Público | `204`, `400`, `404` |

El controlador de álbumes tiene `@Public()` a nivel de clase, por lo que todas sus rutas mantienen el acceso público. Los identificadores de ruta pasan por `ParseIntPipe`: un valor como `abc` devuelve `400`. Si la foto o el álbum solicitado no existe, la API devuelve `404`.

### Autenticación y roles

`AuthModule` registra `AuthGuard` y `RolesGuard` como `APP_GUARD`, en ese orden. `@Public()` permite omitir la verificación del token y `@Roles(Rol.ADMIN)` restringe una ruta a administradores. Las rutas protegidas reciben el JWT en la cabecera:

```http
Authorization: Bearer <access_token>
```

`AuthGuard` verifica la firma y la expiración, y guarda el payload en `request.usuario`. Este contiene `sub` (id del usuario), `email`, `rol`, `iat` y `exp`. La consulta del perfil usa `sub` para buscar al usuario en la base de datos. `RolesGuard` consulta el rol del payload para decidir si permite la operación.

El decorador `@UsuarioActual()`, creado con `createParamDecorator`, entrega ese payload como parámetro de los métodos del controlador, sin repetir `request.usuario`. Lo usan la consulta del perfil y las rutas para crear y editar fotos. Al crear, el servicio asigna `autor: { id: usuario.sub }`. Al editar, compara el autor de la foto con `sub` y, si el usuario no es el autor ni tiene el rol `admin`, lanza `ForbiddenException` antes de aplicar cambios.

La ausencia del token produce `401` con `Token no proporcionado`; un token inválido o expirado produce `401` con `Token inválido o expirado`. El login con credenciales incorrectas devuelve `401` con `Credenciales incorrectas`. Si el token es válido pero el rol no alcanza, la respuesta es `403` con `No tienes permiso para esta acción`. Editar una foto ajena sin ser administrador devuelve `403` con `Solo el autor de la foto o un administrador puede editarla`.

### Validación de los cuerpos

`CreateFotoDto`, `UpdateFotoDto`, `CreateAlbumDto`, `UpdateAlbumDto`, `RegistroDto` y `LoginDto` definen los datos aceptados. El `ValidationPipe` global transforma las consultas, valida las reglas y rechaza campos desconocidos con `400`. Los mensajes de validación se devuelven como una lista; las reglas de fotos y álbumes tienen mensajes en español.

- Para crear una foto se necesitan `titulo` no vacío de hasta 100 caracteres, `calificacion` numérica entre `0` y `5` y `ruta` con una URL válida `http` o `https`.
- `descripcion` y `fotografo` son opcionales. `albumId` debe ser un entero positivo que corresponda a un álbum existente; se puede omitir o enviar `null` para una foto sin álbum. El autor no se envía en el cuerpo: `autor` o `autorId` se rechazan como campos no permitidos.
- `etiquetas` recibe un arreglo de textos no vacíos de hasta 30 caracteres. Se recortan los espacios, se convierten a minúsculas y se eliminan los duplicados. Las etiquetas existentes se reutilizan y las nuevas se crean.
- En `PATCH`, `PartialType` permite omitir campos sin modificar los valores guardados. Si se envían etiquetas, reemplazan las asociaciones anteriores; `[]` las vacía. `albumId: null` quita el álbum, y `null` permite vaciar la descripción o el fotógrafo. Título, calificación, ruta y etiquetas no aceptan `null`.
- Para un álbum se requiere un nombre no vacío de hasta 80 caracteres. Se recortan sus espacios y la base impide repetirlo, tanto al crear como al editar.
- Para registrar un usuario se necesitan `nombre` no vacío de hasta 80 caracteres, `email` válido y `password` de texto no vacío. El login requiere `email` y `password`; enviar un `rol` en el registro se rechaza como campo no permitido. Repetir un correo registrado devuelve `409`.

La creación y edición de fotos usan transacciones: un error de referencia revierte también las etiquetas creadas durante esa petición. El filtro de PostgreSQL responde `400` si el álbum no existe y `409` si se repite un nombre de álbum.

### Filtros del listado de fotos

| Parámetro | Valor predeterminado | Comportamiento |
| --- | --- | --- |
| `min` | `0` | Calificación mínima incluida, entre `0` y `5` |
| `max` | `5` | Calificación máxima incluida, entre `0` y `5` |
| `q` | Sin filtro | Busca una coincidencia parcial en el título, sin distinguir mayúsculas y minúsculas |
| `page` | `1` | Página solicitada, entero mayor que cero |
| `limit` | `10` | Cantidad de fotos por página, entero entre `1` y `50` |
| `etiqueta` | Sin filtro | Filtra por el texto exacto de una etiqueta |
| `orden` | Por `id` ascendente | Acepta `asc` o `desc` para ordenar por calificación, con desempate por `id` ascendente |

Los filtros se pueden combinar. Se eliminan los espacios al inicio y al final de `q` y `etiqueta`; si quedan vacíos, no se aplican. Un rango con `min > max`, calificaciones fuera de `0` a `5`, una página menor que uno, un límite fuera de `1` a `50`, un valor numérico inválido, un campo desconocido o un `orden` distinto de `asc` y `desc` devuelve `400`.

```text
GET /api/fotos?min=3&max=5&q=Foto&page=1&limit=5&etiqueta=playa&orden=desc
```

El listado devuelve la página de resultados junto con los datos de paginación. `total` es la cantidad de fotos que cumplen los filtros antes de aplicar la paginación:

```json
{
  "data": [
    {
      "id": 1,
      "titulo": "Foto 1",
      "descripcion": null,
      "calificacion": 4.3,
      "ruta": "https://picsum.photos/id/10/600/400",
      "fotografo": null,
      "creadoEn": "2026-11-25T05:00:00.000Z",
      "actualizadoEn": "2026-11-25T05:00:00.000Z",
      "album": { "id": 1, "nombre": "Viajes" },
      "etiquetas": [{ "id": 1, "texto": "playa" }],
      "autor": { "id": 1, "nombre": "Administrador" }
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 5
}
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

2. Instalar las dependencias de la API y crear su `.env` a partir de la plantilla. Ajustar `DB_PASSWORD` a la instalación local y reemplazar el valor de `JWT_SECRET` por una clave propia:

   ```powershell
   cd backend-taller-nest-angular
   npm ci
   Copy-Item .env.example .env
   ```

   | Variable | Uso |
   | --- | --- |
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a PostgreSQL local; por defecto `localhost`, `5432` y la base `album` |
   | `DATABASE_URL` | Cadena de conexión única con SSL, usada en la nube; si existe, reemplaza a las variables `DB_*` |
   | `NODE_ENV` | Con `production` desactiva `synchronize` y aplica las migraciones pendientes al arrancar |
   | `JWT_SECRET` | Clave para firmar y verificar tokens; es obligatoria |
   | `JWT_EXPIRES_IN` | Duración de los tokens; usa `1h` si se omite |
   | `PORT` | Puerto HTTP; usa `3000` si se omite |
   | `CORS_ORIGIN` | Orígenes que pueden llamar a la API, separados por comas; usa `http://localhost:4200` si se omite |

   `ConfigModule` carga estas variables desde `.env` y `src/config/database.ts` arma con ellas la conexión. El archivo `.env` está excluido de Git.

3. Cargar los datos de ejemplo e iniciar la API:

   ```bash
   npm run seed
   npm run start:dev
   ```

4. En otra terminal, instalar las dependencias del cliente e iniciarlo:

   ```bash
   cd frontend-taller-nest-angular
   npm ci
   npm start
   ```

La aplicación queda disponible en `http://localhost:4200`, la API en `http://localhost:3000/api` y su documentación en `http://localhost:3000/docs`. La raíz `/` de la API responde `404`.

El cliente toma la dirección de la API de los *environments* de Angular: `src/environments/environment.development.ts` apunta a `http://localhost:3000/api` y se usa con `npm start`; `src/environments/environment.ts` contiene la URL pública y se usa en la compilación de producción.

`autoLoadEntities: true` registra las entidades declaradas por los módulos. En desarrollo, `synchronize` crea o ajusta las tablas al iniciar; en producción se desactiva y la estructura de la base se aplica únicamente con migraciones.

### Datos de ejemplo

`npm run seed` reinicia las tablas `foto_etiquetas`, `fotos`, `etiquetas` y `albumes`, incluidos sus identificadores. Después crea:

- 3 álbumes: Viajes, Guayaquil y Naturaleza.
- 6 etiquetas: playa, ciudad, noche, cielo, montaña y río.
- 20 fotos con calificación aleatoria entre `0` y `5`, imagen de Picsum, un álbum, una o dos etiquetas distintas y el administrador como autor.
- Un administrador de prueba con correo `admin@album.com`, contraseña `Admin12345` y rol `admin`. La contraseña se guarda con bcrypt. Si el correo ya existe, el seed actualiza esa cuenta sin duplicarla; los demás usuarios se conservan.

**Este comando elimina los datos existentes y debe usarse únicamente para reiniciar los datos de prueba.**

## Documentación con Swagger

Con la API en marcha, la documentación queda en `http://localhost:3000/docs` y la especificación OpenAPI en `http://localhost:3000/docs-json`. El plugin de `@nestjs/swagger`, activado en `nest-cli.json`, genera el esquema de cada DTO a partir de sus tipos y de las reglas de class-validator, por lo que no hace falta repetir cada campo. `UpdateFotoDto` y `UpdateAlbumDto` usan `PartialType` de `@nestjs/swagger` para que también se documenten.

Las rutas se agrupan en `fotos`, `albumes` y `auth`. Las que piden token muestran un candado: para probarlas se inicia sesión con `POST /api/auth/login`, se copia el `access_token`, se pulsa **Authorize**, se pega el token y luego se usa **Try it out** en la ruta deseada.

## Migraciones

En desarrollo, `synchronize` mantiene las tablas al día con las entidades. En producción esa opción se desactiva, porque compara entidades y base y la altera sin dejar historial: renombrar una columna, por ejemplo, puede borrar sus datos. En su lugar, cada cambio de estructura es un archivo en `src/migrations` con un método `up()` para aplicarlo y `down()` para revertirlo.

La CLI de TypeORM trabaja sobre el código compilado y usa el `DataSource` de `src/data-source.ts`, que carga el `.env` con dotenv:

| Comando | Uso |
| --- | --- |
| `npm run migration:generate -- src/migrations/<Nombre>` | Compara las entidades con la base y genera una migración con los cambios |
| `npm run migration:run` | Aplica las migraciones pendientes y las registra en la tabla `migrations` |

La migración `Inicial` crea el tipo `usuarios_rol_enum`, las tablas `usuarios`, `albumes`, `fotos`, `etiquetas` y `foto_etiquetas`, sus índices y sus claves foráneas. Se generó sobre una base vacía, ya que sobre una base creada por `synchronize` no habría diferencias que generar. Con `NODE_ENV=production`, `migrationsRun` aplica las migraciones pendientes cada vez que la API arranca.

## Despliegue

La aplicación se publica con servicios que tienen planes gratuitos: PostgreSQL en Neon, la API como Web Service en Render y el cliente como Static Site en Render, todos a partir de este repositorio.

1. **Base de datos.** En Neon se crea un proyecto y se copia la cadena de conexión de su base, con la forma `postgresql://usuario:clave@ep-xxxx.neon.tech/neondb?sslmode=require`. Para usarla desde el equipo local sin afectar el desarrollo, se guarda junto con `NODE_ENV=production` en `backend-taller-nest-angular/.env.production.local`, archivo que Git ignora.

2. **API.** En Render se crea un Web Service conectado al repositorio con esta configuración:

   | Opción | Valor |
   | --- | --- |
   | Root Directory | `backend-taller-nest-angular` |
   | Build Command | `npm install --include=dev && npm run build` |
   | Start Command | `npm run start:prod` |

   | Variable de entorno | Valor |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | Cadena de conexión de Neon |
   | `JWT_SECRET` | Clave larga y propia |
   | `CORS_ORIGIN` | URL pública del cliente |

   `--include=dev` es necesario porque, con `NODE_ENV=production`, npm omite las dependencias de desarrollo, entre ellas el CLI de Nest que compila el proyecto. Al arrancar, la API aplica la migración `Inicial` sobre la base de Neon. Para cargar los datos de ejemplo en Neon desde el equipo local, después de `npm run build`, se ejecuta `node --env-file=.env.production.local dist/seed.js`; al usar `NODE_ENV=production`, primero se aplica la migración.

3. **Cliente.** La URL pública de la API se coloca en `frontend-taller-nest-angular/src/environments/environment.ts`. En Render se crea un Static Site conectado al repositorio:

   | Opción | Valor |
   | --- | --- |
   | Root Directory | `frontend-taller-nest-angular` |
   | Build Command | `npm install && npm run build` |
   | Publish Directory | `dist/album-web/browser` |
   | Regla de reescritura | `/*` hacia `/index.html` (Rewrite), para que las rutas de Angular funcionen al recargar |

4. **Conexión entre servicios.** Una vez creado el Static Site, su URL se registra en la variable `CORS_ORIGIN` de la API, sin barra final, para que el navegador permita las peticiones del cliente.

5. **Verificación.** La documentación se prueba en <https://album-api-n1tk.onrender.com/docs> y el cliente en <https://album-web-c5u9.onrender.com>. En el plan gratuito de Render la API se suspende tras un tiempo sin uso, por lo que la primera petición puede tardar cerca de un minuto.

Ambos servicios se vuelven a desplegar automáticamente con cada `push` a `main`, siempre que el cambio afecte a su carpeta (Root Directory).

## Pruebas

### Peticiones HTTP

Los archivos `.http` de la API se abren en VS Code con la extensión REST Client y cada petición se ejecuta con **Send Request**, manteniendo el servidor iniciado. Sus peticiones se ejecutan en orden.

El archivo `auth.http` comprueba el flujo de autenticación y permisos. Usa respuestas con nombre para reutilizar el correo registrado, los tokens y el identificador de una foto creada para la prueba, y elimina únicamente esa foto:

| Comprobación | Resultado esperado |
| --- | --- |
| Crear foto sin token | `401` |
| Registrar un usuario | `201`, sin contraseña en la respuesta |
| Registrar el mismo correo | `409` |
| Iniciar sesión | `200` con `access_token` |
| Consultar el perfil y crear una foto con sesión | `200` y `201`, con el usuario como autor |
| Editar la foto propia | `200` |
| Registrar e iniciar sesión con otro usuario | `201` y `200` |
| Editar la foto ajena con el otro usuario | `403` |
| Enviar `autor` en el cuerpo al crear | `400` |
| Eliminar la foto con el token del primer usuario | `403` |
| Iniciar sesión como administrador y editar la foto ajena | `200` y `200`, con el mismo autor |
| Eliminar esa foto como administrador | `204` sin cuerpo |
| Consultar la foto eliminada | `404` |

El archivo `api.http` conserva las comprobaciones de validaciones, relaciones, filtros y CRUD de álbumes, con un login de administrador para las operaciones protegidas de fotos.

### Consultas desde PowerShell

Con el servidor y PostgreSQL en ejecución, también se pueden realizar las consultas desde PowerShell:

```powershell
# Listado, filtros, paginación y orden
curl.exe http://localhost:3000/api/fotos
curl.exe "http://localhost:3000/api/fotos?min=3&max=5&page=1&limit=3"
curl.exe "http://localhost:3000/api/fotos?q=Foto%201"
curl.exe "http://localhost:3000/api/fotos?etiqueta=playa&orden=desc"

# Álbumes y sus fotos
curl.exe http://localhost:3000/api/albumes
curl.exe http://localhost:3000/api/albumes/1/fotos

# Ejemplos de errores 400 y 404
curl.exe -i "http://localhost:3000/api/fotos?min=5&max=2"
curl.exe -i http://localhost:3000/api/fotos/abc
curl.exe -i http://localhost:3000/api/fotos/999999
```

Los resultados dependen de los datos existentes: el seed asigna calificaciones, álbumes y etiquetas aleatoriamente, por lo que los registros y los totales pueden variar entre cargas.

### Pruebas automatizadas

| Proyecto | Comando | Uso |
| --- | --- | --- |
| API | `npm test` | Pruebas unitarias y de integración HTTP con servicios o repositorios simulados |
| API | `npm run test:cov` | Pruebas unitarias con cobertura |
| API | `npm run test:e2e` | Pruebas de extremo a extremo con PostgreSQL |
| API | `npm run test:e2e -- auth` | Solo el seed de administrador y el flujo E2E de autenticación y roles |
| API | `npm run test:e2e -- fotos` | Solo la aplicación completa contra la base de `.env`; requiere el seed cargado |
| Cliente | `npm test` | Pruebas unitarias de componentes, servicios, interceptor y guard |

Las pruebas unitarias de la API comprueban el filtro de errores, los servicios de autenticación, los guards globales, el decorador `@UsuarioActual()` y los permisos de las rutas de autenticación y fotos. Cubren hashes bcrypt, JWT válidos, inválidos y expirados, y respuestas `401` y `403`.

Las E2E de `test/app.e2e-spec.ts` verifican validaciones, CRUD de fotos y álbumes, etiquetas, transacciones y regresiones de filtros, orden y paginación. Las de `test/auth.e2e-spec.ts` usan los módulos reales de autenticación y fotos: comprueban el seed de administrador sin duplicados, registro, correo duplicado, login, perfil sin contraseña, eliminación según el rol, autor asignado al crear y edición permitida solo al autor o a un administrador.

`test/fotos.e2e-spec.ts` importa `AppModule` completo, aplica `configurarApp()` e inicia sesión como administrador. Comprueba el listado con paginación (`200`), una foto inexistente (`404`), crear sin token (`401`), crear con datos inválidos (`400`) y crear y eliminar una foto con el administrador (`201` y `204`). Usa la base configurada en `.env`, por lo que requiere ejecutar antes `npm run seed`.

Las E2E de `app` y `auth` usan un esquema temporal con un identificador único que se elimina al terminar; no usan las tablas de desarrollo. Por defecto se conectan a la instalación local de PostgreSQL; se puede elegir otra conexión con `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASSWORD` y `TEST_DB_NAME`.

La integración también se puede comprobar desde las herramientas de desarrollo del navegador, en la pestaña Red. Después de iniciar sesión, las peticiones llevan la cabecera `Authorization: Bearer ...`, y las respuestas de la API incluyen `Access-Control-Allow-Origin: http://localhost:4200` junto con las cabeceras de helmet, como `X-Content-Type-Options: nosniff`.

## Compilación y formato

| Proyecto | Comando | Uso |
| --- | --- | --- |
| API | `npm run build` | Compila el proyecto |
| API | `npm run lint` | Revisa el código con Oxlint y análisis de tipos |
| API | `npm run format` | Aplica Prettier a `src` y `test` |
| Cliente | `npm run build` | Compilación de producción en `dist/album-web` |

## Evidencias

Las capturas de las pruebas manuales se reúnen en [`Pruebas - Taller_NestJS-Angular.pdf`](Pruebas%20-%20Taller_NestJS-Angular.pdf). La primera parte recorre la aplicación en el equipo local: galería, registro, búsqueda, permisos de calificación y eliminación, login con errores, paginación y creación de fotos. La segunda repite esas comprobaciones sobre la versión publicada en Render con la base de Neon.

## Referencias

- NestJS, CORS: <https://docs.nestjs.com/security/cors>
- NestJS, Helmet: <https://docs.nestjs.com/security/helmet>
- Angular, interceptores HTTP: <https://angular.dev/guide/http/interceptors>
- Angular, guards de rutas: <https://angular.dev/guide/routing/route-guards>
- MDN, CORS: <https://developer.mozilla.org/es/docs/Web/HTTP/CORS>
- NestJS, OpenAPI (Swagger): <https://docs.nestjs.com/openapi/introduction>
- NestJS, pruebas: <https://docs.nestjs.com/fundamentals/testing>
- TypeORM, migraciones: <https://typeorm.io/>
- Render, desplegar una aplicación Node: <https://render.com/docs/deploy-node-express-app>
- Neon, documentación: <https://neon.com/docs>

## Autor

Karel Gonzalez. Taller de NestJS y Angular de la asignatura Desarrollo de Aplicaciones Web.
