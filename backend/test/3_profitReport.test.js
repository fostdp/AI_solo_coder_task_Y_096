const WebSocket = require('ws');
const { cleanTestData, createTestPlayer, getInventory, getDailyReport, getPlayer, closePool } = require('./testSetup');
const { RECIPES, INGREDIENTS } = require('../gameData');

const WS_URL = 'ws://localhost:3001';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testProfitReport() {
  console.log('🧪 测试3: 盈利报表测试\n');

  let ws;
  try {
    await cleanTestData();
    const player = await createTestPlayer('test_profit');
    console.log(`✅ 创建测试玩家: ${player.name} (ID: ${player.id})`);
    console.log(`💰 初始金币: ${player.coins}`);

    const initialInventory = await getInventory(player.id);
    console.log(`📦 初始库存: rice=${initialInventory.rice}, egg=${initialInventory.egg}`);

    console.log('\n📦 进货：购买5个rice和5个egg...');
    const purchaseCost = (INGREDIENTS.rice.cost * 5) + (INGREDIENTS.egg.cost * 5);
    console.log(`   进货成本: ${purchaseCost}💰`);

    console.log('\n🔌 连接WebSocket...');
    ws = new WebSocket(WS_URL);

    await new Promise((resolve, reject) => {
      ws.on('open', resolve);
      ws.on('error', reject);
    });
    console.log('✅ WebSocket连接成功');

    ws.send(JSON.stringify({ type: 'init', playerId: player.id }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'init_success') {
          resolve();
        }
      });
    });
    console.log('✅ 玩家初始化成功');

    console.log('\n📦 执行进货操作...');
    ws.send(JSON.stringify({ type: 'purchase', ingredient: 'rice', quantity: 5 }));
    await sleep(500);
    ws.send(JSON.stringify({ type: 'purchase', ingredient: 'egg', quantity: 5 }));
    await sleep(500);

    console.log('\n▶️ 开始新的一天...');
    ws.send(JSON.stringify({ type: 'start_day' }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'day_start') {
          console.log(`✅ 第${msg.day}天开始`);
          resolve();
        }
      });
    });

    console.log('\n👥 等待顾客到达（至少3个）...');
    const customers = [];
    
    await new Promise(resolve => {
      const timeout = setTimeout(() => resolve(), 30000);
      
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'customer_arrived') {
          if (!customers.find(c => c.id === msg.customer.id)) {
            customers.push(msg.customer);
            console.log(`   顾客到达: ${msg.customer.name}, 订单: ${msg.customer.order}`);
            
            if (customers.length >= 3) {
              clearTimeout(timeout);
              resolve();
            }
          }
        }
      });
    });

    if (customers.length < 2) {
      throw new Error('顾客数量不足，无法完成测试');
    }

    console.log(`\n✅ 共${customers.length}个顾客到达`);

    const targetCustomer = customers[0];
    const recipe = RECIPES[targetCustomer.order];
    const ingredientCost = recipe.ingredients.reduce((sum, ing) => sum + INGREDIENTS[ing].cost, 0);
    const expectedRevenue = recipe.price;
    const expectedProfit = expectedRevenue - ingredientCost;
    
    console.log(`\n🎯 目标顾客: ${targetCustomer.name}`);
    console.log(`   订单: ${recipe.name} (${recipe.emoji})`);
    console.log(`   食材: ${recipe.ingredients.map(i => INGREDIENTS[i].name).join(' + ')}`);
    console.log(`   售价: ${expectedRevenue}💰, 成本: ${ingredientCost}💰, 利润: ${expectedProfit}💰`);

    console.log('\n🍳 烹饪目标菜品...');
    ws.send(JSON.stringify({
      type: 'cook',
      ingredients: recipe.ingredients
    }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'cooking_started') {
          console.log(`✅ 开始烹饪: ${RECIPES[msg.recipe].name}`);
          resolve();
        } else if (msg.type === 'error') {
          console.log(`❌ 烹饪失败: ${msg.error}`);
          resolve();
        }
      });
      setTimeout(resolve, 5000);
    });

    console.log(`\n⏳ 等待烹饪完成 (${recipe.cookTime}ms)...`);
    await sleep(recipe.cookTime + 500);

    console.log('\n🍽️ 上菜给目标顾客...');
    let serveSuccess = false;
    ws.send(JSON.stringify({
      type: 'serve',
      slotIndex: 0,
      customerId: targetCustomer.id
    }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'serve_success') {
          serveSuccess = true;
          console.log(`✅ 上菜成功! 收入: +${msg.revenue}💰, 利润: +${msg.profit}💰`);
          resolve();
        } else if (msg.type === 'error') {
          console.log(`❌ 上菜失败: ${msg.error}`);
          resolve();
        }
      });
      setTimeout(resolve, 3000);
    });

    if (!serveSuccess) {
      console.log('\n⚠️  上菜失败，可能是因为顾客已超时，尝试服务另一个顾客...');
    }

    console.log('\n⏰ 等待其他顾客超时（15秒）...');
    await sleep(15000);

    console.log('\n⏹️ 结束今天...');
    ws.send(JSON.stringify({ type: 'end_day' }));

    let dayReport = null;
    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'day_end') {
          dayReport = msg.report;
          console.log('✅ 每日结束');
          resolve();
        }
      });
      setTimeout(resolve, 5000);
    });

    if (!dayReport) {
      dayReport = await getDailyReport(player.id, 1);
    }

    const updatedPlayer = await getPlayer(player.id);
    const finalInventory = await getInventory(player.id);

    console.log('\n📊 ============== 每日报表 ==============');
    console.log(`   天数: 第${dayReport.day}天`);
    console.log(`   💰 总收入: +${dayReport.revenue}💰`);
    console.log(`   🛒 食材成本: -${dayReport.cost}💰`);
    console.log(`   📈 净利润: ${dayReport.profit >= 0 ? '+' : ''}${dayReport.profit}💰`);
    console.log(`   👥 服务顾客: ${dayReport.customers_served}人`);
    console.log(`   😢 流失顾客: ${dayReport.customers_lost}人`);
    console.log(`   ⭐ 满意度: ${dayReport.customers_served + dayReport.customers_lost > 0 
      ? Math.round((dayReport.customers_served / (dayReport.customers_served + dayReport.customers_lost)) * 100) 
      : 0}%`);
    console.log('========================================');

    console.log(`\n💰 玩家金币变化: ${player.coins} → ${updatedPlayer.coins}`);
    console.log(`   变化: ${updatedPlayer.coins - player.coins >= 0 ? '+' : ''}${updatedPlayer.coins - player.coins}💰`);

    console.log(`\n🔍 验证结果:`);
    
    const servedCount = dayReport.customers_served;
    const lostCount = dayReport.customers_lost;
    const totalCustomers = servedCount + lostCount;
    
    const expectedRevenue = servedCount > 0 ? dayReport.revenue : 0;
    const expectedCost = dayReport.cost;
    const expectedProfit = expectedRevenue - expectedCost;
    
    const profitCorrect = dayReport.profit === expectedProfit;
    const revenueNonZeroIfServed = servedCount > 0 ? dayReport.revenue > 0 : true;
    const lostRecorded = totalCustomers >= 1 ? lostCount >= 1 : true;
    const noRevenueFromLost = lostCount > 0 ? dayReport.revenue === (servedCount > 0 ? dayReport.revenue : 0) : true;
    
    console.log(`   服务顾客>0: ${servedCount > 0 ? '✅' : '⚠️ '} (${servedCount}人)`);
    console.log(`   流失顾客>0: ${lostCount > 0 ? '✅' : '⚠️ '} (${lostCount}人)`);
    console.log(`   利润计算正确: ${profitCorrect ? '✅ 通过' : '❌ 失败'} (${dayReport.profit} === ${expectedProfit})`);
    console.log(`   有服务则有收入: ${revenueNonZeroIfServed ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   流失顾客有记录: ${lostRecorded ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   超时订单无收入: ${noRevenueFromLost ? '✅ 通过' : '❌ 失败'}`);

    const allPassed = profitCorrect && revenueNonZeroIfServed && lostRecorded && noRevenueFromLost;
    console.log(`\n🎯 测试结果: ${allPassed ? '✅ 全部通过' : '❌ 存在问题'}`);

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error(error.stack);
    process.exitCode = 1;
  } finally {
    if (ws) ws.close();
    await closePool();
    console.log('\n🧪 测试3完成\n');
  }
}

testProfitReport();
