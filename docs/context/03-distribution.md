# 03-distribution.md — Module 3: Internal Distribution

---

## Responsibility

Manage outgoing stock from central warehouse to internal production rooms
and group entities. Full traceability of what was sent, to whom, and when.

---

## Key Constraints

- Distribution ALWAYS from central warehouse — no inter-site transfers
- Recipients from **fixed list managed by ADMIN only** — no free text input
- BS can contain **multiple articles** in one document
- Link to ClientOrder is **optional** — BS can exist without one

---

## Recipients

Managed exclusively by ADMIN.

| Type | Examples |
|---|---|
| `SALLE_PRODUCTION` | "Salle de Jamila", "Salle de Thourya" |
| `ENTITE_INTERNE` | "Hera Confection" |
| `SOCIETE_EXTERNE` | "BicaPack" |

Fields: name, type, location (optional), isActive

---

## Client Orders

- Created manually in platform OR imported from external ERP
- Source: `MANUEL | ERP`
- Minimal fields: reference `CMD-XXXXX`, clientName (e.g. "ZARA"),
  designation (e.g. "15 000 pantalons"), orderDate
- Multiple BS can be linked to one ClientOrder
- Consolidated view of all BS per order available

---

## BS — Bon de Sortie

### Reference: `BS-XXXXX`

### Statuses
```
BROUILLON → VALIDE → ANNULE
```

### Creation Rules
- Actors: MAGASINIER, ADMIN
- Select recipient from list (mandatory)
- Link to ClientOrder (optional)
- Add articles: product + quantity + unit
- System shows weight equivalent if PIECE or BOBINE:
  `"4 000 pièces ≈ 4 kg"` (display only — see 01-stock.md)

### Validation Rules
- **Block if requested qty > available stock** — show error with real stock level
- Stock decremented IMMEDIATELY on validation (SORTIE movement)
- Validated BS: cannot be deleted — only CANCELLED with reason

### Cancellation Rules
- Requires reason (motif)
- Stock automatically re-credited (reverse SORTIE movement)
- Consumption recalculated immediately (see 05-consumption.md)

---

## DB Tables Involved

```
Recipient
ClientOrder
Distribution        (BS)
DistributionItem    (articles per BS)
```

---

## Use Cases

### UC-06: Create BS
- Actors: MAGASINIER, ADMIN
- Precondition: stock sufficient for all requested articles
- Flow: new BS → select recipient → optional ClientOrder → add articles → validate
- Alt A: qty > stock → BLOCKED + error message showing available stock
- Alt B: save as BROUILLON
- Result: BS-XXXXX validated, stock decremented, consumption updated

### UC-07: Cancel BS
- Actors: MAGASINIER, ADMIN
- Precondition: BS in VALIDE status
- Flow: open BS → cancel → enter reason → confirm
- Result: BS → ANNULE, stock re-credited, consumption recalculated
