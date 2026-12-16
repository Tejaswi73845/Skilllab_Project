# ER Diagram — Restaurant Reservation System

```
┌──────────────────────┐        1        ∞        ┌──────────────────────┐
│   menu_categories    │ ──────────────────────── │      menu_items      │
│ category_id    (PK)  │   category_id (FK, NOT   │ menu_item_id   (PK)  │
│ category_name  UQ NN │   NULL, ON DELETE        │ item_code      UQ NN │
│ description          │   RESTRICT)              │ item_name      NN    │
│ active         NN    │                          │ category_id    FK NN │
└──────────────────────┘                          │ price          NN >0 │
                                                  │ dietary_label        │
┌──────────────────────┐                          │ availability_status  │
│     customers        │                          └──────────────────────┘
│ customer_id    (PK)  │        1        ∞
│ customer_name  NN    │ ────────────────────────┐
│ phone          NN    │                         ▼
│ email                │                  ┌──────────────────────┐
│ notes                │                  │     reservations     │
└──────────────────────┘                  │ reservation_id (PK)  │
                                          │ reservation_code UQ  │
┌──────────────────────┐        1        ∞       │ customer_id    FK NN │
│    dining_tables     │ ────────────────────────│ table_id       FK NN │
│ table_id       (PK)  │   (same table reusable  │ reservation_date NN  │
│ table_number   UQ NN │    at different times)  │ start_time/end NN    │
│ seating_capacity NN  │                         │ guest_count    NN >0 │
│ section_name         │                         │ status         NN    │
│ table_status   NN    │                         │ special_request      │
└──────────────────────┘                         └──────────────────────┘
```

Relationships (all mandatory on the "many" side; no optional relationships):

| Relationship | Cardinality | FK | Delete behaviour |
|---|---|---|---|
| MenuCategory → MenuItem | 1 to many | `menu_items.category_id` | RESTRICT — category with items cannot be deleted |
| Customer → Reservation | 1 to many | `reservations.customer_id` | RESTRICT — service also blocks delete with upcoming reservations |
| DiningTable → Reservation | 1 to many | `reservations.table_id` | RESTRICT — service blocks delete with upcoming reservations; use OUT_OF_SERVICE |

Business rules enforced in the service layer (not expressible as plain FKs):
overlap check for BOOKED/SEATED reservations on the same table/date, and
`guestCount <= table.seatingCapacity`.
