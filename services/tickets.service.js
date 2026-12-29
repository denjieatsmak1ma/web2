const repository = require('../models/tickets.repository');
const { calculate } = require('../lib/calculator');
const HttpError = require('../errors/http-error');

function list(eventId, { status } = {}) {
  return repository.findByEvent(eventId, status);
}

function buy(eventId, data) {
  return repository.purchase(eventId, data, (event) => {
    if (!event) throw new HttpError(404, 'Event not found');

    const today = new Date().toISOString().slice(0, 10);
    const daysBefore = Math.round((Date.parse(event.date) - Date.parse(today)) / 86400000);
    if (daysBefore < 0) throw new HttpError(409, 'This event has already taken place');
    if (event.ticketsSold + data.quantity > event.capacity) {
      throw new HttpError(409, 'Not enough free seats');
    }

    return calculate({
      basePrice: event.basePrice,
      quantity: data.quantity,
      buyerType: data.buyerType,
      daysBefore,
    }).total;
  });
}

module.exports = { list, buy };
