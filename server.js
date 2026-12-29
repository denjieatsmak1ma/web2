require('dotenv').config({ quiet: true });
const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Server is running on http://localhost:${PORT}`);
});

function shutdown() {
  server.close();
  server.closeAllConnections();
  pool.end().finally(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
