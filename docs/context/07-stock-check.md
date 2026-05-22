# 07-stock-check.md — UC-13: Stock Coverage Check

---

## Responsibility

Before launching production for a client order, verify that sufficient
raw materials are available in stock. Generate purchase requests automatically
for missing or insufficient articles.

---

## Business Context

When a new client order arrives (e.g. 15,000 pantalons for ZARA):
- Responsable Achat sends the required supply list to the Magasinier
- Magasinier checks stock coverage for each required article
- System shows what is covered, what is partial, what is missing
- Missing items → auto-generate DA for purchase

---

## Two Entry Methods (same result)

### Method 1 — Platform workflow
Responsable Achat opens the ClientOrder directly on the platform,
enters supply needs per article, system instantly compares with StockLevel.

### Method 2 — Manual entry
Magasinier receives paper request from Responsable Achat,
creates a FBC (Fiche de Besoin Commande) manually,
enters the same data, system performs same calculation.

Both methods produce identical output and create the same `StockNeedCheck` record.

---

## Coverage Calculation

Per article, at time of check:

| Status | Condition | Display |
|---|---|---|
| ✅ `COUVERT` | availableQty ≥ neededQty | "Stock suffisant : X disponible" |
| ⚠️ `PARTIEL` | 0 < availableQty < neededQty | "Insuffisant : manque X unités" |
| ❌ `MANQUANT` | availableQty = 0 | "Rupture totale : X unités à commander" |

`availableQty` = **snapshot** of `StockLevel.quantity` at time of check (stored for traceability).

---

## Auto DA Generation

For all articles with status `PARTIEL` or `MANQUANT`:
- Button: "Générer DA automatique"
- Creates a DA with **missing quantities only**:
  - PARTIEL: `missingQty = neededQty − availableQty`
  - MANQUANT: `missingQty = neededQty`
- Responsable Achat takes over to transform DA → BC

---

## Reference

- FBC reference: `FBC-XXXXX`

---

## DB Tables Involved

```
StockNeedCheck          (FBC header)
StockNeedCheckItem      (per article: needed, available, missing, status)
```

### StockNeedCheckItem Key Fields
```
stockNeedCheckId, productId,
neededQty, availableQty (snapshot), missingQty,
status (COUVERT | PARTIEL | MANQUANT), unit
```

---

## Use Case

### UC-13: Stock Coverage Check
- Actors: RESPONSABLE_ACHAT (Method 1), MAGASINIER (Method 2), ADMIN
- Precondition: ClientOrder exists or is being created
- Flow:
  1. Open / create ClientOrder
  2. Enter supply needs per article (product + qty + unit)
  3. System instantly compares with StockLevel
  4. Coverage result shown per article
  5. Click "Générer DA automatique" for PARTIEL + MANQUANT articles
- Result: FBC-XXXXX created, DA auto-generated for missing items
