import { getServerConfig } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  const config = getServerConfig();
  const db = await connectDatabase(config.mongodbUri);

  if (db.connected) {
    console.log('[xypher-api] Connected to MongoDB.');
  } else {
    console.warn(`[xypher-api] MongoDB not connected: ${db.error}`);
  }

  const app = createApp({
    corsOrigin: config.corsOrigin,
    config,
  });

  app.listen(config.port, () => {
    console.log(`[xypher-api] Listening on http://localhost:${config.port}`);
  });
}

start();
