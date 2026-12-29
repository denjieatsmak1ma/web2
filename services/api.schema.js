const { BUYER_TYPES } = require('./calculator.schema');

const STATUSES = ['booked', 'used', 'cancelled'];

const ticketSchema = {
  customerId: { type: 'uuid', required: true },
  quantity: { type: 'integer', required: true, min: 1, max: 10 },
  buyerType: { type: 'enum', required: true, values: BUYER_TYPES },
};

const ticketFilterSchema = {
  status: { type: 'enum', values: STATUSES },
};

const detailsSchema = {
  include: { type: 'enum', values: ['external'] },
  q: { type: 'currency' },
};

const reportSchema = {
  from: { type: 'date' },
  to: { type: 'date' },
};

const exchangeSchema = {
  q: { type: 'currency', required: true },
};

module.exports = { ticketSchema, ticketFilterSchema, detailsSchema, reportSchema, exchangeSchema };
