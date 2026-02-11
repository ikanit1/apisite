import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Background from '../components/Background';
import SmartMarquee from '../components/SmartMarquee';
import Filters from '../components/Filters';
import ProductCard from '../components/ProductCard';
import LazyProductCard from '../components/LazyProductCard';
import CartPanel from '../components/CartPanel';
import ProductModal from '../components/ProductModal';
import { useProducts } from '../hooks/useProducts';
import { useCart } from '../hooks/useCart';
import { CATEGORY_KEYWORDS } from '../components/Filters';

export default function Home() {
  const { products, loading, error, brands } = useProducts();
  const { totalCount } = useCart();
  const [filters, setFilters] = useState({ search: '', category: 'ip-cameras', brand: '' });
  const [cartOpen, setCartOpen] = useState(false);
  const [modalModel, setModalModel] = useState(null);

  const filteredProducts = useMemo(() => {
    let filtered = products;

    // Поиск
    if (filters.search) {
      const term = filters.search.toLowerCase().trim();
      filtered = filtered.filter(p => {
        const nameMatch = (p.name || '').toLowerCase().includes(term);
        const modelMatch = (p.model || '').toLowerCase().includes(term);
        const brandMatch = (p.brand || '').toLowerCase().includes(term);
        return nameMatch || modelMatch || brandMatch;
      });
    }

    // Бренд
    if (filters.brand) {
      filtered = filtered.filter(p => (p.brand || '').toLowerCase() === filters.brand.toLowerCase());
    }

    // Категория - строгая фильтрация с типизацией
    if (filters.category) {
      const categoryRules = CATEGORY_KEYWORDS[filters.category];
      if (categoryRules) {
        filtered = filtered.filter(p => {
          const productText = `${p.name} ${p.model} ${p.brand}`.toLowerCase();
          
          // ШАГ 1: СТРОГАЯ ПРОВЕРКА ИСКЛЮЧЕНИЙ
          // Если товар содержит любое исключающее слово, он НЕ подходит для этой категории
          if (categoryRules.exclude && categoryRules.exclude.length > 0) {
            const hasExcluded = categoryRules.exclude.some(excludeWord => {
              const word = excludeWord.toLowerCase().trim();
              if (!word) return false;
              
              // Для многословных исключений (например, "ip camera") проверяем фразу целиком
              if (word.includes(' ')) {
                return productText.includes(word);
              }
              
              // Для однострочных слов проверяем вхождение
              // Это критично для исключения товаров из других категорий
              return productText.includes(word);
            });
            if (hasExcluded) {
              return false; // Товар исключен из этой категории
            }
          }
          
          // ШАГ 2: ПРОВЕРКА ОБЯЗАТЕЛЬНЫХ СЛОВ
          // Товар ДОЛЖЕН содержать хотя бы одно обязательное слово (если они указаны)
          if (categoryRules.require && categoryRules.require.length > 0) {
            const hasRequired = categoryRules.require.some(requireWord => {
              const word = requireWord.toLowerCase().trim();
              if (!word) return false;
              
              // Для многословных обязательных фраз (например, "точка доступа") проверяем фразу целиком
              if (word.includes(' ')) {
                return productText.includes(word);
              }
              
              return productText.includes(word);
            });
            if (!hasRequired) {
              return false; // Товар не содержит обязательных слов
            }
          }
          
          // ШАГ 3: ПРОВЕРКА ВКЛЮЧЕНИЙ
          // Товар должен содержать хотя бы одно ключевое слово из списка включений
          if (categoryRules.include && categoryRules.include.length > 0) {
            const hasIncluded = categoryRules.include.some(includeWord => {
              const word = includeWord.toLowerCase().trim();
              if (!word) return false;
              
              // Для многословных включений проверяем фразу целиком
              if (word.includes(' ')) {
                return productText.includes(word);
              }
              
              return productText.includes(word);
            });
            if (!hasIncluded) {
              return false; // Товар не содержит ключевых слов категории
            }
          } else {
            // Если нет включений (например, для категории "other"), 
            // товар подходит только если он прошел проверку исключений
            return true;
          }
          
          // Если все проверки пройдены, товар подходит для категории
          return true;
        });
      }
    }

    return filtered;
  }, [products, filters]);

  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
  }, []);

  const handleResetFilters = () => {
    setFilters({ search: '', category: 'ip-cameras', brand: '' });
  };

  const handleCardClick = (model) => {
    setModalModel(model);
  };

  const handleCloseModal = () => {
    setModalModel(null);
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && modalModel) {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [modalModel]);

  return (
    <>
      <Background />
      <Header onResetFilters={handleResetFilters} onCartToggle={() => setCartOpen(true)} />
      <SmartMarquee products={products} onProductClick={handleCardClick} />
      
      <div className="container">
        <Filters brands={brands} onFilterChange={handleFilterChange} onReset={handleResetFilters} />

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Загрузка товаров...</p>
          </div>
        )}

        {error && (
          <div className="error">
            <p>❌ Ошибка загрузки данных. Попробуйте обновить страницу.</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {filteredProducts.length === 0 ? (
              <div className="no-results">
                <p>😔 Товары не найдены</p>
              </div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map((product, index) => {
                  // Создаем уникальный ключ на основе модели, бренда и индекса
                  const uniqueKey = `${product.model || 'unknown'}-${product.brand || 'no-brand'}-${product.name || index}-${index}`;
                  
                  // Первые 10 товаров загружаются сразу без задержки
                  const isInitial = index < 10;
                  // Остальные товары загружаются с задержкой (по 50ms на каждый)
                  const delay = isInitial ? 0 : (index - 10) * 50;
                  
                  return isInitial ? (
                    <ProductCard 
                      key={uniqueKey} 
                      product={product} 
                      onCardClick={handleCardClick}
                    />
                  ) : (
                    <LazyProductCard
                      key={uniqueKey}
                      product={product}
                      onCardClick={handleCardClick}
                      delay={delay}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <CartPanel isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      <ProductModal isOpen={!!modalModel} model={modalModel} onClose={handleCloseModal} />
      
      {/* Trust Badges */}
      <div className="container">
        <div className="trust-badges">
          <div className="trust-badge">
            <div className="trust-badge-icon">🚚</div>
            <div className="trust-badge-text">Быстрая доставка</div>
            <div className="trust-badge-label">По всему Казахстану</div>
          </div>
          <div className="trust-badge">
            <div className="trust-badge-icon">✅</div>
            <div className="trust-badge-text">Гарантия качества</div>
            <div className="trust-badge-label">Официальная гарантия</div>
          </div>
          <div className="trust-badge">
            <div className="trust-badge-icon">💳</div>
            <div className="trust-badge-text">Удобная оплата</div>
            <div className="trust-badge-label">Наличные и карты</div>
          </div>
          <div className="trust-badge">
            <div className="trust-badge-icon">📞</div>
            <div className="trust-badge-text">Поддержка 24/7</div>
            <div className="trust-badge-label">Всегда на связи</div>
          </div>
        </div>
      </div>
      
      <footer className="footer">
        <div className="container">
          <p>B2B Products API &copy; 2026</p>
        </div>
      </footer>
    </>
  );
}
