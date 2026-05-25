const { execSync } = require('child_process');

console.log('🚀 运行所有测试...\n');
console.log('='.repeat(50) + '\n');

const tests = [
  { file: '1_concurrentDeduct.test.js', name: '并发扣减库存测试' },
  { file: '2_customerTimeout.test.js', name: '顾客超时测试' },
  { file: '3_profitReport.test.js', name: '盈利报表测试' },
];

const results = [];

for (const test of tests) {
  console.log(`🧪 开始测试: ${test.name}`);
  console.log('-'.repeat(50));
  
  try {
    execSync(`node ${test.file}`, { 
      cwd: __dirname, 
      stdio: 'inherit',
      timeout: 120000
    });
    results.push({ name: test.name, passed: true });
  } catch (error) {
    results.push({ name: test.name, passed: false, error: error.message });
  }
  
  console.log('\n');
}

console.log('='.repeat(50));
console.log('📊 测试结果汇总:');
console.log('='.repeat(50));

for (const result of results) {
  console.log(`${result.passed ? '✅' : '❌'} ${result.name}: ${result.passed ? '通过' : '失败'}`);
  if (result.error) {
    console.log(`   错误: ${result.error.substring(0, 100)}...`);
  }
}

const passed = results.filter(r => r.passed).length;
console.log(`\n总计: ${passed}/${results.length} 测试通过`);

if (passed < results.length) {
  process.exit(1);
}
