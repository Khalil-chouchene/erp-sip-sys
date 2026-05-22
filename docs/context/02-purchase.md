# 02-purchase.md — Module 2: Purchase Management

---

## Responsibility

Full supplier purchase cycle from request to invoicing.
Covers both local and international purchases.

---

## Purchase Types

| Type | Who can create DA | Who can create BC |
|---|---|---|
| `LOCAL` | MAGASINIER, RESPONSABLE_ACHAT, DIRECTEUR, ADMIN | MAGASINIER, RESPONSABLE_ACHAT, ADMIN |
| `INTERNATIONAL` | RESPONSABLE_ACHAT, DIRECTEUR, ADMIN | RESPONSABLE_ACHAT, ADMIN |

Both types follow the **identical document cycle** — no workflow difference.

---

## Document Workflow

```
DA (Demande d'Achat)
  ↓ [optional — BC can be created directly]
BC (Bon de Commande)
  ↓ [BL physically received → manual transformation]
BR (Bon de Réception)
  ↓ [parallel] ──────────────────────────────────────────┐
  Stock incremented                               Weight Control (M6)
  ↓
BA (Bon d'Achat)
  ↓ [one invoice can group multiple BCs]
Facture
  ↓
Facture Comptabilisée → Archivée
```

### CRITICAL: Workflow is FLEXIBLE
- No step is mandatory
- Steps can be skipped or done in parallel
- BC can be created without DA
- Invoice can be created without BA
- System must NEVER block a transition due to a missing prior document

---

## Supplier Management

- Types: `LOCAL | INTERNATIONAL`
- Key relationship: `SupplierProduct` — one record per (Supplier × Product) couple
- `SupplierProduct.referenceWeightGrams` — learned cone weight, used by M6
- Detailed supplier fields (matricule fiscale, adresse, tél, tél2, fax, site web,
  famille: Transport/fils/accessoire/labels/loyer/button&rivet,
  compte crédit, compte débit) → **defined during dev phase, do not block on them**

---

## Documents Detail

### DA — Demande d'Achat
- Reference: `DA-XXXXX`
- Multi-article: yes
- Statuses: `BROUILLON → SOUMISE → TRANSFORMEE → ANNULEE`
- Can link to optional supplier
- Saveable as draft before submission

### BC — Bon de Commande
- Reference: `BC-XXXXX`
- Created from DA (optional) or directly
- Multi-article with unit price (optional)
- Statuses: `BROUILLON → ENVOYE → PARTIELLEMENT_RECU → RECU → ANNULE`
- One BC can have multiple BRs (partial deliveries)

### BR — Bon de Réception
- Reference: `BR-XXXXX`
- Created by manually transforming a BC when BL physically arrives
- Operator adjusts quantities to what was actually received
- Operator enters declared weights per article (from supplier BL)
- BL fields (supplier ref, date, articles, quantities) → **detailed fields defined in dev phase**
- Statuses: `EN_ATTENTE → VALIDE → CORRIGE`
- On validation:
  - Stock incremented immediately (ENTREE movement)
  - Weight control triggered in parallel (Module 6)
- Partial reception: BC → `PARTIELLEMENT_RECU`, stays open for remaining items
- If weight anomaly confirmed: `ReceptionItem.correctedQty` set, status → `CORRIGE`

### BA — Bon d'Achat (Purchase Voucher)
- Reference: `BA-XXXXX`
- Generated from validated BR (1:1)
- Financial confirmation of reception
- Readable by: MAGASINIER, RESPONSABLE_ACHAT, DIRECTEUR (read), COMPTABLE

### Facture — Invoice
- Reference: `FAC-XXXXX`
- **One invoice can reference MULTIPLE BCs** (monthly supplier billing)
- Linked via `InvoiceItem` pivot table
- On creation → automatically visible to COMPTABLE
- Statuses: `RECUE → EN_ATTENTE_COMPTABILISATION → COMPTABILISEE → ARCHIVEE`
- Accountancy action: ADMIN, MAGASINIER, RESPONSABLE_ACHAT, COMPTABLE
- Archived invoices: readable (no hard delete), status `ARCHIVEE`

---

## Purchase Dashboard

Must show:
- All documents in progress grouped by status
- KPIs: pending orders, unaccounted invoices, expected deliveries
- Filters: by supplier, period, purchase type (LOCAL/INT), status

---

## DB Tables Involved

```
Supplier
SupplierProduct         (Supplier × Product couple)
ConversionRate          (g→m, g→pieces rates — see 05-consumption.md)
PurchaseRequest         (DA)
PurchaseRequestItem
PurchaseOrder           (BC)
PurchaseOrderItem
Reception               (BR)
ReceptionItem
PurchaseVoucher         (BA)
Invoice                 (Facture)
InvoiceItem             (pivot Invoice ↔ PurchaseOrder)
```

---

## Use Cases

### UC-03: Create DA
- Actors: MAGASINIER (local), RESPONSABLE_ACHAT (both), DIRECTEUR (both), ADMIN
- New DA → type LOCAL/INT → add articles → optional supplier + date → submit
- Alt: save as BROUILLON

### UC-04: Transform BC → BR
- Actors: MAGASINIER, ADMIN
- Precondition: BC in ENVOYE, BL physically received
- Open BC → "Réceptionner" → enter BL ref + date → adjust quantities + declared weights → validate
- Parallel: weight control auto-triggered (M6)
- Partial reception: BC → PARTIELLEMENT_RECU

### UC-05: Comptabiliser Invoice
- Actors: COMPTABLE, MAGASINIER, RESPONSABLE_ACHAT, ADMIN
- Precondition: Invoice in EN_ATTENTE_COMPTABILISATION
- Open invoice → verify amounts + linked BCs → validate → COMPTABILISEE → archived
