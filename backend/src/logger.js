const pino = require('pino');
const config= require('./config');

const isTest = process.env.NODE_ENV == 'test';
const isProd = process.env.NODE_ENV == 'production';

// pino-pretty is a development tool. If it is not installed (for example after npm install --omit=dev),
// fall back to plain JSON logs instead of crashing at startup.
const hasPrettyLogs = () => {
    try {
        require.resolve('pino-pretty');
        return true;
    } catch (err) {
        return false;
    }
};
const usePretty = !isTest && !isProd && hasPrettyLogs();

module.exports=pino({
    level: isTest? 'silent' : config.loglevel,
    redact: ['req.headers.authorization','req.headers.cookie'],
    ...(usePretty ? { transport: { target: 'pino-pretty', options: { colorize: true } } } : {}),
});
