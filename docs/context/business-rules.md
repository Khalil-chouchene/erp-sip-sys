# business-rules.md — Critical Business Rules & Constraints

> Read this file whenever implementing any feature that touches stock,
> documents, workflow, or business calculations.
> These rules are NON-NEGOTIABLE.

---

## Stock Rules

| Rule | Detail |
|---|---|
| **Never negative stock** | Block ANY operation that would result in StockLevel.quantity < 0 |
| **Stock is source of truth** | Always read from StockLevel — never derive from movements |
| **Every change = movement** | Every stock increment/decrement MUST create a StockMovement in the same transaction |
| **Immediate updates** | Stock updated synchronously — no deferred or async stock changes |
| **Cancellation reversal** | Cancelling a BS or BRT MUST automatically reverse its stock impact |

---

## Document Workflow Rules

| Rule | Detail |
|---|---|
| **Flexible workflow** | No document step is mandatory — BC without DA is valid, Invoice without BA is valid |
| **No blocking transitions** | System must NEVER block a document creation due to a missing prior document |
| **No hard deletes** | Validated documents: CANCELLED only (with reason), never deleted |
| **Cancellation requires reason** | motif field required when cancelling any validated document |
| **Full traceability** | Every document stores: userId, createdAt, updatedAt, sourceDocument reference |

---

## Weight Control Rules

| Rule | Detail |
|---|---|
| **Manual fraud alerts ONLY** | Alerts NEVER triggered automatically — always explicit operator confirmation |
| **3g threshold** | deviation ≤ 3g/unit → CONFORME. deviation > 3g/unit → notify operator |
| **Threshold is configurable** | ADMIN can change the 3g threshold via settings |
| **Reference weight per couple** | Weight reference stored per (Supplier × Product) in SupplierProduct table |
| **Progressive learning** | Reference weight updated only when operator chooses METTRE_A_JOUR_REF |
| **MQTT scale scope** | Connected scale used for Module 6 (supplier reception) ONLY — not for distribution |

---

## Consumption Rules

| Rule | Detail |
|---|---|
| **Synchronous recalc** | Consumption recalculated on every BS/BRT validation — NEVER via cron |
| **In-transaction** | Consumption update in the same Prisma transaction as BS/BRT |
| **Formula** | `consumedQty = Σ distributedQty − Σ returnedQty` |
| **Conversions display-only** | g→metres, g→pieces computed at display time — NEVER stored as movements |

---

## Return Rules

| Rule | Detail |
|---|---|
| **One BRT → multiple BS** | A single BRT can reference multiple original BS |
| **returnedQty ≤ distributedQty** | Per article, across all BRTs referencing the same BS |
| **Partial returns OK** | Multiple BRTs can reference the same BS over time |

---

## Distribution Rules

| Rule | Detail |
|---|---|
| **Central warehouse only** | All distributions from central SIP warehouse — no inter-site transfers |
| **Fixed recipients list** | Recipient selected from ADMIN-managed list — no free text |
| **ClientOrder optional** | BS can exist without linking to a ClientOrder |

---

## Data Rules

| Rule | Detail |
|---|---|
| **No hard deletes** | Use `isActive: false` (products, suppliers, recipients) or status fields (documents) |
| **No Site table** | Only one operational site (SIP central) — no multi-site data model |
| **Deferred fields** | Supplier detail fields, BL fields → defined during dev phase, do not block implementation |
| **ERP integration** | ClientOrder can be sourced from ERP (`source: ERP`) — integration details TBD |

---

## What NOT to Do

```
❌ Do NOT add a Site table
❌ Do NOT enforce strict document sequence
❌ Do NOT trigger fraud alerts automatically
❌ Do NOT store g→m or g→pieces conversions as stock movements
❌ Do NOT allow negative stock under any circumstance
❌ Do NOT use hard deletes on any business entity
❌ Do NOT use the MQTT scale for distribution operations
❌ Do NOT run consumption recalculation as a cron/batch job
❌ Do NOT access Prisma directly in controllers
❌ Do NOT trust client-side role claims — always validate via JWT Guard
```
