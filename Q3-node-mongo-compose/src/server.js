const { MongoClient } = require('mongodb');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'petsdb';

async function main() {
  const client = new MongoClient(MONGO_URL);
  await client.connect();
  console.log(`Connected to MongoDB at ${MONGO_URL}`);
  const server = createApp(client.db(DB_NAME)).listen(PORT, () => console.log(`Pet Adoption Board listening on port ${PORT}`));
  process.on('SIGTERM', () => server.close(() => client.close().then(() => process.exit(0))));
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
