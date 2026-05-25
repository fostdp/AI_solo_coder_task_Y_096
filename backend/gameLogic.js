const { pool } = require('./db');
const { INGREDIENTS, RECIPES, CUSTOMER_NAMES, CUSTOMER_EMOJIS } = require('./gameData');

class GameState {
  constructor() {
    this.players = new Map();
    this.cookingQueue = new Map();
  }

  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  setPlayer(playerId, data) {
    this.players.set(playerId, data);
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    this.cookingQueue.delete(playerId);
  }
}

const gameState = new GameState();

async function createPlayer(name) {
  const result = await pool.query(
    'INSERT INTO players (name, coins) VALUES ($1, $2) RETURNING *',
    [name, 500]
  );
  const playerId = result.rows[0].id;

  const initialIngredients = Object.entries(INGREDIENTS).map(([key, value]) => ({
    ingredient: key,
    quantity: 10,
    cost_price: value.cost,
  }));

  for (const item of initialIngredients) {
    await pool.query(
      'INSERT INTO inventory (player_id, ingredient, quantity, cost_price) VALUES ($1, $2, $3, $4)',
      [playerId, item.ingredient, item.quantity, item.cost_price]
    );
  }

  await pool.query(
    'INSERT INTO daily_reports (player_id, day, revenue, cost, profit) VALUES ($1, $2, 0, 0, 0)',
    [playerId, 1]
  );

  return result.rows[0];
}

async function getPlayerData(playerId) {
  const playerResult = await pool.query('SELECT * FROM players WHERE id = $1', [playerId]);
  if (playerResult.rows.length === 0) return null;

  const inventoryResult = await pool.query(
    'SELECT ingredient, quantity FROM inventory WHERE player_id = $1',
    [playerId]
  );

  const inventory = {};
  for (const row of inventoryResult.rows) {
    inventory[row.ingredient] = row.quantity;
  }

  return {
    ...playerResult.rows[0],
    inventory,
  };
}

