require('dotenv').config(); // ✅ ADD THIS LINE FIRST

const { createApp } = require('./app');
const { env } = require('./config/env');
const { connectDB } = require('./config/db');
const { startCronJobs } = require('./middleware/cronJobs');

async function main() {
  await connectDB();

  startCronJobs({ logger: console });

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`API listening on port ${env.PORT}`);
  });
}

main().catch((e) => {
  console.error('Failed to start server:', e);
  process.exit(1);
});