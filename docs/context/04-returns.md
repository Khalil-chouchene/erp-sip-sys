# 04-returns.md — Module 4: Internal Returns

---

## Responsibility

Re-integration of unused raw materials after a production order is complete.
Links returned quantities back to original BS for accurate consumption calculation.

---

## Key Business Logic

After a production room finishes a client order (e.g. 500 pulls),
leftover materials (e.g. unused thread cones) are returned to the warehouse.

This triggers:
1. Stock incremented (RETOUR movement)
2. Net consumption recalculated: `consumed = distributed − returned`

---

## BRT — Bon de Retour

### Reference: `BRT-XXXXX`

### Statuses
```
BROUILLON → VALIDE → ANNULE
```

### Critical Rules

**One BRT can reference MULTIPLE BS**
- Common scenario: materials from 2 different BS returned together
- Example: Salle de Jamila returns leftover thread from BS-00012 and BS-00015 in one trip
- Search original BS by: reference, date, product code, recipient

**Partial returns are ALLOWED across time**
- Multiple BRTs can reference the same BS
- Example: partial return week 1, remainder returned week 3
- System tracks cumulative returned qty per BS per article

**Quantity constraint (per article)**
```
returnedQty ≤ (distributedQty on referenced BS(es) − already returned qty)
```
Block and show error if exceeded.

### Creation Flow
1. Select recipient (who is returning)
2. Search + select one or more original BS
3. Per article: system shows distributed qty (from BS) as reference
4. Enter returned qty ≤ distributed qty
5. Optional: condition ("bon état" | "endommagé")
6. Validate

### On Validation
- Stock incremented immediately (RETOUR movement in same Prisma transaction)
- Net consumption recalculated synchronously (see 05-consumption.md)
- Validated BRT: cannot be deleted — only CANCELLED with reason

### On Cancellation
- Stock automatically decremented (reverse RETOUR movement)
- Consumption recalculated immediately

---

## DB Tables Involved

```
Return              (BRT header)
ReturnItem          (articles per BRT)
  → links to Distribution (original BS)
  → links to Product
```

### ReturnItem Key Fields
```
returnId, distributionId (original BS), productId,
distributedQty (snapshot from BS — for reference display),
returnedQty, unit, condition (optional)
```

---

## Use Cases

### UC-08: Record Internal Return (BRT)
- Actors: MAGASINIER, ADMIN
- Precondition: at least one validated BS exists for this recipient
- Flow:
  1. New BRT → select recipient
  2. Search BS by ref / date / article code
  3. Select one or more BS
  4. Per article: enter returned qty (≤ distributed)
  5. Optional condition
  6. Validate
- Alt: returnedQty > distributedQty → BLOCKED + error
- Result: BRT-XXXXX validated, stock incremented, consumption recalculated
