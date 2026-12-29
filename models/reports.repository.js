const pool = require('../config/db');

async function revenuePerEvent(from, to) {
  const { rows } = await pool.query(
    `SELECT e.id AS "eventId", e.title, e.date,
            count(t.id)::int AS orders,
            COALESCE(sum(t.quantity), 0)::int AS "ticketsBooked",
            COALESCE(sum(t.total_price), 0)::float8 AS revenue
     FROM events e
     LEFT JOIN tickets t ON t.event_id = e.id AND t.status <> 'cancelled'
     WHERE ($1::date IS NULL OR e.date >= $1::date)
       AND ($2::date IS NULL OR e.date <= $2::date)
     GROUP BY e.id
     ORDER BY revenue DESC, e.date`,
    [from ?? null, to ?? null],
  );
  return rows;
}

module.exports = { revenuePerEvent };
