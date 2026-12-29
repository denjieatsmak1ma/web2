const repository = require('../models/events.repository');
const exchange = require('./exchange.client');
const HttpError = require('../errors/http-error');

async function search(query, defaultLimit = 6) {
  const page = query.page ?? 1;
  const limit = query.limit ?? defaultLimit;
  const { items, total } = await repository.findPage({ ...query, limit, offset: (page - 1) * limit });
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

function getById(id) {
  return repository.findById(id);
}

async function getDetails(id, { include, q = 'USD' } = {}) {
  const event = await repository.findWithTickets(id);
  if (!event) throw new HttpError(404, 'Event not found');
  if (include !== 'external') return event;

  const rate = await exchange.getRate(q);
  const price = Math.round(event.basePrice * rate.rate * 100) / 100;
  return { ...event, external: { currency: q, price, rate: rate.rate, updatedAt: rate.updatedAt, source: rate.source } };
}

async function checkRules(data, ownId) {
  if (data.ticketsSold > data.capacity) {
    const message = 'Tickets sold cannot be greater than capacity';
    throw new HttpError(400, message, { ticketsSold: message });
  }
  if (await repository.venueTaken(data.venue, data.date, ownId)) {
    const message = 'This venue already has an event on this date';
    throw new HttpError(409, message, { venue: message });
  }
}

async function create(data) {
  await checkRules(data);
  return repository.create(data);
}

async function update(id, data) {
  await checkRules(data, id);
  const event = await repository.update(id, data);
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}

async function remove(id) {
  if (!(await repository.remove(id))) throw new HttpError(404, 'Event not found');
}

module.exports = { search, getById, getDetails, create, update, remove };
