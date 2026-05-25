const WebSocket = require('ws');
const { cleanTestData, createTestPlayer, getInventory, closePool } = require('./testSetup');

const WS_URL = 'ws://localhost:3001';

async function testConcurrentDeduction() {
  console.log('🧪 测试1: 并发扣减库存测试\n');

  try {
    await cleanTestData();
    const player = await createTestPlayer('test_concurrent');
    console.log(`✅ 创建测试玩家: ${player.name} (ID: ${player.id})`);

    const initialInventory = await getInventory(player.id);
    console.log(`📦 初始库存: rice=${initialInventory.rice}, egg=${initialInventory.egg}`);

    console.log('\n🔌 连接WebSocket...');
    const ws = new WebSocket(WS_URL);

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

    console.log('\n🚀 发送10个并发烹饪请求...');
    const results = [];
    
    const requests = Array.from({ length: 10 }, (_, i) => 
      new Promise(resolve => {
        const listener = (data) => {
          const msg = JSON.parse(data);
          if (msg.type === 'cooking_started' || msg.type === 'error') {
            ws.removeListener('message', listener);
            resolve({ index: i, type: msg.type, error: msg.error });
          }
        };
        ws.on('message', listener);
        
        setTimeout(() => {
          ws.send(JSON.stringify({
            type: 'cook',
            ingredients: ['rice', 'egg', 'vegetable']
          }));
        }, Math.random() * 100);
      })
    );

    const outcomes = await Promise.all(requests);
    
    const successCount = outcomes.filter(o => o.type === 'cooking_started').length;
    const failCount = outcomes.filter(o => o.type === 'error').length;
    
    console.log(`✅ 成功: ${successCount} 个`);
    console.log(`❌ 失败: ${failCount} 个`);

    if (failCount > 0) {
      console.log('\n失败详情:');
      outcomes.filter(o => o.type === 'error').forEach(o => {
        console.log(`  - 请求${o.index}: ${o.error}`);
      });
    }

    await new Promise(resolve => setTimeout(resolve, 4000));

    const finalInventory = await getInventory(player.id);
    console.log(`\n📦 最终库存: rice=${finalInventory.rice}, egg=${finalInventory.egg}, vegetable=${finalInventory.vegetable}`);

    const allNonNegative = Object.values(finalInventory).every(v => v >= 0);
    console.log(`\n🔍 验证结果:`);
    console.log(`   库存无负值: ${allNonNegative ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   rice库存: ${finalInventory.rice} (预期 10 - ${successCount} = ${10 - successCount})`);
    console.log(`   egg库存: ${finalInventory.egg} (预期 10 - ${successCount} = ${10 - successCount})`);
    console.log(`   vegetable库存: ${finalInventory.vegetable} (预期 10 - ${successCount} = ${10 - successCount})`);

    const expectedRice = 10 - successCount;
    const expectedEgg = 10 - successCount;
    const expectedVeg = 10 - successCount;
    
    const inventoryCorrect = 
      finalInventory.rice === expectedRice &&
      finalInventory.egg === expectedEgg &&
      finalInventory.vegetable === expectedVeg;

    console.log(`\n🎯 测试结果: ${allNonNegative && inventoryCorrect ? '✅ 全部通过' : '❌ 存在问题'}`);

    ws.close();

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    process.exitCode = 1;
  } finally {
    await closePool();
    console.log('\n🧪 测试1完成\n');
  }
}

testConcurrentDeduction();
