# 01-stock.md — Module 1: Stock Management

---

## Responsibility

Central product catalog and real-time stock tracking.
Every stock change anywhere in the system flows through this module.

---

## Product Catalog

### Fields

| Field | Type | Notes |
|---|---|---|
| `reference` | String | Auto-generated `PRD-XXXXX` |
| `designation` | String | Required |
| `description` | String? | Optional |
| `categoryId` | FK | Category table |
| `primaryUnit` | Unit enum | Required |
| `secondaryUnit` | Unit? | Optional |
| `unitWeightGrams` | Float? | Reference weight per unit in grams |
| `minStockThreshold` | Float | Alert trigger level |
| `maxStockThreshold` | Float? | Optional upper bound |
| `photoUrl` | String? | Optional |
| `isActive` | Boolean | Default true — no hard deletes |

### Units Enum
```
KG | GRAMME | BOBINE | METRE | PIECE
```

### Categories
```
fils | boutons | fermetures | emballages | étiquettes | autres MP
```

### Unit Weight Display Rule
```
IF unitWeightGrams IS SET AND primaryUnit IN (PIECE, BOBINE):
  Show alongside quantity: "X units ≈ Y kg"
  WHERE Y = (X × unitWeightGrams) / 1000

Examples:
  4000 buttons  (unitWeightGrams=1g)   → "4 000 pièces ≈ 4 kg"
  500 cones     (unitWeightGrams=310g) → "500 bobines ≈ 155 kg"
```

- Display only — never stored as a separate field
- Helps magasinier weigh the correct amount on manual scale
- The connected MQTT scale is for Module 6 ONLY (supplier reception)
- Stock is ALWAYS decremented in primaryUnit regardless

---

## Stock Level

- Table: `StockLevel` — one record per product (1:1)
- Updated in real-time on every validated BS, BRT, BR, or correction
- **NEVER allow negative stock** — validate before any decrement operation

### Stock Status (for UI display)

| Status | Condition |
|---|---|
| Normal | quantity > minStockThreshold |
| Bas | quantity approaching minStockThreshold |
| Critique | quantity near 0 |
| Rupture | quantity = 0 |

---

## Stock Movements

Every stock change MUST create a `StockMovement` record **in the same Prisma transaction**.

### Movement Types

| Type | Trigger | Module |
|---|---|---|
| `ENTREE` | BR validated | M2 |
| `SORTIE` | BS validated | M3 |
| `RETOUR` | BRT validated | M4 |
| `ENTREE` (corrected) | Weight anomaly confirmed | M6 |
| `CORRECTION` | Manual admin correction | M1 |

### Movement Record Fields
```
productId, type, quantity, unit,
sourceDocument (e.g. "BR-00001"),
sourceType ("BR" | "BS" | "BRT" | "CORRECTION"),
reason (optional — for manual corrections),
userId, createdAt
```

---

## Manual Stock Corrections

- Allowed roles: ADMIN, MAGASINIER
- Reason/justification: **optional** (not mandatory)
- Creates a `CORRECTION` movement with full traceability
- Cannot result in negative stock

---

## Low Stock Alerts

- Triggered when: `StockLevel.quantity < Product.minStockThreshold`
- Creates a `Notification` record: type `STOCK_BAS` or `STOCK_RUPTURE`
- Displayed as badge on dashboard
- Notification targets: ADMIN, MAGASINIER

---

## DB Tables Involved

```
Category
Product
StockLevel      (1:1 with Product)
StockMovement   (1:N with Product)
```

---

## Use Cases

### UC-01: View Stock Dashboard
- Actors: MAGASINIER, DIRECTEUR, ADMIN
- Show real-time stock per product
- Filter by category, search by reference/designation
- Highlight low/critical/rupture status
- One-click list of products in alert

### UC-02: Manual Stock Correction
- Actors: MAGASINIER, ADMIN
- Select product → enter corrected qty + unit → optional reason → validate
- Block if result would be negative
- Auto-creates CORRECTION StockMovement
