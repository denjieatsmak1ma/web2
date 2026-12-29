const events = require('../services/events.service');
const tickets = require('../services/tickets.service');
const reports = require('../models/reports.repository');
const exchange = require('../services/exchange.client');
const HttpError = require('../errors/http-error');

async function list(req, res) {
  const { items, page, limit, total } = await events.search(req.valid, 10);
  res.json({ data: items, meta: { page, limit, total } });
}

async function show(req, res) {
  res.json(await events.getDetails(req.params.id, req.valid));
}

async function create(req, res) {
  const event = await events.create(req.valid);
  res.status(201).location(`/api/events/${event.id}`).json(event);
}

async function update(req, res) {
  res.json(await events.update(req.item.id, req.valid));
}

async function remove(req, res) {
  await events.remove(req.item.id);
  res.status(204).end();
}

async function listTickets(req, res) {
  res.json(await tickets.list(req.item.id, req.valid));
}

async function createTicket(req, res) {
  res.status(201).json(await tickets.buy(req.params.id, req.valid));
}

async function revenueReport(req, res) {
  const { from, to } = req.valid;
  if (from && to && from > to) {
    throw new HttpError(400, 'Validation failed', { from: 'from cannot be later than to' });
  }
  res.json(await reports.revenuePerEvent(from, to));
}

async function exchangeRate(req, res) {
  res.json(await exchange.getRate(req.valid.q));
}

module.exports = {
  list, show, create, update, remove, listTickets, createTicket, revenueReport, exchangeRate,
};
