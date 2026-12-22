const logger = require('../logger');
const {NotFoundError}= require('../errors');

const notFound = (req, res, next) =>
    next(new NotFoundError(`${req.method} ${req.originalUrl} does not exist.`));

const errorHandler =(err , req ,res , next )=>{
    const status = err.status || err.statusCode || 500;
    const log = req.log || logger;
    if(status >= 500) log.error({err}, 'unhandled exception');
    else log.warn({err: {message: err.message, status}}, 'request rejected');

    res.status(status).json({
        error:{
            status,
            message: status >=500 ? 'Something went wrong on our side. Try again in a moment.' :err.message,
        },
    });
};

module.exports ={notFound ,errorHandler}