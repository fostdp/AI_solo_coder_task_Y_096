# Bug 修复记录

## Bug1: 库存扣减并发安全问题

### 问题描述
库存扣减操作未使用原子更新，在WebSocket并发消息处理中先查后改，未放在事务中，导致race condition。影响范围：所有涉及食材消耗的订单处理，库存为负数后可无限制作菜品。

### 修复方案
将 `checkAndDeductIngredients` 函数从"SELECT + UPDATE"两步操作改为原子UPDATE操作：

**修改前：**
```javascript
// 先查询加锁
SELECT quantity FROM inventory WHERE ... FOR UPDATE;
// 检查数量
// 再更新
UPDATE inventory SET quantity = quantity - 1 WHERE ...;
```

**修改后：**
```javascript
// 原子更新，WHERE条件确保数量足够
UPDATE inventory 
SET quantity = quantity - 1 
WHERE player_id = $1 AND ingredient = $2 AND quantity >= 1
RETURNING quantity;

// 检查更新结果
if (result.rows.length === 0) {
  // 库存不足，抛出错误
}
```

### 同步修复
同时优化了 `purchaseIngredients` 函数，使用相同的原子更新模式确保金币扣减的并发安全。

---

## Bug2: 顾客超时后仍可上菜问题

### 问题描述
顾客耐心倒计时归零时，后端从内存队列中移除顾客，但存在时序问题：
1. 前端可能未及时收到移除消息
2. 玩家仍可点击上菜按钮
3. 后端仅检查内存中的patience值，未重新计算实际等待时间

### 修复方案
在 `serve` 消息处理中增加双重验证：

```javascript
const now = Date.now();
const actualPatience = Math.max(0, customer.maxPatience - (now - customer.arrivedAt));

if (actualPatience <= 0) {
  // 顾客已超时，立即清理并广播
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
```

### 关键点
- 基于当前时间和顾客到达时间，重新计算实际剩余耐心
- 即使内存中patience值未更新，也能正确判断超时
- 超时后立即清理顾客数据并同步到所有前端连接
- 返回明确的错误信息

---

## 修复后的安全保障

| 操作 | 安全机制 | 并发安全 |
|------|----------|----------|
| 食材扣减 | 原子UPDATE + WHERE条件 | ✅ |
| 金币扣减 | 原子UPDATE + WHERE条件 | ✅ |
| 顾客上菜 | 实时计算耐心值 + 超时清理 | ✅ |
| 库存更新 | 数据库事务 | ✅ |
