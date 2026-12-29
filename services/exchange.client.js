const cache = require('../models/cache.repository');
const HttpError = require('../errors/http-error');

const TTL = 10 * 60 * 1000;
const memory = new Map();

const baseUrl = () => process.env.EXCHANGE_API_URL || 'https://open.er-api.com/v6';
const timeout = () => Number(process.env.EXCHANGE_TIMEOUT_MS) || 5000;

async function download(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout()) });
    if (!response.ok) throw new HttpError(502, 'The exchange rate service failed');
    const body = await response.json();
    if (body.result !== 'success' || !body.rates) {
      throw new HttpError(502, 'The exchange rate service sent an unexpected answer');
    }
    return { rates: body.rates, updatedAt: new Date(body.time_last_update_unix * 1000 || Date.now()).toISOString() };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error('Exchange API error:', err.message);
    if (err.name === 'TimeoutError') throw new HttpError(504, 'The exchange rate service did not answer in time');
    throw new HttpError(502, 'The exchange rate service is not available');
  }
}

async function getRates() {
  const url = `${baseUrl()}/latest/KZT`;

  const saved = memory.get(url);
  if (saved && Date.now() - saved.time < TTL) return { ...saved.data, cached: true };

  const row = await cache.find(url, TTL);
  if (row) {
    memory.set(url, { data: row.payload, time: row.fetchedAt.getTime() });
    return { ...row.payload, cached: true };
  }

  const data = await download(url);
  memory.set(url, { data, time: Date.now() });
  await cache.save(url, data);
  return { ...data, cached: false };
}

async function getRate(currency) {
  const { rates, updatedAt, cached } = await getRates();
  const rate = rates[currency];
  if (!rate) throw new HttpError(404, `Currency ${currency} was not found`);
  return {
    baseCurrency: 'KZT',
    currency,
    rate,
    kztPerUnit: Math.round((1 / rate) * 100) / 100,
    updatedAt,
    cached,
    source: 'https://www.exchangerate-api.com',
  };
}

module.exports = { getRate };
