import React, { useState } from 'react';

interface StartScreenProps {
  onCreatePlayer: (name: string) => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onCreatePlayer }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreatePlayer(name.trim());
    }
  };

  return (
    <div className="start-screen">
      <h1>🍳 厨房大亨</h1>
      <p>成为最棒的餐厅老板！快速烹饪，服务顾客，赚取金币！</p>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="输入你的餐厅名字"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
        />
        <br />
        <button type="submit" disabled={!name.trim()}>
          开始游戏
        </button>
      </form>
      <div style={{ marginTop: '40px', color: 'rgba(255,255,255,0.8)', maxWidth: '500px' }}>
        <h3 style={{ marginBottom: '15px' }}>游戏说明：</h3>
        <ul style={{ textAlign: 'left', lineHeight: '1.8' }}>
          <li>👥 顾客会随机到店并点单，注意他们的耐心值！</li>
          <li>🥘 从左侧库存拖拽食材到烹饪区组合菜品</li>
          <li>💰 菜品完成后点击顾客上菜赚取金币</li>
          <li>📦 库存不足时点击"进货"按钮补货</li>
          <li>📊 每天结束后查看盈利报表</li>
        </ul>
      </div>
    </div>
  );
};

export default StartScreen;
