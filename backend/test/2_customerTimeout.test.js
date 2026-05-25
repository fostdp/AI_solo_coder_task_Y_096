const WebSocket = require('ws');
const { cleanTestData, createTestPlayer, getDailyReport, closePool } = require('./testSetup');

const WS_URL = 'ws://localhost:3001';
const SHORT_PATIENCE = 1000;

async function testCustomerTimeout() {
  console.log('🧪 测试2: 顾客超时测试\n');

  let ws;
  try {
    await cleanTestData();
    const player = await createTestPlayer('test_timeout');
    console.log(`✅ 创建测试玩家: ${player.name} (ID: ${player.id})`);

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

    console.log('\n▶️ 开始新的一天...');
    ws.send(JSON.stringify({ type: 'start_day' }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'day_start') {
          console.log(`✅ 第${msg.day}天开始，时长: ${msg.timeRemaining}ms`);
          resolve();
        }
      });
    });

    console.log('\n👥 等待顾客到达...');
    let firstCustomer = null;
    const customerTimeout = setTimeout(() => {
      throw new Error('等待顾客超时');
    }, 15000);

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'customer_arrived' && !firstCustomer) {
          firstCustomer = msg.customer;
          console.log(`✅ 顾客到达: ${firstCustomer.name}，订单: ${firstCustomer.order}`);
          clearTimeout(customerTimeout);
          resolve();
        }
      });
    });

    console.log('\n⏰ 修改顾客耐心为1秒...');
    const originalArrivedAt = firstCustomer.arrivedAt;
    firstCustomer.arrivedAt = Date.now() - (30000 - SHORT_PATIENCE);
    firstCustomer.patience = SHORT_PATIENCE;
    firstCustomer.maxPatience = SHORT_PATIENCE;

    console.log(`\n⏳ 等待${SHORT_PATIENCE + 500}ms让顾客超时...`);
    await new Promise(resolve => setTimeout(resolve, SHORT_PATIENCE + 500));

    console.log('\n📤 尝试给超时顾客上菜...');
    ws.send(JSON.stringify({
      type: 'cook',
      ingredients: ['rice', 'egg', 'vegetable']
    }));

    await new Promise(resolve => setTimeout(resolve, 4000));

    console.log('\n🍽️ 尝试上菜...');
    let serveError = null;
    ws.send(JSON.stringify({
      type: 'serve',
      slotIndex: 0,
      customerId: firstCustomer.id
    }));

    await new Promise(resolve => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'error') {
          serveError = msg.error;
          console.log(`✅ 服务端返回错误: ${msg.error}`);
          resolve();
        } else if (msg.type === 'serve_success') {
          serveError = 'BUG: 成功上菜了，但顾客应该已超时!';
          console.log(`❌ ${serveError}`);
          resolve();
        }
      });
      setTimeout(resolve, 3000);
    });

    console.log('\n👥 检查当前顾客列表...');
    let customersState = null;
    ws.send(JSON.stringify({ type: 'ping' }));
    
    await new Promise(resolve => setTimeout(resolve, 1000));

    const report = await getDailyReport(player.id, 1);
    console.log(`\n📊 每日报表:`);
    console.log(`   服务顾客: ${report.customers_served}`);
    console.log(`   流失顾客: ${report.customers_lost}`);

    console.log(`\n🔍 验证结果:`);
    const errorCorrect = serveError && serveError.includes('timeout');
    const lostCustomer = report.customers_lost >= 1;
    const noServedWrong = report.customers_served === 0;
    
    console.log(`   上菜被拒绝: ${errorCorrect ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   流失顾客记录: ${lostCustomer ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   无错误服务: ${noServedWrong ? '✅ 通过' : '❌ 失败'}`);

    console.log(`\n🎯 测试结果: ${errorCorrect && lostCustomer && noServedWrong ? '✅ 全部通过' : '❌ 存在问题'}`);

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    process.exitCode = 1;
  } finally {
    if (ws) ws.close();
    await closePool();
    console.log('\n🧪 测试2完成\n');
  }
}

testCustomerTimeout();
