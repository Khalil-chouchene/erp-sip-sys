# CLAUDE.md — GroupeSip

> Coding rules and conventions for Claude Code.
> For business logic, specs, and architecture details → read @docs/context/

---

## Before Coding Any Feature

**Step 1 — Always load project foundation:**
```
@docs/context/00-overview.md
```

**Step 2 — Load the relevant module doc(s):**

| Feature involves | Read |
|---|---|
| Products, stock levels, movements | `@docs/context/01-stock.md` |
| Suppliers, DA, BC, BR, BA, Invoice | `@docs/context/02-purchase.md` |
| BS, recipients, client orders | `@docs/context/03-distribution.md` |
| BRT, partial returns | `@docs/context/04-returns.md` |
| Consumption calc, reports, conversions | `@docs/context/05-consumption.md` |
| Scale, MQTT, weight deviation, fraud | `@docs/context/06-weight-control.md` |
| Stock coverage check, FBC, auto-DA | `@docs/context/07-stock-check.md` |

**Step 3 — Always check constraints:**
```
@docs/context/business-rules.md
```

**Step 4 — Check existing DB relations before creating/modifying models:**
```
@prisma/schema.prisma
```

**Cross-module example** (validating a BS touches M3 + M5):
```
@docs/context/03-distribution.md @docs/context/05-consumption.md
```

---

## Cross-Module Access

Only read another module doc if the current task directly depends on it.

**When necessary:**
- Validating a BS → must check `05-consumption.md` (triggers recalculation)
- Creating a BR → must check `06-weight-control.md` (triggers weighing)
- Generating auto-DA → must check `02-purchase.md` (DA creation rules)

**Rule:** If missing info from another module would produce incorrect or
incomplete code → load it. Otherwise stay focused on the current module doc.

---

## Modular Architecture Rules

**Structure:** Feature-based, each domain = isolated module containing:
`Controller → Service → Data Access (Prisma) → DTOs → Routes`

**Module Independence:**
- No direct dependency on another module's internals
- Cross-module communication via injected public services only
- Prisma client is SHARED — but each module accesses only its own tables
  Exception: transactional operations (e.g. BS validation updates Stock +
  Consumption) use a single prisma.$transaction passed across services

**Adding Features:**
- New feature = new module — never modify existing modules unless
  backward compatibility requires it
- Core layers (Auth/JWT/RBAC, base DB schema, shared utils) are stable
- Future features (IoT, analytics, M7 bobinage) → new independent module only

**Goal:** Scalable · Low coupling · No breaking changes when extending

---

## Stack

- **Frontend:** Next.js (App Router) + React + TypeScript
- **Backend:** NestJS + TypeScript
- **ORM:** Prisma only — no raw SQL except for complex reports
- **DB:** PostgreSQL
- **Auth:** JWT + bcrypt
- **IoT:** MQTT + EMQX broker
- **Containers:** Docker + Docker Compose

---

## Architecture Rules

```
Controller → Service → Repository (Prisma)
```

- No direct DB access in controllers
- No business logic in controllers — services only
- No direct Prisma calls outside of service layer
- One NestJS module per business domain (see docs/context/00-overview.md)

---

## Folder Structure

```
apps/
  backend/
    src/
      auth/
      users/
      products/
      stock/
      suppliers/
      purchase/
      distribution/
      returns/
      consumption/
      weight-control/
      mqtt/
      stock-check/
      reports/
      notifications/
      common/
        guards/
        decorators/
        filters/
        interceptors/
        dto/
  frontend/
    app/
    components/
    lib/
    hooks/
prisma/
  schema.prisma
docs/
  context/
```

---

## Coding Rules

### General
- TypeScript strict mode everywhere — no `any`
- All mutations store `userId`, `createdAt`, `updatedAt`
- No hard deletes — use `isActive: false` or status fields
- Never allow negative stock — always validate before decrement

### API
- All responses: `{ data, message, statusCode }`
- Use DTOs with `class-validator` for all inputs
- Use `@Roles()` decorator + `RolesGuard` on every endpoint
- HTTP status codes: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found

### Auth & RBAC
- JWT required on all routes except `/auth/login`
- Role checked via `RolesGuard` — never trust client-side role
- Roles: `ADMIN | MAGASINIER | RESPONSABLE_ACHAT | DIRECTEUR | COMPTABLE`

### Prisma
- Always use transactions (`prisma.$transaction`) when multiple tables are affected
- Use `select` to avoid over-fetching
- Stock movements always created inside the same transaction as the stock update

### Document References
- Auto-generated, sequential, zero-padded 5 digits
- Format: `DA-00001`, `BC-00001`, `BR-00001`, `BS-00001`, `BRT-00001`
- Generation handled in a shared `ReferenceService`

### MQTT
- Topic namespace: `groupesip/scale/{deviceId}/weight`
- Simulator active in development, auto-disabled in production
- Weight control logic lives in `WeightControlModule` only

### Consumption
- Recalculated **synchronously** on every BS/BRT validation
- Never via cron or batch
- Always inside a Prisma transaction with the triggering BS/BRT

### Conversions (g → metres, g → pieces)
- Computed at **display time only** — never stored as movements
- Logic lives in `ConsumptionModule` / report helpers

---

## What NOT to Do

- ❌ No `Site` table — one operational site only
- ❌ No strict document workflow enforcement — steps are flexible
- ❌ No automatic fraud alerts — always manual operator action
- ❌ No raw SQL for simple CRUD
- ❌ No business logic in controllers
- ❌ No hard deletes on any entity
- ❌ No direct Prisma access outside services
- ❌ Do not use MQTT scale for distribution operations (Module 6 only)