async function purchaseIngredients(playerId, ingredient, quantity) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cost = INGREDIENTS[ingredient].cost * quantity;

    const updateResult = await client.query(
      `UPDATE players 
       SET coins = coins - $1 
       WHERE id = $2 AND coins >= $1
       RETURNING *`,
      [cost, playerId]
    );

    if (updateResult.rows.length === 0) {
      const playerResult = await client.query(
        'SELECT coins FROM players WHERE id = $1',
        [playerId]
      );
      if (playerResult.rows.length === 0) {
        throw new Error('Player not found');
      } else {
        throw new Error(`Not enough coins: need ${cost}, have ${playerResult.rows[0].coins}`);
      }
    }

    const player = updateResult.rows[0];

    await client.query(
      `INSERT INTO inventory (player_id, ingredient, quantity, cost_price)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (player_id, ingredient)
       DO UPDATE SET quantity = inventory.quantity + EXCLUDED.quantity`,
      [playerId, ingredient, quantity, INGREDIENTS[ingredient].cost]
    );

    const inventoryResult = await client.query(
      'SELECT ingredient, quantity FROM inventory WHERE player_id = $1',
      [playerId]
    );

    const inventory = {};
    for (const row of inventoryResult.rows) {
      inventory[row.ingredient] = row.quantity;
    }

    await client.query('COMMIT');

    return {
      player: { ...player, inventory },
      cost,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function checkAndDeductIngredients(playerId, recipeKey) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) throw new Error('Recipe not found');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const ingredient of recipe.ingredients) {
      const result = await client.query(
        `UPDATE inventory 
         SET quantity = quantity - 1 
         WHERE player_id = $1 AND ingredient = $2 AND quantity >= 1
         RETURNING quantity`,
        [playerId, ingredient]
      );

      if (result.rows.length === 0) {
        const checkResult = await client.query(
          'SELECT quantity FROM inventory WHERE player_id = $1 AND ingredient = $2',
          [playerId, ingredient]
        );
        if (checkResult.rows.length === 0) {
          throw new Error(`Ingredient ${ingredient} not found in inventory`);
        } else {
          throw new Error(`Not enough ${ingredient}: have ${checkResult.rows[0].quantity}, need 1`);
        }
      }
    }

    const inventoryResult = await client.query(
      'SELECT ingredient, quantity FROM inventory WHERE player_id = $1',
      [playerId]
    );

    const inventory = {};
    for (const row of inventoryResult.rows) {
      inventory[row.ingredient] = row.quantity;
    }

    await client.query('COMMIT');

    return { success: true, inventory };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function serveDish(playerId, recipeKey, customerId) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) throw new Error('Recipe not found');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const playerResult = await client.query(
      'SELECT * FROM players WHERE id = $1',
      [playerId]
    );
    if (playerResult.rows.length === 0) {
      throw new Error('Player not found');
    }

    const player = playerResult.rows[0];

    await client.query(
      'UPDATE players SET coins = coins + $1 WHERE id = $2',
      [recipe.price, playerId]
    );

    const ingredientCost = recipe.ingredients.reduce(
      (sum, ing) => sum + INGREDIENTS[ing].cost,
      0
    );

    await client.query(
      `INSERT INTO transactions (player_id, type, amount, description, day)
       VALUES ($1, 'income', $2, $3, $4)`,
      [playerId, recipe.price, `Served ${recipe.name}`, player.current_day]
    );

    await client.query(
      `INSERT INTO transactions (player_id, type, amount, description, day)
       VALUES ($1, 'cost', $2, $3, $4)`,
      [playerId, ingredientCost, `Ingredients for ${recipe.name}`, player.current_day]
    );

    await client.query(
      `UPDATE daily_reports
       SET revenue = revenue + $1, cost = cost + $2, profit = profit + $3, customers_served = customers_served + 1
       WHERE player_id = $4 AND day = $5`,
      [recipe.price, ingredientCost, recipe.price - ingredientCost, playerId, player.current_day]
    );

    const updatedPlayer = await client.query('SELECT * FROM players WHERE id = $1', [playerId]);
    const inventoryResult = await client.query(
      'SELECT ingredient, quantity FROM inventory WHERE player_id = $1',
      [playerId]
    );

    const inventory = {};
    for (const row of inventoryResult.rows) {
      inventory[row.ingredient] = row.quantity;
    }

    await client.query('COMMIT');

    return {
      player: { ...updatedPlayer.rows[0], inventory },
      revenue: recipe.price,
      profit: recipe.price - ingredientCost,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function customerLeft(playerId, day) {
  await pool.query(
    'UPDATE daily_reports SET customers_lost = customers_lost + 1 WHERE player_id = $1 AND day = $2',
    [playerId, day]
  );
}

async function endDay(playerId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const playerResult = await client.query(
      'SELECT * FROM players WHERE id = $1 FOR UPDATE',
      [playerId]
    );
    if (playerResult.rows.length === 0) {
      throw new Error('Player not found');
    }

    const player = playerResult.rows[0];

    const reportResult = await client.query(
      'SELECT * FROM daily_reports WHERE player_id = $1 AND day = $2',
      [playerId, player.current_day]
    );

    const report = reportResult.rows[0];

    await client.query(
      'UPDATE players SET current_day = current_day + 1 WHERE id = $1',
      [playerId]
    );

    await client.query(
      'INSERT INTO daily_reports (player_id, day, revenue, cost, profit) VALUES ($1, $2, 0, 0, 0)',
      [playerId, player.current_day + 1]
    );

    await client.query('COMMIT');

    return report;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function generateCustomer(existingIds = []) {
  const recipeKeys = Object.keys(RECIPES);
  const randomRecipe = recipeKeys[Math.floor(Math.random() * recipeKeys.length)];
  const randomName = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
  const randomEmoji = CUSTOMER_EMOJIS[Math.floor(Math.random() * CUSTOMER_EMOJIS.length)];

  let id;
  do {
    id = 'cust_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  } while (existingIds.includes(id));

  return {
    id,
    name: randomName,
    emoji: randomEmoji,
    order: randomRecipe,
    patience: parseInt(process.env.PATIENCE_TIME) || 30000,
    maxPatience: parseInt(process.env.PATIENCE_TIME) || 30000,
    arrivedAt: Date.now(),
  };
}

function matchRecipe(ingredients) {
  const sortedIngredients = [...ingredients].sort();

  for (const [key, recipe] of Object.entries(RECIPES)) {
    const sortedRecipe = [...recipe.ingredients].sort();
    if (sortedIngredients.length === sortedRecipe.length &&
        sortedIngredients.every((ing, i) => ing === sortedRecipe[i])) {
      return key;
    }
  }
  return null;
}

module.exports = {
  gameState,
  createPlayer,
  getPlayerData,
  purchaseIngredients,
  checkAndDeductIngredients,
  serveDish,
  customerLeft,
  endDay,
  generateCustomer,
  matchRecipe,
};
