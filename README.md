# WT2 · Assignment 3 — Event Ticketing (Variant 5)

**Student full name:** Amina Tazhibayeva · **Student group:** SE-2522

The A2 Express application on PostgreSQL, with a JSON API, a transaction, a report and an external exchange rate API.

## Setup

1. Install Node.js 20+ and PostgreSQL 13+.
2. Create an empty database `event_ticketing` (pgAdmin, or `createdb event_ticketing`).
3. `npm install`
4. Copy `.env.example` to `.env` and write your PostgreSQL password in `DATABASE_URL`.
5. `npm run db:setup` (deletes and creates the tables again, then adds seed data)
6. `npm start` and open http://localhost:3000

Tests: `npm test`. The database tests run only when `TEST_DATABASE_URL` points to a separate empty database, because they reset it.

## ER diagram

```mermaid
erDiagram
    EVENTS ||--o{ TICKETS : "1:N"
    CUSTOMERS ||--o{ TICKETS : "1:N"
    EVENTS {
        uuid id PK
        varchar title
        varchar category
        varchar venue "UNIQUE with date"
        date date
        numeric base_price
        integer capacity
        integer tickets_sold
        varchar description
        timestamptz created_at
        timestamptz updated_at
    }
    CUSTOMERS {
        uuid id PK
        varchar full_name
        varchar email UK
        timestamptz created_at
    }
    TICKETS {
        uuid id PK
        uuid event_id FK "UNIQUE with customer_id"
        uuid customer_id FK
        integer quantity
        varchar buyer_type
        numeric total_price
        varchar status
        timestamptz created_at
    }
```

`events` and `customers` are M:N through `tickets`. The extra table `api_cache` has no relations.

## ON DELETE

Both foreign keys use `RESTRICT`. A ticket is a record of a sale, so deleting an event or a customer must not remove it silently. The API answers 409.

## Database library

`pg` with parameterized queries, not an ORM: the SQL is visible and easy to explain, including `FOR UPDATE` and the report. Sort columns come from a whitelist.

## Endpoints

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| GET | `/api/events?q=&category=&sort=&order=&page=&limit=` | 200 `{ data, meta }` | 400 |
| GET | `/api/events/:id?include=external&q=USD` | 200 with tickets | 400, 404, 502, 504 |
| POST | `/api/events` | 201 + Location | 400, 409 |
| PUT | `/api/events/:id` | 200 | 400, 404, 409 |
| DELETE | `/api/events/:id` | 204 | 400, 404, 409 |
| GET | `/api/events/:id/tickets?status=` | 200 array | 400, 404 |
| POST | `/api/events/:id/tickets` `{ customerId, quantity, buyerType }` | 201 | 400, 404, 409 |
| GET | `/api/reports/revenue?from=&to=` | 200 | 400 |
| GET | `/api/external/exchange?q=USD` | 200 | 400, 404, 502, 504 |
| GET | `/api/calculate` | 200 | 400 |

The A2 pages (`/events`, `/calculator`, `/about`) work on the database.

## Database errors

23505 → 409, 23503 → 409 on delete and 400 otherwise, 23514 → 400, 22P02 → 400. The raw message is only logged.

## Transaction (`models/tickets.repository.js`)

`BEGIN` → lock the event with `SELECT ... FOR UPDATE` → check seats → `INSERT` the ticket → `UPDATE events.tickets_sold` → `COMMIT`. Any error runs `ROLLBACK`, so the ticket and the counter are saved together or not at all. The price comes from the A1 calculator.

## Report: revenue per event

```sql
SELECT e.id, e.title, e.date,
       count(t.id) AS orders,
       COALESCE(sum(t.quantity), 0) AS tickets_booked,
       COALESCE(sum(t.total_price), 0) AS revenue
FROM events e
LEFT JOIN tickets t ON t.event_id = e.id AND t.status <> 'cancelled'
WHERE ($1::date IS NULL OR e.date >= $1::date)
  AND ($2::date IS NULL OR e.date <= $2::date)
GROUP BY e.id
ORDER BY revenue DESC, e.date;
```

`LEFT JOIN` keeps events without sales.

## External API

[ExchangeRate-API](https://www.exchangerate-api.com) open access (`GET /latest/KZT`, no key, attribution required). Returned fields: `baseCurrency`, `currency`, `rate`, `kztPerUnit` (computed), `updatedAt`, `cached`, `source`. With `?include=external` the event gets its price in another currency.

Responses are cached for 10 minutes in memory and in the `api_cache` table. A 5 s timeout gives 504; a failed or invalid answer gives 502.

To show 502: set `EXCHANGE_API_URL=http://localhost:1` in `.env`, restart, and run the last Postman folder. To show 504: set `EXCHANGE_TIMEOUT_MS=1`, run `DELETE FROM api_cache;` and restart.

## Postman

Import both files from `postman/`, choose the environment and run the folders `Endpoints` and `Negative` in order.

## Structure

```
routes -> validate -> controllers -> services -> models (repositories) -> PostgreSQL
                                             -> exchange.client -> external API
```
