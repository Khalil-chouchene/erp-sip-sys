# future-m7-bobinage.md — Module 7: Predictive Bobinage Model

> STATUS: FUTURE — Do NOT implement this module yet.
> Keep architecture open for it. Read for context only.

---

## Business Context

Predicting the exact quantity of sewing thread (bobinage) needed for a client order
is one of the **most critical and difficult** challenges in textile production.

### The Problem
- Under-order → **blocks the entire production chain** (unacceptable)
- Over-order → excess bobbins returned to stock (acceptable, but costly)
- Current process: manual estimation, low accuracy, always uncertain

### The Goal
Minimize leftover bobbins while guaranteeing zero production shortage.
Even for large orders (e.g. 15,000 pantalons ZARA), accuracy must be high.

### Business Rule
```
Always OVER-estimate slightly.
Leftover = acceptable.
Shortage = production stoppage = unacceptable.
```

---

## Prediction Inputs (to be refined in design phase)

| Input | Examples |
|---|---|
| Article type | pantalon, jacket, pull, chemise |
| Fabric type | djin, coton, viscose, polyester |
| Size / metrage | S/M/L/XL, fabric length per piece (metres) |
| Weight (g) | weight of finished article |
| Order quantity | e.g. 15,000 units |
| Historical data | past consumption for similar orders (from M5) |
| Thread reference | specific thread type and supplier |

---

## Expected Output

- Recommended bobbin quantity per thread reference
- Confidence interval: min / recommended / max
- Comparison with historical similar orders
- Safety buffer percentage (configurable)

---

## Technical Approach Options (to evaluate in design phase)

1. **Rule-based formula** — per article type + fabric combination (fast to implement, lower accuracy)
2. **Statistical model** — based on historical M5 consumption data (medium accuracy)
3. **ML regression model** — once sufficient historical data accumulated (highest accuracy)

Recommended path: start with rule-based, evolve to ML as data grows.

---

## Data Foundation (already in place via M5)

The `Consumption` and `TheoreticalConsumption` tables from Module 5
will provide the historical dataset needed to train the prediction model.
This is why M5 data quality is important even before M7 is built.

---

## When to Implement

- After M5 has accumulated at least 6 months of consumption data
- After business rules and article types are fully documented
- Design phase needed before any implementation
