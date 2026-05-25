const { Pool } = require('pg');
require('dotenv').config();

const testPool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function cleanTestData() {
  const client = await testPool.connect();
  try {
    await client.query('DELETE FROM transactions');
    await client.query('DELETE FROM inventory');
    await client.query('DELETE FROM daily_reports');
    await client.query('DELETE FROM players WHERE name LIKE $1', ['test_%']);
  } finally {
    client.release();
  }
}

async function createTestPlayer(name = 'test_player') {
  const result = await testPool.query(
    'INSERT INTO players (name, coins, current_day) VALUES ($1, $2, $3) RETURNING *',
    [name, 1000, 1]
  );
  const playerId = result.rows[0].id;

  await testPool.query(
    `INSERT INTO inventory (player_id, ingredient, quantity, cost_price)
     VALUES ($1, 'rice', 10, 5),
            ($1, 'egg', 10, 3),
            ($1, 'tomato', 10, 4),
            ($1, 'meat', 10, 15),
            ($1, 'vegetable', 10, 6)`,
    [playerId]
  );

  await testPool.query(
    'INSERT INTO daily_reports (player_id, day, revenue, cost, profit) VALUES ($1, 1, 0, 0, 0)',
    [playerId]
  );

  return result.rows[0];
}

async function getInventory(playerId) {
  const result = await testPool.query(
    'SELECT ingredient, quantity FROM inventory WHERE player_id = $1',
    [playerId]
  );
  const inventory = {};
  for (const row of result.rows) {
    inventory[row.ingredient] = row.quantity;
  }
  return inventory;
}

async function getDailyReport(playerId, day) {
  const result = await testPool.query(
    'SELECT * FROM daily_reports WHERE player_id = $1 AND day = $2',
    [playerId, day]
  );
  return result.rows[0];
}

async function getPlayer(playerId) {
  const result = await testPool.query(
    'SELECT * FROM players WHERE id = $1',
    [playerId]
  );
  return result.rows[0];
}

async function closePool() {
  await testPool.end();
}

module.exports = {
  pool: testPool,
  cleanTestData,
  createTestPlayer,
  getInventory,
  getDailyReport,
  getPlayer,
  closePool,
};
