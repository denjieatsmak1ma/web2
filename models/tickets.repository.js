const pool = require('../config/db');

const COLUMNS = `id, event_id AS "eventId", customer_id AS "customerId", quantity,
  buyer_type AS "buyerType", total_price::float8 AS "totalPrice", status,
  created_at AS "createdAt"`;

async function findByEvent(eventId, status) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM tickets
     WHERE event_id = $1 AND ($2::text IS NULL OR status = $2)
     ORDER BY created_at, id`,
    [eventId, status ?? null],
  );
  return rows;
}

async function purchase(eventId, data, priceFor) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const locked = await client.query(
      `SELECT date, base_price::float8 AS "basePrice", capacity, tickets_sold AS "ticketsSold"
       FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );
    const totalPrice = priceFor(locked.rows[0]);

    const inserted = await client.query(
      `INSERT INTO tickets (event_id, customer_id, quantity, buyer_type, total_price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [eventId, data.customerId, data.quantity, data.buyerType, totalPrice],
    );
    await client.query(
      'UPDATE events SET tickets_sold = tickets_sold + $1, updated_at = now() WHERE id = $2',
      [data.quantity, eventId],
    );

    await client.query('COMMIT');
    return inserted.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { findByEvent, purchase };
