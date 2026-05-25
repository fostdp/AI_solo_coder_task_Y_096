# 🐛 Zustand 闭包问题解决方案

## 问题描述

在使用 React Context + useReducer 迁移到 Zustand 后，拖拽食材时 `onDragEnd` 回调中从 `inventoryStore` 读取的 `selectedIngredients` 列表因闭包捕获了旧状态引用，导致：
- 食材拖拽后无法放入烹饪区
- 库存检查使用旧值，导致逻辑错误

## 根本原因

当在组件中使用 `useInventoryStore(state => state.selectedIngredients)` 时，React 会捕获该值在当前渲染周期的引用。如果回调函数（如 `onDragEnd`）引用了这个值，它会"记住"旧值，即使 store 已经更新。

```jsx
// ❌ 错误方式 - 闭包捕获旧值
const selectedIngredients = useInventoryStore(state => state.selectedIngredients);

const handleDragEnd = (event) => {
  // 这里的 selectedIngredients 是渲染时的值，可能已过时
  const count = selectedIngredients.filter(i => i === ingredientKey).length;
};
```

## 解决方案

### ✅ 方案1：在 Store 内部使用 `get()` 获取最新状态（推荐）

将拖拽逻辑移到 gameStore 内部，使用 `get()` 和 `useInventoryStore.getState()` 始终获取最新状态：

```javascript
// gameStore.js
handleDragEnd: (event) => {
  const { active, over } = event;
  set({ activeId: null });

  if (over && over.id === 'cooking-area' && active.id) {
    const ingredientKey = active.id;
    const state = get();  // ✅ 获取 gameStore 最新状态
    const inventoryStore = useInventoryStore.getState();  // ✅ 获取 inventoryStore 最新状态
    
    if (state.isDayActive && (state.player?.inventory?.[ingredientKey] || 0) > 0) {
      const count = inventoryStore.selectedIngredients.filter(i => i === ingredientKey).length;
      if (count < (state.player.inventory[ingredientKey] || 0)) {
        inventoryStore.addSelectedIngredient(ingredientKey);
      }
    }
  }
},
```

### ✅ 方案2：在回调中使用 `store.getState()`

```jsx
// 组件中
const handleDragEnd = useCallback((event) => {
  const { active, over } = event;
  
  if (over && over.id === 'cooking-area' && active.id) {
    // ✅ 直接从 store 获取最新状态
    const inventoryState = useInventoryStore.getState();
    const gameState = useGameStore.getState();
    
    const count = inventoryState.selectedIngredients.filter(i => i === active.id).length;
    // ...
  }
}, []);  // 空依赖数组，因为不依赖任何渲染时的值
```

### ✅ 方案3：使用 `useEffect` 同步引用

```jsx
const selectedIngredients = useInventoryStore(state => state.selectedIngredients);
const selectedIngredientsRef = useRef(selectedIngredients);

useEffect(() => {
  selectedIngredientsRef.current = selectedIngredients;
}, [selectedIngredients]);

const handleDragEnd = useCallback((event) => {
  // ✅ 使用 ref 始终获取最新值
  const current = selectedIngredientsRef.current;
  // ...
}, []);
```

## 本项目采用的架构

```
src/stores/
├── gameStore.js        # 游戏主状态（玩家、烹饪、时间、WebSocket）
├── inventoryStore.js   # 库存、食材、菜谱、选中的食材
└── customerStore.js    # 顾客队列管理
```

### 关键设计要点

1. **跨 store 访问**：使用 `useOtherStore.getState()` 而不是导入 hook
2. **业务逻辑在 store 内**：`handleDragEnd`、`handleCook` 等逻辑都封装在 store 中
3. **使用 `get()` 而非闭包**：所有需要最新状态的地方都使用 `get()` 方法
4. **组件只做选择和绑定**：组件只从 store 选择需要渲染的状态，不持有业务逻辑

## 验证修复

### 测试步骤

1. 启动前端 `npm run dev`
2. 启动后端 `npm start`
3. 开始游戏，拖拽食材到烹饪区
4. 连续拖拽多个相同食材，观察是否都能添加

### 预期行为

- ✅ 拖拽食材成功添加到烹饪区
- ✅ 相同食材可添加多次（不超过库存）
- ✅ 库存不足时无法添加
- ✅ 菜品匹配正确时显示"开始烹饪"按钮

## 最佳实践总结

| 场景 | 推荐方式 | 避免方式 |
|------|----------|----------|
| 渲染状态 | `useStore(state => state.value)` | - |
| 回调中读状态 | `store.getState().value` | 闭包中的 state |
| 写状态 | `useStore(state => state.action)` | - |
| 跨 store 访问 | `otherStore.getState()` | 循环导入 hooks |
| 复杂逻辑 | 放在 store 内部 | 放在组件中 |
