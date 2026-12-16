'use strict';

const config = require('../app/config');
const { openDatabase, initializeSchema, seedSampleData, ensureAdmin } = require('../app/database/db');

const db = openDatabase(config.dbFile);
try {
  initializeSchema(db);
  const seed = seedSampleData(db);
  console.log(`Database ready at ${config.dbFile}`);
  console.log(seed.skipped ? 'Sample data already exists; no rows were added.' : `Inserted ${seed.inserted} sample reports.`);
  if (config.adminUsername && config.adminPassword && config.adminPassword !== 'ChangeThisPasswordBeforeRunning123!') {
    const admin = ensureAdmin(db, config.adminUsername, config.adminPassword);
    console.log(admin.created ? 'Administrator account created.' : 'Administrator account already exists.');
  } else {
    console.log('Administrator account will be created on first server start after valid credentials are configured in .env.');
  }
} finally {
  db.close();
}
