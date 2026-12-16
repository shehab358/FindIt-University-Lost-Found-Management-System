'use strict';

const config = require('./config');
const { openDatabase, initializeSchema, seedSampleData, ensureAdmin } = require('./database/db');
const { createApp } = require('./app');

function validateConfiguration() {
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error('PORT must be a valid TCP port between 1 and 65535.');
  }
  if (config.sessionSecret.length < 32) {
    throw new Error('Set SESSION_SECRET in .env to a random value of at least 32 characters.');
  }
  if (!config.adminUsername || !config.adminPassword || config.adminPassword === 'ChangeThisPasswordBeforeRunning123!') {
    throw new Error('Set ADMIN_USERNAME and replace the example ADMIN_PASSWORD in .env before starting FindIt.');
  }
  if (config.adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
}

function start() {
  validateConfiguration();
  const db = openDatabase(config.dbFile);
  initializeSchema(db);
  const seedResult = seedSampleData(db);
  const adminResult = ensureAdmin(db, config.adminUsername, config.adminPassword);
  const app = createApp({ db, sessionSecret: config.sessionSecret, projectRoot: config.projectRoot, nodeEnv: config.nodeEnv });
  const server = app.listen(config.port, () => {
    console.log(`FindIt is running at http://localhost:${config.port}`);
    console.log(`SQLite database: ${config.dbFile}`);
    console.log(`Sample reports inserted: ${seedResult.inserted}`);
    console.log(`Administrator account created: ${adminResult.created}`);
    console.log('Press Ctrl+C to stop the server.');
  });

  const shutdown = (signal) => {
    console.log(`\n${signal} received. Closing FindIt...`);
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  return { app, server, db };
}

if (require.main === module) {
  try {
    start();
  } catch (error) {
    console.error(`FindIt startup failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { start, validateConfiguration };
