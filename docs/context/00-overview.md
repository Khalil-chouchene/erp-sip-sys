# 00-overview.md — GroupeSip Platform Overview

> Read this file at the start of every session.
> For module-specific specs → read the corresponding 0X file.

---

## Project

| Parameter | Value |
|---|---|
| Client | GroupeSip — textile confection company (Tunisia) |
| Goal | Centralized raw material lifecycle management |
| Operational site | Site Central SIP only (single site) |
| Other entities | 2–5 group entities — distribution recipients only, NOT platform users |
| Users | < 10 users |
| Language | French only (UI, error messages, labels) |
| Intranet | Production floor (magasinier, scale operator) |
| Internet | Managers via HTTPS (Nginx reverse proxy) |
| Auth | Login + password — JWT + bcrypt — no SSO, no 2FA |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + React + TypeScript |
| Backend | HonoJSJS + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| IoT | MQTT + EMQX broker |
| Containers | Docker + Docker Compose |
| Reverse Proxy | Nginx |

---

## Modules Map

| File | Module | Description |
|---|---|---|
| `01-stock.md` | M1 — Stock | Product catalog, stock levels, movements |
| `02-purchase.md` | M2 — Purchase | DA → BC → BR → BA → Invoice |
| `03-distribution.md` | M3 — Distribution | BS, recipients, client orders |
| `04-returns.md` | M4 — Returns | BRT, partial returns |
| `05-consumption.md` | M5 — Consumption | Real-time net consumption, reports |
| `06-weight-control.md` | M6 — Weight Control | MQTT scale, fraud detection |
| `07-stock-check.md` | UC-13 — Stock Check | Pre-order coverage verification |
| `business-rules.md` | All | Critical constraints — read before any feature |
| `future-m7-bobinage.md` | M7 (future) | Predictive bobinage model — DO NOT implement yet |

---

## Roles & Permissions

### Role Definitions

| Role | Description |
|---|---|
| `ADMIN` | Full access + system configuration + user management |
| `MAGASINIER` | Stock, reception, local purchase, distribution, returns, weight control |
| `RESPONSABLE_ACHAT` | Local + international purchases, supplier management |
| `DIRECTEUR` | Read-only all modules + exports + reports |
| `COMPTABLE` | Financial documents only (invoices, purchase vouchers) |

### Permission Matrix

| Action | ADMIN | MAGASINIER | RESP_ACHAT | DIRECTEUR | COMPTABLE |
|---|:---:|:---:|:---:|:---:|:---:|
| Manage users & settings | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage product catalog | ✅ | ✅ | ❌ | 👁 | ❌ |
| Manage suppliers | ✅ | ❌ | ✅ | 👁 | ❌ |
| Purchase request — local | ✅ | ✅ | ✅ | ✅ | ❌ |
| Purchase request — international | ✅ | ❌ | ✅ | ✅ | ❌ |
| Create PO — local | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create PO — international | ✅ | ❌ | ✅ | ❌ | ❌ |
| Receive goods (BR) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Weight control / scale | ✅ | ✅ | ❌ | ❌ | ❌ |
| Trigger fraud alert | ✅ | ✅ | ❌ | ❌ | ❌ |
| Create BS (distribution) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Record return BRT | ✅ | ✅ | ❌ | ❌ | ❌ |
| View consumption | ✅ | 👁 | 👁 | 👁 | ❌ |
| Access invoices / BA | ✅ | ✅ | ✅ | 👁 | ✅ |
| Comptabiliser facture | ✅ | ✅ | ✅ | ❌ | ✅ |
| Export reports | ✅ | ❌ | ❌ | ✅ | ✅ |
| Configure alert thresholds | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage recipients list | ✅ | ❌ | ❌ | ❌ | ❌ |
| Follow / close fraud alerts | ✅ | 👁 | 👁 | 👁 | ❌ |
| Stock coverage check | ✅ | ✅ | ✅ | ❌ | ❌ |

> ✅ Full — 👁 Read only — ❌ No access

---

## HonoJSJS Backend Modules

| Module | Responsibility |
|---|---|
| `AuthModule` | JWT login, bcrypt, Guards, decorators |
| `UsersModule` | User CRUD, role management |
| `ProductsModule` | Catalog, categories, unit weight logic |
| `StockModule` | StockLevel, StockMovement, low-stock alerts |
| `SuppliersModule` | Supplier CRUD, SupplierProduct, ConversionRate |
| `PurchaseModule` | Full cycle: DA, BC, BR, BA, Invoice |
| `DistributionModule` | BS, Recipients, ClientOrder |
| `ReturnModule` | BRT, partial returns |
| `ConsumptionModule` | Real-time calc, theoretical, reports |
| `WeightControlModule` | Weighing, deviation logic, fraud alerts |
| `MqttModule` | EMQX connection, topics, simulator |
| `StockCheckModule` | FBC, coverage calc, auto-DA generation |
| `ReportsModule` | PDF + Excel exports |
| `NotificationsModule` | In-app alerts |

---

## Docker Services

```
frontend   → Next.js      port 3000
backend    → HonoJSJS       port 3001
database   → PostgreSQL   port 5432
broker     → EMQX         MQTT: 1883 / Dashboard: 18083
proxy      → Nginx        80 (dev) / 443 (prod)
```

---

## Document Reference Codes

| Document | Code | Example |
|---|---|---|
| Demande d'Achat | `DA-XXXXX` | DA-00001 |
| Bon de Commande | `BC-XXXXX` | BC-00001 |
| Bon de Réception | `BR-XXXXX` | BR-00001 |
| Bon d'Achat | `BA-XXXXX` | BA-00001 |
| Facture | `FAC-XXXXX` | FAC-00001 |
| Bon de Sortie | `BS-XXXXX` | BS-00001 |
| Bon de Retour | `BRT-XXXXX` | BRT-00001 |
| Commande Client | `CMD-XXXXX` | CMD-00001 |
| Fiche Besoin Commande | `FBC-XXXXX` | FBC-00001 |
| Produit | `PRD-XXXXX` | PRD-00001 |

All references: auto-generated, sequential, zero-padded 5 digits, via shared `ReferenceService`.

---

## DB Tables — Quick Reference (30 tables)

| Domain | Tables |
|---|---|
| Auth | `User` |
| Stock | `Category`, `Product`, `StockLevel`, `StockMovement` |
| Suppliers | `Supplier`, `SupplierProduct`, `ConversionRate` |
| Purchase | `PurchaseRequest`, `PurchaseRequestItem`, `PurchaseOrder`, `PurchaseOrderItem`, `Reception`, `ReceptionItem`, `PurchaseVoucher`, `Invoice`, `InvoiceItem` |
| Distribution | `Recipient`, `ClientOrder`, `Distribution`, `DistributionItem` |
| Returns | `Return`, `ReturnItem` |
| Consumption | `Consumption`, `TheoreticalConsumption` |
| Weight Control | `WeightControl`, `WeightAlert` |
| Stock Check | `StockNeedCheck`, `StockNeedCheckItem` |
| System | `Notification` |
