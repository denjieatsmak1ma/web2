const express = require('express');
const api = require('../controllers/api.controller');
const calculator = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { eventSchema, pageSchema } = require('../services/events.schema');
const schemas = require('../services/api.schema');
const { calculatorSchema } = require('../services/calculator.schema');

const router = express.Router();

router.use(express.json({ limit: '10kb' }));

router.get('/events', validate(pageSchema, 'query'), api.list);
router.post('/events', validate(eventSchema), api.create);
router.get('/events/:id', validate(schemas.detailsSchema, 'query'), api.show);
router.put('/events/:id', loadItem, validate(eventSchema), api.update);
router.delete('/events/:id', loadItem, api.remove);
router.get('/events/:id/tickets', loadItem, validate(schemas.ticketFilterSchema, 'query'), api.listTickets);
router.post('/events/:id/tickets', validate(schemas.ticketSchema), api.createTicket);
router.get('/reports/revenue', validate(schemas.reportSchema, 'query'), api.revenueReport);
router.get('/external/exchange', validate(schemas.exchangeSchema, 'query'), api.exchangeRate);
router.get('/calculate', validate(calculatorSchema, 'query'), calculator.api);

module.exports = router;
