import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';

export default function Header({ onResetFilters, onCartToggle }) {
  const { totalCount } = useCart();

  return (
    <header className="header">
      <div className="container">
        <h1>Каталог товаров B2B</h1>
        <div className="header-actions">
          {totalCount > 0 && (
            <Link to="/checkout" className="btn-action btn-success">
              <svg className="btn-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 4h12M2 4l1-2h10l1 2M2 4v9a1 1 0 001 1h10a1 1 0 001-1V4M6 7v4M10 7v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Оформить заказ
            </Link>
          )}
          <button className="btn-action btn-cart" onClick={onCartToggle} type="button" aria-label="Корзина">
            <svg className="btn-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 3h1.5l1.5 8h7l1.5-8H13M3 3L2 1H1M3 3l1.5 8h7M6 13.5a.5.5 0 11-1 0 .5.5 0 011 0zM13 13.5a.5.5 0 11-1 0 .5.5 0 011 0z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Корзина
            {totalCount > 0 && <span className="cart-badge">{totalCount}</span>}
          </button>
          {onResetFilters && (
            <button className="btn-action btn-secondary" onClick={onResetFilters}>
              <svg className="btn-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 8h14M8 1l7 7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Сбросить фильтр
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
