const INGREDIENTS = {
  rice: { name: '米饭', cost: 5, emoji: '🍚' },
  noodle: { name: '面条', cost: 8, emoji: '🍜' },
  egg: { name: '鸡蛋', cost: 3, emoji: '🥚' },
  tomato: { name: '番茄', cost: 4, emoji: '🍅' },
  meat: { name: '猪肉', cost: 15, emoji: '🥩' },
  fish: { name: '鱼', cost: 18, emoji: '🐟' },
  vegetable: { name: '蔬菜', cost: 6, emoji: '🥬' },
  chicken: { name: '鸡肉', cost: 12, emoji: '🍗' },
  shrimp: { name: '虾', cost: 20, emoji: '🦐' },
  cheese: { name: '奶酪', cost: 10, emoji: '🧀' },
};

const RECIPES = {
  friedRice: {
    name: '蛋炒饭',
    ingredients: ['rice', 'egg', 'vegetable'],
    price: 35,
    emoji: '🍳',
    cookTime: 3000,
  },
  tomatoEgg: {
    name: '番茄炒蛋',
    ingredients: ['tomato', 'egg'],
    price: 25,
    emoji: '🍅',
    cookTime: 2500,
  },
  meatNoodle: {
    name: '红烧肉面',
    ingredients: ['noodle', 'meat', 'vegetable'],
    price: 45,
    emoji: '🍜',
    cookTime: 4000,
  },
  sweetSourFish: {
    name: '糖醋鱼',
    ingredients: ['fish', 'tomato'],
    price: 60,
    emoji: '🐟',
    cookTime: 5000,
  },
  chickenRice: {
    name: '鸡肉饭',
    ingredients: ['rice', 'chicken', 'vegetable'],
    price: 40,
    emoji: '🍛',
    cookTime: 3500,
  },
  shrimpFriedRice: {
    name: '虾仁炒饭',
    ingredients: ['rice', 'shrimp', 'egg'],
    price: 55,
    emoji: '🍤',
    cookTime: 3500,
  },
  cheeseBakedRice: {
    name: '芝士焗饭',
    ingredients: ['rice', 'cheese', 'chicken'],
    price: 50,
    emoji: '🧀',
    cookTime: 4500,
  },
};

const CUSTOMER_NAMES = [
  '小明', '小红', '老王', '小李', '张三', '李四', '王五', '赵六',
  '美食家', '上班族', '学生党', '旅行者', '厨师', '艺术家', '程序员',
];

const CUSTOMER_EMOJIS = ['👨', '👩', '👴', '👵', '👨‍💼', '👩‍💼', '👨‍🍳', '👩‍🍳', '🧑', '👱'];

module.exports = { INGREDIENTS, RECIPES, CUSTOMER_NAMES, CUSTOMER_EMOJIS };
