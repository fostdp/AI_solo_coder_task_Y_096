import React from 'react';

const CustomerCard = ({ customer, recipes, cookingSlots, onServe }) => {
  const recipe = recipes[customer.order];
  const patiencePercent = (customer.patience / customer.maxPatience) * 100;

  let patienceClass = '';
  if (patiencePercent > 50) {
    patienceClass = '';
  } else if (patiencePercent > 20) {
    patienceClass = 'warning';
  } else {
    patienceClass = 'danger';
  }

  const readySlot = cookingSlots.findIndex(
    slot => slot && slot.ready && slot.recipeKey === customer.order
  );

  const canServe = readySlot !== -1;

  const handleServe = () => {
    if (canServe) {
      onServe(readySlot, customer.id);
    }
  };

  return (
    <div className={`customer-card ${patiencePercent <= 30 ? 'low-patience' : ''} ${canServe ? 'serving' : ''}`}>
      <div className="customer-header">
        <span className="customer-emoji">{customer.emoji}</span>
        <span className="customer-name">{customer.name}</span>
      </div>

      {recipe && (
        <div className="order-info">
          <span className="order-emoji">{recipe.emoji}</span>
          <span className="order-name">{recipe.name}</span>
          <span className="order-price">+{recipe.price}💰</span>
        </div>
      )}

      <div className="patience-bar">
        <div
          className={`patience-fill ${patienceClass}`}
          style={{ width: `${patiencePercent}%` }}
        />
      </div>
      <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '5px', textAlign: 'right' }}>
        ⏱️ {Math.ceil(customer.patience / 1000)}秒
      </div>

      <button
        className="serve-btn"
        onClick={handleServe}
        disabled={!canServe}
      >
        {canServe ? '🍽️ 上菜' : '等待菜品...'}
      </button>
    </div>
  );
};

const CustomersPanel = ({ customers, cookingSlots, recipes, onServe }) => {
  return (
    <div className="customers-panel">
      <h3>👥 顾客队列 ({customers.length}/4)</h3>
      <div className="customer-list">
        {customers.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
            等待顾客中...
          </p>
        ) : (
          customers.map(customer => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              recipes={recipes}
              cookingSlots={cookingSlots}
              onServe={onServe}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default CustomersPanel;
