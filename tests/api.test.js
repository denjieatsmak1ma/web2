const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const request = require('supertest');

const url = process.env.TEST_DATABASE_URL;

test('API with PostgreSQL', { skip: !url && 'set TEST_DATABASE_URL to run' }, async (t) => {
  let mode = 'ok';
  let calls = 0;
  const upstream = http.createServer((req, res) => {
    calls += 1;
    if (mode === 'slow') return;
    if (mode === 'down') { res.statusCode = 500; return res.end(); }
    if (mode === 'junk') return res.end('not json');
    res.end(JSON.stringify({ result: 'success', time_last_update_unix: 1800000000, rates: { USD: 0.002 } }));
  });
  await new Promise((done) => upstream.listen(0, done));
  const upstreamUrl = `http://localhost:${upstream.address().port}`;

  process.env.DATABASE_URL = url;
  process.env.EXCHANGE_API_URL = upstreamUrl;
  process.env.EXCHANGE_TIMEOUT_MS = '200';
  const app = require('../app');
  const pool = require('../config/db');
  for (const file of ['schema.sql', 'seed.sql']) {
    await pool.query(fs.readFileSync(path.join(__dirname, '..', 'db', file), 'utf8'));
  }
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'error', () => {});
  t.after(async () => {
    upstream.closeAllConnections();
    upstream.close();
    await pool.end();
  });

  const api = () => request(app);
  const seeded = '00000000-0000-4000-8000-000000000001';
  const customer = '10000000-0000-4000-8000-000000000003';
  const missing = '99999999-9999-4999-8999-999999999999';
  const body = {
    title: 'Test event', category: 'concert', venue: 'Test Hall', date: '2030-07-01',
    basePrice: 1000, capacity: 5, ticketsSold: 0,
  };
  let id;

  await t.test('list with filters, sort and meta', async () => {
    const res = await api().get('/api/events?q=barys&category=concert&sort=basePrice&order=desc').expect(200);
    assert.deepStrictEqual(res.body.meta, { page: 1, limit: 10, total: 1 });
    assert.strictEqual(res.body.data[0].title, 'Rock Night');
    await api().get('/api/events?limit=51').expect(400);
    await api().get('/api/events?sort=venue').expect(400);
  });

  await t.test('SQL injection text is only text', async () => {
    const res = await api().get(`/api/events?q=${encodeURIComponent("' OR 1=1 --")}`).expect(200);
    assert.strictEqual(res.body.meta.total, 0);
  });

  await t.test('details, 400 and 404', async () => {
    const res = await api().get(`/api/events/${seeded}`).expect(200);
    assert.strictEqual(res.body.tickets.length, 2);
    assert.strictEqual(res.body.date, '2027-02-12');
    await api().get('/api/events/bad-id').expect(400);
    await api().get(`/api/events/${missing}`).expect(404);
  });

  await t.test('create, update, duplicate', async () => {
    const res = await api().post('/api/events').send(body).expect(201);
    id = res.body.id;
    assert.strictEqual(res.headers.location, `/api/events/${id}`);
    await api().post('/api/events').send(body).expect(409);
    await api().post('/api/events').send({ ...body, basePrice: -1 }).expect(400);
    const updated = await api().put(`/api/events/${id}`).send({ ...body, title: 'Changed' }).expect(200);
    assert.strictEqual(updated.body.title, 'Changed');
  });

  await t.test('transaction: buy, duplicate, no seats, unknown customer', async () => {
    const order = { customerId: customer, quantity: 2, buyerType: 'regular' };
    await api().post(`/api/events/${id}/tickets`).send(order).expect(201);
    await api().post(`/api/events/${id}/tickets`).send(order).expect(409);
    await api().post(`/api/events/${id}/tickets`).send({ ...order, quantity: 10 }).expect(409);
    await api().post(`/api/events/${id}/tickets`).send({ ...order, customerId: missing }).expect(400);
    await api().post(`/api/events/${missing}/tickets`).send(order).expect(404);
    const res = await api().get(`/api/events/${id}`).expect(200);
    assert.strictEqual(res.body.ticketsSold, 2);
    await api().delete(`/api/events/${id}`).expect(409);
  });

  await t.test('rollback when the second statement fails', async () => {
    await pool.query('ALTER TABLE events ADD CONSTRAINT fail_update CHECK (tickets_sold < 0) NOT VALID');
    const order = { customerId: '10000000-0000-4000-8000-000000000004', quantity: 1, buyerType: 'regular' };
    await api().post(`/api/events/${id}/tickets`).send(order).expect(400);
    await pool.query('ALTER TABLE events DROP CONSTRAINT fail_update');
    const res = await api().get(`/api/events/${id}/tickets`).expect(200);
    assert.strictEqual(res.body.length, 1);
  });

  await t.test('delete an event without tickets', async () => {
    const res = await api().post('/api/events').send({ ...body, date: '2030-08-01' }).expect(201);
    await api().delete(`/api/events/${res.body.id}`).expect(204);
    await api().delete(`/api/events/${res.body.id}`).expect(404);
  });

  await t.test('report', async () => {
    const res = await api().get('/api/reports/revenue?from=2027-02-01&to=2027-02-28').expect(200);
    assert.strictEqual(res.body.find((r) => r.eventId === seeded).revenue, 21000);
    await api().get('/api/reports/revenue?from=2027-03-01&to=2027-02-01').expect(400);
  });

  await t.test('external API: errors, cache, enrichment', async () => {
    mode = 'down';
    await api().get('/api/external/exchange?q=USD').expect(502);
    mode = 'junk';
    await api().get('/api/external/exchange?q=USD').expect(502);
    mode = 'slow';
    await api().get('/api/external/exchange?q=USD').expect(504);
    await api().get('/api/external/exchange?q=12').expect(400);
    mode = 'ok';
    const first = await api().get('/api/external/exchange?q=usd').expect(200);
    const before = calls;
    const second = await api().get('/api/external/exchange?q=USD').expect(200);
    assert.deepStrictEqual([first.body.cached, second.body.cached, calls], [false, true, before]);
    await api().get('/api/external/exchange?q=ZZZ').expect(404);
    const res = await api().get(`/api/events/${seeded}?include=external`).expect(200);
    assert.strictEqual(res.body.external.price, 16);
  });

  await t.test('A2 pages still work', async () => {
    for (const page of ['/', '/about', '/events', '/events/new', `/events/${seeded}`, `/events/${seeded}/edit`, '/calculator']) {
      await api().get(page).expect(200);
    }
    const form = { ...body, date: '2030-09-01' };
    await api().post('/events').type('form').send(form).expect(303);
    await api().post('/events').type('form').send(form).expect(409);
    await api().post(`/events/${seeded}/delete`).expect(409);
  });
});
