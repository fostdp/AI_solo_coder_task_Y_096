const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
require('dotenv').config();

const { initDB } = require('./db');
const { INGREDIENTS, RECIPES } = require('./gameData');
const {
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
} = require('./gameLogic');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

const DAY_DURATION = parseInt(process.env.DAY_DURATION) || 60000;
const CUSTOMER_INTERVAL = parseInt(process.env.CUSTOMER_INTERVAL) || 8000;

initDB();

app.post('/api/player', async (req, res) => {
  try {
    const { name } = req.body;
    const player = await createPlayer(name);
    res.json({ player });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/player/:id', async (req, res) => {
  try {
    const data = await getPlayerData(req.params.id);
    if (!data) {
      return res.status(404).json({ error: 'Player not found' });
    }
    res.json({ player: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ingredients', (req, res) => {
  res.json({ ingredients: INGREDIENTS });
});

app.get('/api/recipes', (req, res) => {
  res.json({ recipes: RECIPES });
});

function broadcastToPlayer(playerId, message) {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.playerId === playerId) {
      client.send(JSON.stringify(message));
    }
  });
}

function startGameLoop(playerId) {
  const playerState = gameState.getPlayer(playerId);
  if (!playerState || playerState.dayTimer) return;

  playerState.customers = [];
  playerState.cookingSlots = [null, null];
  playerState.dayStartTime = Date.now();
  playerState.isDayActive = true;

  broadcastToPlayer(playerId, {
    type: 'day_start',
    day: playerState.player.current_day,
    timeRemaining: DAY_DURATION,
  });

  playerState.customerTimer = setInterval(() => {
    if (playerState.customers.length < 4) {
      const customer = generateCustomer(playerState.customers.map(c => c.id));
      playerState.customers.push(customer);
      broadcastToPlayer(playerId, {
        type: 'customer_arrived',
        customer,
        customers: playerState.customers,
      });
    }
  }, CUSTOMER_INTERVAL);

  playerState.patienceTimer = setInterval(() => {
    const now = Date.now();
    const toRemove = [];

    for (let i = playerState.customers.length - 1; i >= 0; i--) {
      const customer = playerState.customers[i];
      const elapsed = now - customer.arrivedAt;
      customer.patience = Math.max(0, customer.maxPatience - elapsed);

      if (customer.patience <= 0) {
        toRemove.push(customer.id);
        playerState.customers.splice(i, 1);
      }
    }

    if (toRemove.length > 0) {
      toRemove.forEach(id => customerLeft(playerId, playerState.player.current_day));
      broadcastToPlayer(playerId, {
        type: 'customers_left',
        customerIds: toRemove,
        customers: playerState.customers,
      });
    } else {
      broadcastToPlayer(playerId, {
        type: 'patience_update',
        customers: playerState.customers,
      });
    }
  }, 500);

  playerState.dayTimer = setTimeout(async () => {
    await endDayHandler(playerId);
  }, DAY_DURATION);

  broadcastToPlayer(playerId, {
    type: 'game_state',
    customers: playerState.customers,
    cookingSlots: playerState.cookingSlots,
    timeRemaining: DAY_DURATION,
  });
}

async function endDayHandler(playerId) {
  const playerState = gameState.getPlayer(playerId);
  if (!playerState) return;

  clearInterval(playerState.customerTimer);
  clearInterval(playerState.patienceTimer);
  clearTimeout(playerState.dayTimer);

  playerState.customerTimer = null;
  playerState.patienceTimer = null;
  playerState.dayTimer = null;
  playerState.isDayActive = false;

  for (const customer of playerState.customers) {
    await customerLeft(playerId, playerState.player.current_day);
  }
  playerState.customers = [];

  const report = await endDay(playerId);
  playerState.player.current_day += 1;

  broadcastToPlayer(playerId, {
    type: 'day_end',
    report,
    nextDay: playerState.player.current_day,
  });
}

wss.on('connection', (ws) => {
  console.log('New WebSocket connection');

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data);
      const playerId = ws.playerId;

      switch (message.type) {
        case 'init': {
          const playerData = await getPlayerData(message.playerId);
          if (!playerData) {
            ws.send(JSON.stringify({ type: 'error', error: 'Player not found' }));
            return;
          }
          ws.playerId = message.playerId;
          gameState.setPlayer(message.playerId, {
            player: playerData,
            customers: [],
            cookingSlots: [null, null],
            customerTimer: null,
            patienceTimer: null,
            dayTimer: null,
            isDayActive: false,
          });
          ws.send(JSON.stringify({
            type: 'init_success',
            player: playerData,
          }));
          break;
        }

        case 'start_day': {
          if (!playerId) break;
          startGameLoop(playerId);
          break;
        }

        case 'purchase': {
          if (!playerId) break;
          try {
            const result = await purchaseIngredients(
              playerId,
              message.ingredient,
              message.quantity
            );
            const playerState = gameState.getPlayer(playerId);
            if (playerState) {
              playerState.player = result.player;
            }
            ws.send(JSON.stringify({
              type: 'purchase_success',
              player: result.player,
              cost: result.cost,
            }));
          } catch (err) {
            ws.send(JSON.stringify({ type: 'error', error: err.message }));
          }
          break;
        }

        case 'cook': {
          if (!playerId) break;
          const playerState = gameState.getPlayer(playerId);
          if (!playerState || !playerState.isDayActive) {
            ws.send(JSON.stringify({ type: 'error', error: 'Game not active' }));
            break;
          }

          const recipeKey = matchRecipe(message.ingredients);
          if (!recipeKey) {
            ws.send(JSON.stringify({ type: 'error', error: 'Invalid recipe' }));
            break;
          }

          const emptySlot = playerState.cookingSlots.findIndex(s => s === null);
          if (emptySlot === -1) {
            ws.send(JSON.stringify({ type: 'error', error: 'No empty cooking slots' }));
            break;
          }

          try {
            const result = await checkAndDeductIngredients(playerId, recipeKey);
            playerState.player.inventory = result.inventory;

            const recipe = RECIPES[recipeKey];
            playerState.cookingSlots[emptySlot] = {
              recipeKey,
              startTime: Date.now(),
              cookTime: recipe.cookTime,
            };

            broadcastToPlayer(playerId, {
              type: 'cooking_started',
              slotIndex: emptySlot,
              recipe: recipeKey,
              player: playerState.player,
              cookingSlots: playerState.cookingSlots,
            });

            setTimeout(() => {
              if (playerState.cookingSlots[emptySlot]) {
                playerState.cookingSlots[emptySlot] = {
                  ...playerState.cookingSlots[emptySlot],
                  ready: true,
                };
                broadcastToPlayer(playerId, {
                  type: 'cooking_done',
                  slotIndex: emptySlot,
                  cookingSlots: playerState.cookingSlots,
                });
              }
            }, recipe.cookTime);
          } catch (err) {
            ws.send(JSON.stringify({ type: 'error', error: err.message }));
          }
          break;
        }

        case 'serve': {
          if (!playerId) break;
          const playerState = gameState.getPlayer(playerId);
          if (!playerState) break;

          const { slotIndex, customerId } = message;
          const slot = playerState.cookingSlots[slotIndex];

          if (!slot || !slot.ready) {
            ws.send(JSON.stringify({ type: 'error', error: 'Dish not ready' }));
            break;
          }

          const customerIndex = playerState.customers.findIndex(c => c.id === customerId);
          if (customerIndex === -1) {
            ws.send(JSON.stringify({ type: 'error', error: 'Customer not found' }));
            break;
          }

          const customer = playerState.customers[customerIndex];
          
          const now = Date.now();
          const actualPatience = Math.max(0, customer.maxPatience - (now - customer.arrivedAt));
          
          if (actualPatience <= 0) {
            playerState.customers.splice(customerIndex, 1);
            await customerLeft(playerId, playerState.player.current_day);
            broadcastToPlayer(playerId, {
              type: 'customers_left',
              customerIds: [customerId],
              customers: playerState.customers,
            });
            ws.send(JSON.stringify({ type: 'error', error: 'Customer already left due to timeout' }));
            break;
          }

          if (customer.order !== slot.recipeKey) {
            ws.send(JSON.stringify({ type: 'error', error: 'Wrong dish for customer' }));
            break;
          }

          try {
            const result = await serveDish(playerId, slot.recipeKey, customerId);
            playerState.player = result.player;
            playerState.cookingSlots[slotIndex] = null;
            playerState.customers.splice(customerIndex, 1);

            broadcastToPlayer(playerId, {
              type: 'serve_success',
              player: result.player,
              customerId,
              slotIndex,
              revenue: result.revenue,
              profit: result.profit,
              customers: playerState.customers,
              cookingSlots: playerState.cookingSlots,
            });
          } catch (err) {
            ws.send(JSON.stringify({ type: 'error', error: err.message }));
          }
          break;
        }

        case 'end_day': {
          if (!playerId) break;
          await endDayHandler(playerId);
          break;
        }
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });

  ws.on('close', () => {
    const playerId = ws.playerId;
    if (playerId) {
      const playerState = gameState.getPlayer(playerId);
      if (playerState) {
        clearInterval(playerState.customerTimer);
        clearInterval(playerState.patienceTimer);
        clearTimeout(playerState.dayTimer);
      }
      gameState.removePlayer(playerId);
    }
    console.log('WebSocket disconnected');
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
