# 🍳 厨房大亨 (Kitchen Tycoon)

一款基于 React + Node.js + WebSocket + PostgreSQL 的网页经营游戏。

## 游戏玩法

- 👥 顾客会随机到店并点单，注意他们的耐心值！
- 🥘 从左侧库存拖拽食材到烹饪区组合菜品
- 💰 菜品完成后点击顾客上菜赚取金币
- 📦 库存不足时点击"进货"按钮补货
- 📊 每天结束后查看盈利报表

## 技术栈

### 后端
- Node.js + Express
- WebSocket (ws库) 实时推送
- PostgreSQL 数据库
- 事务保证并发安全

### 前端
- React 18
- Vite 构建工具
- @dnd-kit 拖拽库
- 纯CSS样式

## 项目结构

```
Y_096/
├── backend/          # 后端服务
│   ├── server.js     # 主服务器
│   ├── db.js         # 数据库配置
│   ├── gameLogic.js  # 游戏逻辑
│   ├── gameData.js   # 游戏数据（食材、菜谱）
│   ├── package.json
│   └── .env
├── frontend/         # 前端应用
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 安装与运行

### 前置要求
- Node.js >= 16
- PostgreSQL >= 12

### 1. 数据库配置

创建数据库：
```sql
CREATE DATABASE kitchen_tycoon;
```

修改 `backend/.env` 中的数据库连接信息：
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kitchen_tycoon
DB_USER=postgres
DB_PASSWORD=your_password
```

### 2. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 3. 启动服务

```bash
# 启动后端服务 (端口 3001)
cd backend
npm start

# 启动前端开发服务器 (端口 5173)
cd ../frontend
npm run dev
```

### 4. 访问游戏

打开浏览器访问: http://localhost:5173

## 游戏配置

可以在 `backend/.env` 中调整游戏参数：

```
DAY_DURATION=60000      # 每天时长（毫秒）
CUSTOMER_INTERVAL=8000  # 顾客间隔（毫秒）
PATIENCE_TIME=30000     # 顾客耐心时间（毫秒）
```

## 菜谱

| 菜品 | 食材 | 售价 |
|------|------|------|
| 蛋炒饭 | 🍚米饭 + 🥚鸡蛋 + 🥬蔬菜 | 35💰 |
| 番茄炒蛋 | 🍅番茄 + 🥚鸡蛋 | 25💰 |
| 红烧肉面 | 🍜面条 + 🥩猪肉 + 🥬蔬菜 | 45💰 |
| 糖醋鱼 | 🐟鱼 + 🍅番茄 | 60💰 |
| 鸡肉饭 | 🍚米饭 + 🍗鸡肉 + 🥬蔬菜 | 40💰 |
| 虾仁炒饭 | 🍚米饭 + 🦐虾 + 🥚鸡蛋 | 55💰 |
| 芝士焗饭 | 🍚米饭 + 🧀奶酪 + 🍗鸡肉 | 50💰 |

## 核心特性

- ✅ WebSocket 实时状态推送
- ✅ 数据库事务保证并发安全
- ✅ 拖拽组合菜品
- ✅ 顾客耐心倒计时
- ✅ 自动上菜检测
- ✅ 每日盈利报表
- ✅ 库存管理系统
- ✅ 交易记录追踪
