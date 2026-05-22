# 06-weight-control.md — Module 6: Weight Control (Anti-fraud)

---

## Responsibility

Verify actual weight of supplier deliveries against declared weight on BL.
Detect under-weight deliveries (fraud or error) via connected scale over MQTT.

---

## Module Objectives

- Reduce material losses from under-weight deliveries
- Improve quality control at goods reception
- Detect supplier anomalies and fraud
- Provide complete traceability of all weighings
- Automate loss calculation and reporting

---

## Scale Integration Architecture

```
Physical scale (model TBD)
  → Hardware interface: RS232 / USB / Ethernet
  → MQTT Bridge (adapter — to be selected with scale model)
  → EMQX Broker (Docker, port 1883)
  → HonoJS ??  WeightControlModule (MQTT subscriber)
  → PostgreSQL

MQTT topic: groupesip/scale/{deviceId}/weight
```

### MQTT Simulator
- Integrated for development and testing
- Configurable: simulated weight, intentional deviation, send frequency
- Auto-disabled in production when physical scale is connected
- Physical scale model: **not yet chosen** — bridge adapter TBD

---

## When Weight Control is Triggered

- Automatically triggered when a BR (Bon de Réception) is validated (M2)
- Runs **in parallel** with stock increment
- Operator places cones/units on the scale
- Real weight received via MQTT in real-time

---

## Reference Weight System (3-Level Logic)

### Storage
Reference weight stored in `SupplierProduct.referenceWeightGrams`
One value per (Supplier × Product) couple — learned progressively over time.

### Verification formula
```
realWeightPerUnit (g) = (realWeight_kg × 1000) / quantity
deviation (g) = realWeightPerUnit − referenceWeightGrams
```

### Example
```
Supplier: MIC Africa | Product: Cromo MT 24 100% coton
Reference weight: 310g/cone

Reception: 500 cones, declared weight 155 kg
realWeightPerUnit = (155 × 1000) / 500 = 310g
deviation = 310 − 310 = 0g → ✅ CONFORME

Another reception: 500 cones, real weight 153.5 kg
realWeightPerUnit = (153.5 × 1000) / 500 = 307g
deviation = 307 − 310 = −3g → at threshold, notify operator
```

---

## Alert Logic — 3 Levels

### Level 1 — Auto check
System calculates deviation on BR validation.

### Level 2 — Operator notification
```
deviation ≤ 3g/unit → ✅ CONFORME — no action, WeightControl saved
deviation > 3g/unit → 🔔 Notification + popup to operator
```

### Level 3 — Operator decision (NEVER automatic)
Popup presents 3 choices:

| Choice | Code | Effect |
|---|---|---|
| Use for this batch only | `UTILISER_CE_LOT` | Reference unchanged, deviation noted for this BR only |
| Update reference weight | `METTRE_A_JOUR_REF` | New weight becomes norm for this SupplierProduct |
| Report anomaly (fraud alert) | `SIGNALER_ANOMALIE` | Manual fraud alert triggered → WeightAlert created |

### CRITICAL
**Fraud alerts are NEVER triggered automatically.**
**Always require explicit manual operator confirmation.**

---

## Stock Correction After Anomaly

If operator confirms anomaly (SIGNALER_ANOMALIE):
1. `ReceptionItem.correctedQty` updated to reflect real quantity
2. `Reception.status` → `CORRIGE`
3. Corrected `StockMovement` created (ENTREE with corrected qty)
4. Full traceability: original qty + corrected qty + deviation + operator

---

## Fraud Alert Lifecycle

```
OUVERTE → EN_TRAITEMENT → CLOTUREE
```

### Alert Report Contains
- Supplier name + reference
- Product reference
- BR reference
- Declared weight (from BL) vs real weight (from scale)
- Deviation in grams and percentage
- Date, time, operator identity
- Treatment notes

### Alert Access
- ADMIN: full access (view + manage + close)
- MAGASINIER: read only
- RESPONSABLE_ACHAT: read only
- DIRECTEUR: read only

---

## Loss Reporting Dashboard

| KPI | Description |
|---|---|
| Total losses detected | Missing weight cumulated over period |
| Losses by supplier | Ranked list of suppliers with deviations |
| Open alerts | Count of OUVERTE alerts |
| Weighing history | All weighings with results |
| Conformity rate | % of conforming deliveries per supplier |

Export: PDF + Excel
Access: MAGASINIER, DIRECTEUR, ADMIN

---

## DB Tables Involved

```
WeightControl       (one per BR — links to Reception, Supplier, Product)
WeightAlert         (one per triggered fraud alert — links to WeightControl)
SupplierProduct     (stores referenceWeightGrams — updated by METTRE_A_JOUR_REF)
```

### WeightControl Key Fields
```
receptionId (unique), supplierId, productId,
declaredWeight (kg), realWeight (kg), quantity,
referenceWeightPerUnit (g), realWeightPerUnit (g),
deviation (g), deviationPct (%),
status, operatorAction, userId, createdAt
```

---

## Use Cases

### UC-11: Weigh Delivery and Handle Deviation
- Actors: MAGASINIER, ADMIN
- Precondition: BR validated, EMQX active, scale connected or simulator active
- Flow:
  1. BR validation → weight control interface opens
  2. Operator places units on scale
  3. Real weight received via MQTT
  4. System calculates realWeightPerUnit + deviation
  5. ≤ 3g → CONFORME, saved, done
  6. > 3g → popup with 3 choices (see above)
- Result: WeightControl record saved with all details

### UC-12: Follow and Close Fraud Alert
- Actors: ADMIN (full), MAGASINIER / RESPONSABLE_ACHAT / DIRECTEUR (read)
- Precondition: WeightAlert in OUVERTE
- Flow: open alert → view report → add notes → EN_TRAITEMENT → CLOTUREE
- Result: alert closed, full history preserved
