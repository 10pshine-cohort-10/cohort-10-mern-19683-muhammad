const http = require('http');
const app = require('./app');
const config = require('./config');
const logger = require('./logger');
const realtime = require('./realtime');

const server = http.createServer(app);
realtime.init(server);

server.listen(config.port, () => logger.info(`API listening on port ${config.port}`));

process.on('unhandledRejection', (reason) => logger.error({ err: reason }, 'unhandled promise rejection'));
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaught exception');
  process.exit(1);
});
