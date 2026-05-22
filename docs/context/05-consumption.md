# 05-consumption.md — Module 5: Consumption Management

---

## Responsibility

Real-time net consumption calculation per client order, per article, per recipient.
Feeds from M3 (distribution) and M4 (returns) automatically.

---

## Core Formula

```
consumedQty = Σ distributedQty (all linked BS) − Σ returnedQty (all linked BRT)
```

### Recalculation Trigger
- Recalculated **SYNCHRONOUSLY** on every BS or BRT validation
- **NEVER** via cron job or batch process
- Always inside the same Prisma transaction as the triggering BS/BRT

---

## Analysis Axes

| Axis | Description |
|---|---|
| By ClientOrder | All articles consumed for one order — distributed / returned / net |
| By Product | Total consumption over a period, breakdown by recipient |
| By Recipient | Total consumption per room/entity, breakdown by article |
| By Period | Date range filter, combinable with other axes |

---

## Theoretical Consumption (Optional Feature)

- Defined per **(ClientOrder × Product)** couple
- Example: "15g of thread per pull for order CMD-00001"
- Stored in `TheoreticalConsumption` table
- Deviation auto-calculated:
  ```
  deviation = theoreticalQty − consumedQty
  shown as: value (g) + percentage (%)
  ```
- Feature is **optional** — system works fully without it
- Useful for detecting over-consumption anomalies
- Activate per order as needed

---

## Unit Conversions

### Rule: Computed at display time ONLY — NEVER stored as movements

| Conversion | Formula | Where used |
|---|---|---|
| g → metres | `rate = (conesCount × metresPerCone) / totalWeightGrams` | Reports + exports |
| g → pieces | `rate = piecesCount / totalWeightGrams` | Reports + exports |

### Example (g → metres)
```
Supplier: MIC Africa | Product: Cromo MT 24 100% coton
500 cones × 4125 m/cone = 2 062 500 m total
Total weight: 155 000 g
Rate: 2 062 500 / 155 000 = 13.25 m/g

So: 1g of this thread = 13.25 metres
```

### Storage
- Rates stored in `ConversionRate` table per (SupplierProduct, fromUnit, toUnit)
- Only used when generating reports — never used to modify stock values

---

## Reports

All reports exportable as **PDF** and **Excel**.

| Report | Content |
|---|---|
| By ClientOrder | All BS + BRT for the order, net consumed per article |
| By Product | Consumption history over chosen period |
| By Recipient | Total per room/entity, article breakdown |
| Comparative | Theoretical vs real (if theoretical defined) |

Access: MAGASINIER (read only), RESPONSABLE_ACHAT (read only), DIRECTEUR (full + export), ADMIN (full + export), COMPTABLE (export)

---

## DB Tables Involved

```
Consumption                 (real-time aggregate, updated on every BS/BRT)
TheoreticalConsumption      (optional target per ClientOrder × Product)
ConversionRate              (g→m, g→pieces rates per SupplierProduct)
```

### Consumption Record Fields
```
productId, clientOrderId (optional), recipientId (optional),
distributedQty, returnedQty, consumedQty,
theoreticalQty (optional), unit, updatedAt
```

---

## Use Cases

### UC-09: View Consumption by Client Order
- Actors: MAGASINIER (read), RESPONSABLE_ACHAT (read), DIRECTEUR, ADMIN
- Precondition: at least one BS linked to the order
- View: distributed / returned / net consumed per article in real-time
- Show deviation from theoretical if defined
- Export PDF / Excel

### UC-10: Define Theoretical Consumption
- Actors: ADMIN, DIRECTEUR
- Open ClientOrder → "Consommation théorique" tab
- Per article: enter expected quantity + unit → save
- System auto-calculates deviation vs real consumption
