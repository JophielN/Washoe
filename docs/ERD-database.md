# ERD Database Washoe POS (PostgreSQL + Prisma)

Sumber: `apps/api/prisma/schema.prisma` dan `apps/api/prisma/migrations/`. Total **14 tabel** di schema `public`.
Login disimpan di `profiles` (kolom `password_hash`); tidak ada lagi tabel `auth.users` Supabase.

```mermaid
erDiagram
    PROFILES |o--o| CUSTOMERS : "user_id"

    PROFILES ||--o{ ORDERS : "cashier_id"
    PROFILES ||--o{ PAYMENTS : "received_by"
    PROFILES ||--o{ SHOE_ITEMS : "status_updated_by"
    PROFILES ||--o{ STOCK_MOVEMENTS : "created_by"
    PROFILES ||--o{ STOCK_OPNAMES : "created_by"
    PROFILES |o--o| STORE_SETTINGS : "updated_by"

    CUSTOMERS ||--o{ ORDERS : "customer_id"
    CUSTOMERS ||--o{ RESERVATIONS : "customer_id"
    SERVICES ||--o{ RESERVATIONS : "service_id"

    ORDERS ||--|{ ORDER_ITEMS : "order_id"
    ORDERS ||--o{ PAYMENTS : "order_id"
    ORDERS ||--o{ STOCK_MOVEMENTS : "order_id"
    SERVICES ||--o{ ORDER_ITEMS : "service_id"
    PRODUCTS ||--o{ ORDER_ITEMS : "product_id"
    ORDER_ITEMS ||--o{ SHOE_ITEMS : "order_item_id"

    PRODUCT_CATEGORIES ||--o{ PRODUCTS : "category_id"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "product_id"
    SUPPLIERS ||--o{ STOCK_MOVEMENTS : "supplier_id"
    STOCK_OPNAMES ||--|{ STOCK_OPNAME_LINES : "opname_id"
    PRODUCTS ||--o{ STOCK_OPNAME_LINES : "product_id"

    PROFILES {
        uuid id PK
        text email UK
        text password_hash
        text full_name
        user_role role "owner|admin|kasir|washer|customer"
        boolean is_active
    }
    CUSTOMERS {
        uuid id PK
        text phone UK
        text full_name
        text notes
        uuid user_id FK,UK
    }
    SERVICES {
        uuid id PK
        text name
        text description
        numeric price
        int estimated_minutes
        boolean is_active
    }
    PRODUCT_CATEGORIES {
        uuid id PK
        text name UK
        text description
    }
    SUPPLIERS {
        uuid id PK
        text name
        text contact_name
        text phone
        text email
        text address
        boolean is_active
    }
    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text sku UK
        text barcode UK
        text name
        text product_kind "sellable|..."
        numeric sell_price
        numeric cost_price
        int stock_qty
        int min_stock_qty
        boolean is_active
    }
    ORDERS {
        uuid id PK
        text order_number UK
        uuid customer_id FK
        uuid cashier_id FK
        numeric subtotal
        numeric discount_amount
        numeric total_amount
        numeric paid_amount
        payment_status payment_status "unpaid|partial|paid|cancelled"
        timestamptz cancelled_at
        text cancel_reason
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        order_item_type item_type "service|product"
        uuid service_id FK
        uuid product_id FK
        text description
        int quantity
        numeric unit_price
        numeric line_total
    }
    SHOE_ITEMS {
        uuid id PK
        uuid order_item_id FK
        text tag_number UK
        text brand
        text color
        text condition_notes
        text photo_url
        shoe_status status "queued|washing|finishing|ready|picked_up|cancelled"
        uuid status_updated_by FK
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        numeric amount
        payment_method method "cash|qris|transfer|debit"
        text reference_code
        uuid received_by FK
        timestamptz paid_at
    }
    STOCK_MOVEMENTS {
        uuid id PK
        uuid product_id FK
        stock_movement_type movement_type "in|out|adjustment|sale|opname"
        int quantity
        int balance_after
        numeric unit_cost
        uuid supplier_id FK
        uuid order_id FK
        uuid created_by FK
    }
    STOCK_OPNAMES {
        uuid id PK
        text note
        text status "draft|posted"
        uuid created_by FK
        timestamptz posted_at
    }
    STOCK_OPNAME_LINES {
        uuid id PK
        uuid opname_id FK
        uuid product_id FK
        int system_qty
        int physical_qty
        int difference
    }
    RESERVATIONS {
        uuid id PK
        text code UK
        text customer_name
        text phone
        text area
        text address
        uuid service_id FK
        text service_name
        numeric service_price
        date preferred_date
        text preferred_slot
        int shoe_count
        reservation_status status "pending|confirmed|picked_up|cancelled|completed"
        uuid customer_id FK
        text payment_status
        numeric payment_amount
        text midtrans_order_id
        text midtrans_transaction_id
        timestamptz paid_at
    }
    STORE_SETTINGS {
        int id PK "selalu 1"
        text store_name
        text address
        text phone
        text note_footer
        text open_time
        text close_time
        boolean tracking_enabled
        uuid updated_by FK
    }
```

## Fungsi database (dipanggil API lewat Prisma `$queryRaw`)

| Fungsi | Kegunaan |
|---|---|
| `create_pos_order` | Buat pesanan kasir sekaligus (order, item, tag sepatu, potong stok, pembayaran awal) |
| `add_order_payment` | Tambah pembayaran / pelunasan |
| `pickup_order` | Pengambilan sepatu, opsional lunasi sisa |
| `cancel_order` | Batalkan pesanan dan kembalikan stok |
| `receive_stock` / `adjust_stock` / `consume_stock` | Barang masuk, penyesuaian, pemakaian bahan |
| `post_stock_opname` | Posting hasil stock opname ke stok |
| `next_order_number` / `next_shoe_tag` | Penomoran otomatis pesanan dan tag sepatu |
| `link_customer_account` | Hubungkan akun login pelanggan ke data pelanggan (berdasarkan no. HP) |
