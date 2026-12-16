const config = require('./config/env');
const { createApp } = require('./app');

const app = createApp();

app.listen(config.port, config.host, () => {
  console.log(`UPI Security Assessment Backend listening on http://localhost:${config.port}`);
});
