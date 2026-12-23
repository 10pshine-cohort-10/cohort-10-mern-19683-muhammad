const logger = require('../logger');
const { AppError, NotFoundError } = require('../errors');

const notFound = (req, res, next) =>
    next(new NotFoundError(`${req.method} ${req.originalUrl} does not exist.`));

// Messages from errors that are not ours (for example the JSON parser) can quote the request body,
// so they are never logged or sent back. Only AppError messages are written by us.
const PARSER_MESSAGES = {
    'entity.parse.failed': 'The request body is not valid JSON.',
    'entity.too.large': 'The request body is too large.',
};

const errorHandler = (err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    const log = req.log || logger;
    const ours = err instanceof AppError;

    if (status >= 500) log.error({ err }, 'unhandled exception');
    else log.warn({ err: { type: err.type || err.name, status, ...(ours && { message: err.message }) } }, 'request rejected');

    const clientMessage = ours ? err.message : PARSER_MESSAGES[err.type] || 'The request could not be processed.';
    res.status(status).json({
        error: {
            status,
            message: status >= 500 ? 'Something went wrong on our side. Try again in a moment.' : clientMessage,
        },
    });
};

module.exports = { notFound, errorHandler };
