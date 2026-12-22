const pino = require('pino');
const config= require('./config');

const isTest = process.env.NODE_ENV == 'test';
const isProd = process.env.NODE_ENV == 'production';

module.exports=pino({
    level: isTest? 'silent' : config.loglevel,
    redact: ['req.headers.authorization','req.headers.cookie'],
    ...(isTest || isProd ? {} : { transport: { target: 'pino-pretty', options: { colorize: true } } }),
});
