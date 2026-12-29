const HttpError = require('../errors/http-error');

const NAMES = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
  413: 'PayloadTooLarge',
  500: 'ServerError',
  502: 'BadGateway',
  504: 'GatewayTimeout',
};

function databaseError(err, req) {
  const deleting = req.method === 'DELETE' || req.path.endsWith('/delete');
  switch (err.code) {
    case '23505':
      return new HttpError(409, 'This record already exists');
    case '23503':
      return deleting
        ? new HttpError(409, 'Cannot delete: other records use this one')
        : new HttpError(400, 'A referenced record does not exist');
    case '23514':
      return new HttpError(400, 'The data breaks a database rule');
    case '22P02':
      return new HttpError(400, 'Invalid value format');
    default:
      return null;
  }
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const fromDatabase = databaseError(err, req);
  if (fromDatabase) console.error(`Database error ${err.code}: ${err.message}`);
  const error = fromDatabase ?? err;

  const status = NAMES[error.status] || (error.status >= 400 && error.status < 500) ? error.status : 500;
  if (status === 500) console.error(err.stack);
  const message = status === 500 ? 'Something went wrong on the server' : error.message;
  const details = status === 500 ? {} : error.details || {};

  res.status(status);

  if (req.originalUrl.startsWith('/api/')) {
    return res.json({ error: NAMES[status] || 'RequestError', message, details });
  }

  const form = res.locals.form;
  if (form && (status === 400 || status === 409)) {
    return res.render(form.view, { ...form.data, values: req[form.source] ?? {}, errors: details });
  }

  res.render('error', { status, message, details });
}

module.exports = errorHandler;
