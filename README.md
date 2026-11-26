# RouteLedger AI

Sistema de gestión de entregas para logística urbana con ingesta de eventos, reconciliación de estado, cálculo de costos y agente conversacional con tool calling.

## Cómo levantar el proyecto

### Con Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Servicios disponibles:
- **API**: http://localhost:3000
- **Swagger**: http://localhost:3000/docs
- **Frontend**: http://localhost:5173

### Sin Docker

Requisitos previos: Node.js 22+, PostgreSQL 16, Redis 7.

```bash
cp .env.example .env
```

**Backend:**

```bash
cd Test_RouteLedger_AI_Backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

**Frontend (en otra terminal):**

```bash
cd Test_RouteLedger_AI_Frontend
npm install
npm run dev
```

### Cómo probar

```bash
cd Test_RouteLedger_AI_Backend
npm test
```

```bash
cd Test_RouteLedger_AI_Frontend
npx vitest run
```

Usuarios demo (password: `admin123`):

| Email | Rol | Comercios |
|---|---|---|
| admin@routeledger.com | admin | Todos |
| operator@routeledger.com | operator | Tienda Tech |
| operator2@routeledger.com | operator | Farmacia Salud |

## Decisiones de arquitectura

**Arquitectura hexagonal global** en lugar de por módulo. Con ~5 contextos de dominio en un MVP, separar por módulo duplicaría carpetas sin aportar valor. `domain/` y `application/` son 100% framework-agnostic; todo NestJS vive en `infrastructure/`.

**CQRS ligero con buses in-memory.** Commands para escrituras (ingesta de eventos), Queries para lecturas (reportes, búsqueda). Permite separar flujos de lectura y escritura sin la complejidad de event sourcing.

**Consultas parametrizadas (Prisma)** para toda búsqueda de texto libre. Se rechazó la concatenación directa de SQL sugerida por el negocio porque introduce SQL Injection (OWASP A03:2021).

**JWT + RBAC con permisos explícitos por comercio.** Se rechazó el acceso irrestricto de operadores a todos los comercios porque viola el principio de menor privilegio. La tabla `user_merchants` define permisos explícitos.

**Agente con tool calling y autorización determinista.** El LLM selecciona herramientas y redacta respuestas, pero toda autorización, validación y cálculo ocurre server-side. Protección contra prompt injection en 6 capas.

**Cálculo de costos determinista** con `Decimal.js` para precisión financiera y Haversine para distancias. Recargo nocturno (15%) basado en hora local del comercio, no UTC.

## Supuestos asumidos

- Los eventos pueden llegar desordenados; el sistema reordena por `eventOccurredAt` y recomputa el estado actual.
- Una entrega se identifica por `trackingNumber` (único), no por `deliveryId`.
- El primer evento con un `trackingNumber` desconocido crea la entrega automáticamente.
- `FALLIDA` puede alcanzarse desde cualquier estado no-terminal; cobra 40% de la tarifa base sin distancia ni recargo nocturno.
- El recargo nocturno (20:00–06:00) se determina por la zona horaria del comercio, no UTC.
- Los gaps en la cadena de estados (ej. CREADA→RECOGIDA sin ASIGNADA) se rechazan; el gap debe llenarse primero.
- `eventId` es el identificador de idempotencia; duplicados retornan 409 Conflict.
- El mock LLM es suficiente para demostrar el flujo de agente sin API key.

## Fuera de alcance

- **Event sourcing completo**: se persisten eventos pero el estado se recomputa en memoria, no desde un event store.
- **Notificaciones en tiempo real** (WebSockets/SSE) para cambios de estado.
- **Tests E2E con base de datos real**: los tests son unitarios con mocks. E2E requeriría testcontainers.
- **Autenticación con refresh tokens**: el JWT expira en 1h sin mecanismo de renovación automática.
- **Multi-tenancy a nivel de base de datos** (schemas separados por comercio).
- **CI/CD pipeline** y despliegue a cloud.
- **Métricas/observabilidad** (OpenTelemetry, Prometheus).
- **Internacionalización** del frontend más allá de español.

## Qué haría distinto con más tiempo

- **Event sourcing real** con un event store (EventStoreDB o tabla append-only) para trazabilidad completa de cómo se llegó a cada estado y costo.
- **Tests de integración** con testcontainers (PostgreSQL + Redis reales) para validar queries Prisma y cache.
- **CQRS con proyecciones separadas**: modelos de lectura desnormalizados para reportes, actualizados async por eventos.
- **Rate limiting por tenant** en lugar de global, para evitar que un comercio degrade el servicio de otros.
- **Refresh tokens + rotación** con HttpOnly cookies y protección CSRF.
- **OpenTelemetry** con traces distribuidos para correlacionar ingesta → cálculo → reporte.
- **Particionamiento de tablas** por fecha en `delivery_events` y `cost_calculations` para queries de rango eficientes a escala.
