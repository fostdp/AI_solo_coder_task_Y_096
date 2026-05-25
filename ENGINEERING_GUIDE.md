# 🛠️ 工程化配置指南

## 项目架构概览

```
frontend/
├── src/
│   ├── __tests__/              # 测试文件
│   │   ├── StartScreen.test.tsx
│   │   ├── Notification.test.tsx
│   │   └── inventoryStore.test.ts
│   ├── components/             # React 组件（需迁移到 TSX）
│   │   ├── StartScreen.tsx
│   │   ├── Notification.tsx
│   │   └── ... (其他组件需手动迁移)
│   ├── stores/                 # Zustand 状态管理
│   │   ├── gameStore.ts
│   │   ├── inventoryStore.ts
│   │   └── customerStore.ts
│   ├── test/                   # 测试工具
│   │   ├── setup.ts
│   │   └── fileMock.ts
│   ├── types/                  # TypeScript 类型定义
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── .husky/                     # Git 钩子
│   └── pre-commit
├── .eslintrc.cjs              # ESLint 配置
├── .prettierrc                # Prettier 配置
├── jest.config.cjs            # Jest 配置
├── tsconfig.json              # TypeScript 配置
├── tsconfig.node.json         # TypeScript Node 配置
├── vite.config.ts             # Vite 配置
└── package.json
```

---

## 已完成的工程化配置

### ✅ 1. TypeScript 严格模式

**配置文件**: `tsconfig.json`

核心严格配置：
```json
{
  "strict": true,                    // 启用所有严格类型检查
  "noUnusedLocals": true,           // 禁止未使用的局部变量
  "noUnusedParameters": true,       // 禁止未使用的参数
  "noFallthroughCasesInSwitch": true, // 禁止 switch 穿透
  "noImplicitAny": true,            // 禁止隐式 any
  "noImplicitReturns": true,        // 禁止隐式返回
  "strictNullChecks": true,         // 严格空值检查
  "strictFunctionTypes": true       // 严格函数类型
}
```

### ✅ 2. ESLint + Prettier

**配置文件**: `.eslintrc.cjs`, `.prettierrc`

- ESLint 扩展了 TypeScript、React、Jest、Testing Library 规则
- Prettier 与 ESLint 集成（`eslint-config-prettier` 禁用冲突规则）
- 支持 `.ts`, `.tsx` 文件的 lint 检查

### ✅ 3. Husky + lint-staged

**配置**: `.husky/pre-commit`, `package.json`

- `pre-commit` 钩子在提交前执行
- lint-staged 只检查暂存的文件
- 执行流程：
  ```
  git commit
    ↓
  husky pre-commit hook
    ↓
  lint-staged
    ├─ .ts/.tsx → eslint --max-warnings=0
    ├─ .ts/.tsx → prettier --write
    └─ .css/.md/.json → prettier --write
  ```

### ✅ 4. Jest + React Testing Library

**配置文件**: `jest.config.cjs`, `src/test/setup.ts`

- 测试环境：`jsdom`（浏览器环境模拟）
- 支持 TypeScript：`ts-jest` 转换器
- 内置 `@testing-library/jest-dom` 扩展断言
- 覆盖率阈值：60%（分支、函数、行、语句）

**测试文件位置**: `src/__tests__/` 或 `*.test.ts(x)`

---

## NPM 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run preview` | 预览生产构建 |
| `npm run typecheck` | 仅运行类型检查 |
| `npm run lint` | 运行 ESLint 检查 |
| `npm run lint:fix` | 运行 ESLint 并自动修复 |
| `npm run format` | 运行 Prettier 格式化 |
| `npm run format:check` | 检查 Prettier 格式 |
| `npm test` | 运行所有测试 |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run test:coverage` | 运行测试并生成覆盖率报告 |

---

## 剩余组件迁移指南

以下组件仍为 `.jsx` 格式，需要手动迁移到 `.tsx`：

### 需要迁移的文件

1. `src/components/GameBoard.jsx` → `GameBoard.tsx`
2. `src/components/CookingArea.jsx` → `CookingArea.tsx`
3. `src/components/CustomersPanel.jsx` → `CustomersPanel.tsx`
4. `src/components/DayEndModal.jsx` → `DayEndModal.tsx`
5. `src/components/InventoryPanel.jsx` → `InventoryPanel.tsx`
6. `src/components/RecipeList.jsx` → `RecipeList.tsx`

### 迁移步骤

1. 将 `.jsx` 重命名为 `.tsx`
2. 为 props 添加接口定义
3. 为状态和变量添加类型注解
4. 修复 TypeScript 编译错误

### 示例：组件迁移模板

```tsx
import React from 'react';
import type { Player, Customer } from '../types';

interface ComponentProps {
  player: Player;
  customers: Customer[];
  onAction: (id: string) => void;
}

const ComponentName: React.FC<ComponentProps> = ({ player, customers, onAction }) => {
  const [count, setCount] = useState<number>(0);

  return <div>{/* ... */}</div>;
};

export default ComponentName;
```

---

## 测试编写指南

### 组件测试示例

```tsx
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Component from './Component';

describe('Component', () => {
  it('renders correctly', () => {
    render(<Component prop="value" />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });

  it('handles click', () => {
    const mockClick = jest.fn();
    render(<Component onClick={mockClick} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(mockClick).toHaveBeenCalled();
  });
});
```

### Store 测试示例

```ts
import { act } from '@testing-library/react';
import { useStore } from './store';

describe('useStore', () => {
  beforeEach(() => {
    act(() => {
      useStore.setState({ /* 重置状态 */ });
    });
  });

  it('updates state', () => {
    act(() => {
      useStore.getState().action();
    });
    expect(useStore.getState().value).toBe(expected);
  });
});
```

---

## 提交代码规范

每次提交前，Husky 会自动执行：

1. **类型检查**（构建时）
2. **ESLint 检查**（提交前）
3. **Prettier 格式化**（提交前）

如果任何检查失败，提交将被阻止。

### 临时跳过钩子（不推荐）

```bash
git commit --no-verify -m "commit message"
```

---

## 常见问题

### Q: 类型错误太多，无法构建？

A: 可以在 `tsconfig.json` 中临时放宽限制，或使用 `// @ts-ignore` 标记特定行（不推荐长期使用）。

### Q: 测试运行很慢？

A: 使用 `npm run test:watch` 只运行修改的测试，或使用 `jest --testNamePattern="pattern"` 运行特定测试。

### Q: Prettier 和 ESLint 冲突？

A: 已通过 `eslint-config-prettier` 解决冲突。如果仍有问题，运行 `npm run lint:fix` 自动修复。

### Q: Husky 钩子不执行？

A: 运行 `npm run prepare` 重新安装 Husky，或检查 `.git/hooks/pre-commit` 是否存在。
