const config = require('./config/env');
const { createApp } = require('./app');

const app = createApp();

const onListening = () => {
  console.log(`UPI Security Assessment Backend listening on http://localhost:${config.port}`);
};

if (config.host) {
  app.listen(config.port, config.host, onListening);
} else {
  app.listen(config.port, onListening);
}
