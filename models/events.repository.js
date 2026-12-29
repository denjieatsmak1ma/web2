const pool = require('../config/db');

const COLUMNS = `e.id, e.title, e.category, e.venue, e.date,
  e.base_price::float8 AS "basePrice", e.capacity, e.tickets_sold AS "ticketsSold",
  e.description, e.created_at AS "createdAt", e.updated_at AS "updatedAt"`;

const SORT_COLUMNS = { date: 'e.date', title: 'e.title', basePrice: 'e.base_price' };

function toEvent(row) {
  return {
    ...row,
    description: row.description ?? '',
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function where({ q, category }) {
  const conditions = [];
  const values = [];
  if (q) {
    values.push(`%${q.replace(/[\\%_]/g, '\\$&')}%`);
    const n = `$${values.length}`;
    conditions.push(`(e.title ILIKE ${n} OR e.venue ILIKE ${n} OR e.description ILIKE ${n})`);
  }
  if (category) {
    values.push(category);
    conditions.push(`e.category = $${values.length}`);
  }
  const sql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { sql, values };
}

async function findPage({ q, category, sort = 'date', order = 'asc', limit, offset }) {
  const filter = where({ q, category });
  const column = SORT_COLUMNS[sort] ?? SORT_COLUMNS.date;
  const direction = order === 'desc' ? 'DESC' : 'ASC';
  const n = filter.values.length;

  const [rows, count] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNS} FROM events e ${filter.sql}
       ORDER BY ${column} ${direction}, e.id
       LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...filter.values, limit, offset],
    ),
    pool.query(`SELECT count(*)::int AS total FROM events e ${filter.sql}`, filter.values),
  ]);
  return { items: rows.rows.map(toEvent), total: count.rows[0].total };
}

async function findById(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM events e WHERE e.id = $1`, [id]);
  return rows[0] && toEvent(rows[0]);
}

async function findWithTickets(id) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS},
            t.id AS "ticketId", t.quantity, t.buyer_type AS "buyerType",
            t.total_price::float8 AS "totalPrice", t.status,
            c.id AS "customerId", c.full_name AS "customerName"
     FROM events e
     LEFT JOIN tickets t ON t.event_id = e.id
     LEFT JOIN customers c ON c.id = t.customer_id
     WHERE e.id = $1
     ORDER BY t.created_at, t.id`,
    [id],
  );
  if (rows.length === 0) return undefined;

  const tickets = rows
    .filter((row) => row.ticketId)
    .map((row) => ({
      id: row.ticketId,
      quantity: row.quantity,
      buyerType: row.buyerType,
      totalPrice: row.totalPrice,
      status: row.status,
      customer: { id: row.customerId, fullName: row.customerName },
    }));

  const {
    ticketId, quantity, buyerType, totalPrice, status, customerId, customerName, ...event
  } = rows[0];
  return { ...toEvent(event), tickets };
}

async function venueTaken(venue, date, ownId = null) {
  const { rows } = await pool.query(
    `SELECT 1 FROM events
     WHERE lower(venue) = lower($1) AND date = $2 AND ($3::uuid IS NULL OR id <> $3::uuid)`,
    [venue, date, ownId],
  );
  return rows.length > 0;
}

function values(data) {
  return [data.title, data.category, data.venue, data.date, data.basePrice,
    data.capacity, data.ticketsSold, data.description ?? null];
}

async function create(data) {
  const { rows } = await pool.query(
    `INSERT INTO events AS e
       (title, category, venue, date, base_price, capacity, tickets_sold, description)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNS}`,
    values(data),
  );
  return toEvent(rows[0]);
}

async function update(id, data) {
  const { rows } = await pool.query(
    `UPDATE events AS e
     SET title = $1, category = $2, venue = $3, date = $4, base_price = $5,
         capacity = $6, tickets_sold = $7, description = $8, updated_at = now()
     WHERE e.id = $9
     RETURNING ${COLUMNS}`,
    [...values(data), id],
  );
  return rows[0] && toEvent(rows[0]);
}

async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM events WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { findPage, findById, findWithTickets, venueTaken, create, update, remove };
