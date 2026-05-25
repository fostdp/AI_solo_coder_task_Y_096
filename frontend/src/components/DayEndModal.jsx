import React from 'react';

const DayEndModal = ({ report, onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>📊 第{report.day}天营业结束</h2>

        <div className="report-stats">
          <div className="report-stat">
            <div className="report-stat-label">💰 总收入</div>
            <div className="report-stat-value positive">+{report.revenue}</div>
          </div>
          <div className="report-stat">
            <div className="report-stat-label">🛒 食材成本</div>
            <div className="report-stat-value negative">-{report.cost}</div>
          </div>
          <div className="report-stat">
            <div className="report-stat-label">📈 净利润</div>
            <div className={`report-stat-value ${report.profit >= 0 ? 'positive' : 'negative'}`}>
              {report.profit >= 0 ? '+' : ''}{report.profit}
            </div>
          </div>
          <div className="report-stat">
            <div className="report-stat-label">👥 服务顾客</div>
            <div className="report-stat-value">{report.customers_served}</div>
          </div>
          <div className="report-stat">
            <div className="report-stat-label">😢 流失顾客</div>
            <div className="report-stat-value negative">{report.customers_lost}</div>
          </div>
          <div className="report-stat">
            <div className="report-stat-label">⭐ 满意度</div>
            <div className="report-stat-value">
              {report.customers_served + report.customers_lost > 0
                ? Math.round((report.customers_served / (report.customers_served + report.customers_lost)) * 100)
                : 0}%
            </div>
          </div>
        </div>

        {report.profit >= 0 ? (
          <p style={{ color: '#2ed573', marginBottom: '20px', fontSize: '1.1rem' }}>
            🎉 恭喜！今天盈利了！继续加油！
          </p>
        ) : (
          <p style={{ color: '#ff6b6b', marginBottom: '20px', fontSize: '1.1rem' }}>
            😔 今天亏损了，明天要更加努力哦！
          </p>
        )}

        <button onClick={onClose}>
          继续下一天
        </button>
      </div>
    </div>
  );
};

export default DayEndModal;
