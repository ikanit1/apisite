import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';

export default function CartPanel({ isOpen, onClose }) {
  const { cart, removeFromCart, updateQty, totalSum } = useCart();

  if (!isOpen) return null;

  const formatPrice = (price) => {
    if (price == null || isNaN(price)) return '0';
    return new Intl.NumberFormat('ru-RU').format(Math.round(price));
  };

  return (
    <div className="cart-panel open" onClick={onClose}>
      <div className="cart-panel-backdrop"></div>
      <div className="cart-panel-box" onClick={(e) => e.stopPropagation()}>
        <div className="cart-panel-header">
          <h2>Корзина</h2>
          <button type="button" className="cart-panel-close" onClick={onClose} aria-label="Закрыть">&times;</button>
        </div>
        <div className="cart-list">
          {cart.length === 0 ? (
            <p className="cart-empty">Корзина пуста</p>
          ) : (
            cart.map(item => {
              const priceLabel = item.price != null ? formatPrice(item.price) + ' ₸' : 'по запросу';
              const lineTotal = item.price != null ? formatPrice((item.price || 0) * (item.quantity || 1)) + ' ₸' : '—';
              return (
                <div key={item.model} className="cart-item">
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-model">{item.model}</div>
                    <div className="cart-item-price">{priceLabel} × {item.quantity || 1} = {lineTotal}</div>
                  </div>
                  <div className="cart-item-actions">
                    <button
                      type="button"
                      className="cart-qty-btn"
                      onClick={() => updateQty(item.model, -1)}
                    >−</button>
                    <span className="cart-qty">{item.quantity || 1}</span>
                    <button
                      type="button"
                      className="cart-qty-btn"
                      onClick={() => updateQty(item.model, 1)}
                    >+</button>
                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => removeFromCart(item.model)}
                      title="Удалить"
                    >×</button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="cart-panel-footer">
          <div className="cart-total">Итого: <span>{formatPrice(totalSum)}</span> ₸</div>
          <Link to="/checkout" className="btn-action btn-success btn-block" onClick={onClose}>
            Оформить заказ
          </Link>
        </div>
      </div>
    </div>
  );
}
