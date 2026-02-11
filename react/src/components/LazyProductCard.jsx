import { useState, useEffect } from 'react';
import { useIntersectionObserver } from '../hooks/useIntersectionObserver';
import ProductCard from './ProductCard';

/**
 * Обертка для ProductCard с lazy loading
 * Рендерит карточку только когда она попадает в viewport
 */
export default function LazyProductCard({ product, onCardClick, delay = 0 }) {
  const [ref, isIntersecting, hasIntersected] = useIntersectionObserver({
    threshold: 0.1,
    rootMargin: '100px',
  });
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (hasIntersected && !shouldRender) {
      // Добавляем задержку для имитации медленной загрузки
      const timer = setTimeout(() => {
        setShouldRender(true);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [hasIntersected, delay, shouldRender]);

  return (
    <div ref={ref} style={{ minHeight: '400px' }}>
      {shouldRender ? (
        <ProductCard product={product} onCardClick={onCardClick} />
      ) : (
        <div className="product-card-skeleton">
          <div className="skeleton-image"></div>
          <div className="skeleton-content">
            <div className="skeleton-line skeleton-title"></div>
            <div className="skeleton-line skeleton-subtitle"></div>
            <div className="skeleton-line skeleton-price"></div>
          </div>
        </div>
      )}
    </div>
  );
}
