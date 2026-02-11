import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import Background from '../components/Background';

const TABS = [
  { id: 'dashboard', label: 'Дашборд', icon: '📊' },
  { id: 'prices', label: 'Цены и скидки', icon: '💰' },
  { id: 'parser', label: 'Парсер изображений', icon: '🖼️' },
  { id: 'portal', label: 'Портал', icon: '🔍' },
];

// Базовый URL API: бэкенд (FastAPI). В dev при proxy оставить пусто; если 404 — задать VITE_API_ORIGIN=http://localhost:8000
const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_ORIGIN) || '';

function api(path, options = {}) {
  const url = path.startsWith('/') ? `${API_BASE}${path}` : `${API_BASE}/api/${path}`;
  return fetch(url, options).then(r => {
    if (!r.ok) return r.json().then(d => { throw new Error(d.detail || r.statusText); });
    return r.json().catch(() => ({}));
  });
}

export default function Admin() {
  const [tab, setTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, withPrice: 0, withoutPrice: 0 });
  const [tabAnimating, setTabAnimating] = useState(false);

  // Prices state
  const [pricesConfig, setPricesConfig] = useState(null);
  const [pricesLoading, setPricesLoading] = useState(false);
  const [searchModel, setSearchModel] = useState('');
  const [price, setPrice] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [globalDiscount, setGlobalDiscount] = useState('');
  const [newModelDiscount, setNewModelDiscount] = useState({ model: '', discount: '' });
  const [newBrandDiscount, setNewBrandDiscount] = useState({ brand: '', discount: '' });
  const [newCustomPrice, setNewCustomPrice] = useState({ model: '', price: '' });
  const [priceMessage, setPriceMessage] = useState(null);

  // Parser state
  const [parserStatus, setParserStatus] = useState(null);
  const [parserStats, setParserStats] = useState(null);
  const [parserAction, setParserAction] = useState(null);

  // Portal parser (cannon) state
  const [portalParserStatus, setPortalParserStatus] = useState(null);
  const [portalParserLogs, setPortalParserLogs] = useState([]);
  const portalLogPreRef = useRef(null);

  // Portal state
  const [portalMismatch, setPortalMismatch] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api('/products');
      const list = data.products || [];
      setProducts(list);
      const withPrice = list.filter(p => p.final_price != null && p.final_price > 0).length;
      setStats({ total: list.length, withPrice, withoutPrice: list.length - withPrice });
    } catch (err) {
      console.error('Ошибка загрузки:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPrices = useCallback(async () => {
    setPricesLoading(true);
    try {
      const data = await api('/api/admin/prices');
      setPricesConfig(data);
      setGlobalDiscount(data.global_discount != null ? String(data.global_discount) : '');
    } catch (err) {
      setPriceMessage({ type: 'error', text: err.message });
    } finally {
      setPricesLoading(false);
    }
  }, []);

  const loadParserStatus = useCallback(async () => {
    try {
      const data = await api('/api/parse-images/status');
      setParserStatus(data);
    } catch (err) {
      setParserStatus({ error: err.message });
    }
  }, []);

  const loadParserStats = useCallback(async () => {
    try {
      const data = await api('/api/parse-images/stats');
      setParserStats(data);
    } catch (err) {
      setParserStats({ error: err.message });
    }
  }, []);

  const loadPortalMismatch = useCallback(async () => {
    setPortalLoading(true);
    try {
      const data = await api('/api/admin/portal-mismatch');
      setPortalMismatch(data);
    } catch (err) {
      setPortalMismatch({ error: err.message });
    } finally {
      setPortalLoading(false);
    }
  }, []);

  const loadPortalParserStatus = useCallback(async () => {
    try {
      const data = await api('/api/portal-parser/status');
      setPortalParserStatus(data);
      return data;
    } catch (err) {
      setPortalParserStatus({ running: false, error: err.message });
      return null;
    }
  }, []);

  const loadPortalParserLogs = useCallback(async () => {
    try {
      const data = await api('/api/portal-parser/logs?limit=300');
      setPortalParserLogs(data.lines || []);
    } catch {
      setPortalParserLogs([]);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);
  useEffect(() => { if (tab === 'prices') loadPrices(); }, [tab, loadPrices]);
  useEffect(() => { if (tab === 'parser') { loadParserStatus(); loadParserStats(); loadPortalParserStatus(); loadPortalParserLogs(); } }, [tab, loadParserStatus, loadParserStats, loadPortalParserStatus, loadPortalParserLogs]);

  // Polling статуса и логов парсера портала, когда он запущен и открыта вкладка «Парсер»
  useEffect(() => {
    if (tab !== 'parser' || !portalParserStatus?.running) return;
    let ignore = false;
    const interval = setInterval(async () => {
      if (ignore) return;
      const status = await loadPortalParserStatus();
      if (ignore || !status?.running) return;
      loadPortalParserLogs();
    }, 2000);
    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, [tab, portalParserStatus?.running, loadPortalParserStatus, loadPortalParserLogs]);

  useEffect(() => {
    if (portalLogPreRef.current && portalParserLogs.length)
      portalLogPreRef.current.scrollTop = portalLogPreRef.current.scrollHeight;
  }, [portalParserLogs]);

  const handleTabChange = (newTab) => {
    if (newTab === tab) return;
    setTabAnimating(true);
    setTimeout(() => {
      setTab(newTab);
      setTabAnimating(false);
    }, 150);
  };

  const showPriceMsg = (type, text) => {
    setPriceMessage({ type, text });
    setTimeout(() => setPriceMessage(null), 4000);
  };

  const handleSearch = async () => {
    if (!searchModel.trim()) { alert('Введите модель'); return; }
    try {
      const product = await api(`/products/${encodeURIComponent(searchModel)}`);
      setSelectedProduct(product);
      setPrice(product.final_price != null ? String(product.final_price) : '');
    } catch {
      alert('Товар не найден');
      setSelectedProduct(null);
    }
  };

  const handleUpdatePrice = async () => {
    if (!selectedProduct || !price.trim()) { alert('Введите цену'); return; }
    const priceValue = parseFloat(price);
    if (isNaN(priceValue) || priceValue < 0) { alert('Некорректная цена'); return; }
    try {
      await api('/api/admin/prices/custom-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedProduct.model, price: priceValue }),
      });
      showPriceMsg('success', 'Кастомная цена установлена');
      setSelectedProduct({ ...selectedProduct, final_price: priceValue });
      loadProducts();
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const handleDeletePrice = async () => {
    if (!selectedProduct) return;
    if (!confirm('Удалить кастомную цену для этого товара?')) return;
    try {
      await api(`/api/admin/prices/custom-price/${encodeURIComponent(selectedProduct.model)}`, { method: 'DELETE' });
      showPriceMsg('success', 'Цена удалена');
      setSelectedProduct({ ...selectedProduct, final_price: null });
      loadProducts();
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const saveGlobalDiscount = async () => {
    const v = parseFloat(globalDiscount);
    if (isNaN(v) || v < 0 || v > 100) { showPriceMsg('error', 'Скидка 0–100%'); return; }
    try {
      await api('/api/admin/prices/global-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discount: v }),
      });
      showPriceMsg('success', `Глобальная скидка: ${v}%`);
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const addModelDiscount = async () => {
    const model = (newModelDiscount.model || '').trim();
    const v = parseFloat(newModelDiscount.discount);
    if (!model || isNaN(v) || v < 0 || v > 100) { showPriceMsg('error', 'Модель и скидка 0–100%'); return; }
    try {
      await api('/api/admin/prices/model-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, discount: v }),
      });
      showPriceMsg('success', `Скидка для ${model}: ${v}%`);
      setNewModelDiscount({ model: '', discount: '' });
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const removeModelDiscount = async (model) => {
    try {
      await api(`/api/admin/prices/model-discount/${encodeURIComponent(model)}`, { method: 'DELETE' });
      showPriceMsg('success', `Скидка для ${model} удалена`);
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const addBrandDiscount = async () => {
    const brand = (newBrandDiscount.brand || '').trim();
    const v = parseFloat(newBrandDiscount.discount);
    if (!brand || isNaN(v) || v < 0 || v > 100) { showPriceMsg('error', 'Бренд и скидка 0–100%'); return; }
    try {
      await api('/api/admin/prices/brand-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand, discount: v }),
      });
      showPriceMsg('success', `Скидка для бренда ${brand}: ${v}%`);
      setNewBrandDiscount({ brand: '', discount: '' });
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const removeBrandDiscount = async (brand) => {
    try {
      await api(`/api/admin/prices/brand-discount/${encodeURIComponent(brand)}`, { method: 'DELETE' });
      showPriceMsg('success', `Скидка для бренда ${brand} удалена`);
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const addCustomPrice = async () => {
    const model = (newCustomPrice.model || '').trim();
    const v = parseFloat(newCustomPrice.price);
    if (!model || isNaN(v) || v < 0) { showPriceMsg('error', 'Модель и цена ≥ 0'); return; }
    try {
      await api('/api/admin/prices/custom-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, price: v }),
      });
      showPriceMsg('success', `Кастомная цена для ${model}: ${v} ₸`);
      setNewCustomPrice({ model: '', price: '' });
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const removeCustomPrice = async (model) => {
    try {
      await api(`/api/admin/prices/custom-price/${encodeURIComponent(model)}`, { method: 'DELETE' });
      showPriceMsg('success', `Кастомная цена для ${model} удалена`);
      loadPrices();
    } catch (err) {
      showPriceMsg('error', err.message);
    }
  };

  const startParser = async () => {
    setParserAction('start');
    try {
      await api('/api/parse-images/start?max_pages=5', { method: 'POST' });
      showPriceMsg('success', 'Парсинг изображений запущен');
      loadParserStatus();
      loadParserStats();
    } catch (err) {
      showPriceMsg('error', err.message);
    } finally {
      setParserAction(null);
    }
  };

  const startPortalParser = async () => {
    setParserAction('portal');
    try {
      await api('/api/portal-parser/start?start_page=1&end_page=116', { method: 'POST' });
      showPriceMsg('success', 'Парсер portal_parser_cannon запущен');
      loadPortalParserStatus();
      loadPortalParserLogs();
      setTimeout(() => {
        loadParserStatus();
        loadParserStats();
      }, 2000);
    } catch (err) {
      showPriceMsg('error', err.message);
    } finally {
      setParserAction(null);
    }
  };

  const stopPortalParser = async () => {
    if (!portalParserStatus?.running) return;
    if (!confirm('Остановить парсер портала?')) return;
    setParserAction('stop');
    try {
      await api('/api/portal-parser/stop', { method: 'POST' });
      showPriceMsg('success', 'Парсер остановлен');
      loadPortalParserStatus();
      loadPortalParserLogs();
    } catch (err) {
      showPriceMsg('error', err.message);
    } finally {
      setParserAction(null);
    }
  };

  const startPortalParserMissing = async () => {
    if (!portalMismatch?.missing_count) return;
    setParserAction('missing');
    try {
      const res = await api('/api/portal-parser/start-missing', { method: 'POST' });
      showPriceMsg('success', res.message || `Парсер запущен для ${res.count || 0} папок`);
      loadPortalParserStatus();
      loadPortalParserLogs();
      loadPortalMismatch();
    } catch (err) {
      showPriceMsg('error', err.message);
    } finally {
      setParserAction(null);
    }
  };

  const clearParserCache = async () => {
    if (!confirm('Очистить кэш парсера? При следующем запуске парсер начнёт с начала.')) return;
    setParserAction('clear');
    try {
      const res = await api('/api/parse-images/clear-cache', { method: 'POST' });
      showPriceMsg('success', res.message || 'Кэш очищен');
      loadParserStatus();
      loadParserStats();
    } catch (err) {
      showPriceMsg('error', err.message);
    } finally {
      setParserAction(null);
    }
  };

  const modelDiscounts = pricesConfig?.model_discounts || {};
  const brandDiscounts = pricesConfig?.brand_discounts || {};
  const customPrices = pricesConfig?.custom_prices || {};
  const withoutPrice = products.filter(p => !p.final_price || p.final_price <= 0).slice(0, 50);

  return (
    <>
      <Background />
      <div className="admin-container">
        <div className="container">
          <h1 className="admin-title">Админ-панель</h1>

          <div className="admin-tabs">
            {TABS.map(t => (
              <button
                key={t.id}
                className={`admin-tab ${tab === t.id ? 'active' : ''}`}
                onClick={() => handleTabChange(t.id)}
              >
                <span className="admin-tab-icon">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {priceMessage && (
            <div className={`admin-message admin-message-${priceMessage.type} fade-in`}>
              {priceMessage.text}
            </div>
          )}

          <div className={`admin-content ${tabAnimating ? 'fade-out' : 'fade-in'}`}>
            {tab === 'dashboard' && (
              <div className="admin-dashboard">
                <div className="admin-stats">
                  <div className="stat-card fade-in" style={{ animationDelay: '0.1s' }}>
                    <div className="stat-label">Всего товаров</div>
                    <div className="stat-value">{stats.total}</div>
                  </div>
                  <div className="stat-card fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="stat-label">С ценой</div>
                    <div className="stat-value">{stats.withPrice}</div>
                  </div>
                  <div className="stat-card fade-in" style={{ animationDelay: '0.3s' }}>
                    <div className="stat-label">Без цены</div>
                    <div className="stat-value">{stats.withoutPrice}</div>
                  </div>
                </div>
                <div className="admin-dashboard-hint fade-in" style={{ animationDelay: '0.4s' }}>
                  <p>Перейдите в «Цены и скидки» для настройки скидок и кастомных цен, в «Парсер изображений» — для загрузки картинок, в «Портал» — просмотр товаров без папки в portal_export.</p>
                </div>
              </div>
            )}

            {tab === 'prices' && (
              <div className="admin-prices">
                {pricesLoading ? (
                  <div className="loading">
                    <div className="spinner"></div>
                    <p>Загрузка настроек...</p>
                  </div>
                ) : (
                  <>
                    <section className="admin-section fade-in">
                      <h2>Глобальная скидка (%)</h2>
                      <div className="form-row">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={globalDiscount}
                          onChange={e => setGlobalDiscount(e.target.value)}
                          placeholder="0"
                          className="admin-input"
                        />
                        <button className="btn-action btn-primary" onClick={saveGlobalDiscount}>Сохранить</button>
                      </div>
                    </section>

                    <section className="admin-section fade-in">
                      <h2>Скидки по моделям</h2>
                      <div className="form-row">
                        <input
                          placeholder="Модель"
                          value={newModelDiscount.model}
                          onChange={e => setNewModelDiscount(prev => ({ ...prev, model: e.target.value }))}
                          className="admin-input"
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          placeholder="%"
                          value={newModelDiscount.discount}
                          onChange={e => setNewModelDiscount(prev => ({ ...prev, discount: e.target.value }))}
                          className="admin-input"
                        />
                        <button className="btn-action btn-success" onClick={addModelDiscount}>Добавить</button>
                      </div>
                      <ul className="admin-list">
                        {Object.entries(modelDiscounts).map(([m, d]) => (
                          <li key={m} className="list-item fade-in">
                            <span>{m}: {d}%</span>
                            <button type="button" className="btn-action btn-secondary danger btn-sm" onClick={() => removeModelDiscount(m)}>Удалить</button>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="admin-section fade-in">
                      <h2>Скидки по брендам</h2>
                      <div className="form-row">
                        <input
                          placeholder="Бренд"
                          value={newBrandDiscount.brand}
                          onChange={e => setNewBrandDiscount(prev => ({ ...prev, brand: e.target.value }))}
                          className="admin-input"
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          placeholder="%"
                          value={newBrandDiscount.discount}
                          onChange={e => setNewBrandDiscount(prev => ({ ...prev, discount: e.target.value }))}
                          className="admin-input"
                        />
                        <button className="btn-action btn-success" onClick={addBrandDiscount}>Добавить</button>
                      </div>
                      <ul className="admin-list">
                        {Object.entries(brandDiscounts).map(([b, d]) => (
                          <li key={b} className="list-item fade-in">
                            <span>{b}: {d}%</span>
                            <button type="button" className="btn-action btn-secondary danger btn-sm" onClick={() => removeBrandDiscount(b)}>Удалить</button>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="admin-section fade-in">
                      <h2>Кастомные цены (фикс. цена за модель)</h2>
                      <div className="form-row">
                        <input
                          placeholder="Модель"
                          value={newCustomPrice.model}
                          onChange={e => setNewCustomPrice(prev => ({ ...prev, model: e.target.value }))}
                          className="admin-input"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Цена ₸"
                          value={newCustomPrice.price}
                          onChange={e => setNewCustomPrice(prev => ({ ...prev, price: e.target.value }))}
                          className="admin-input"
                        />
                        <button className="btn-action btn-success" onClick={addCustomPrice}>Добавить</button>
                      </div>
                      <ul className="admin-list">
                        {Object.entries(customPrices).map(([m, p]) => (
                          <li key={m} className="list-item fade-in">
                            <span>{m}: {p} ₸</span>
                            <button type="button" className="btn-action btn-secondary danger btn-sm" onClick={() => removeCustomPrice(m)}>Удалить</button>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="admin-section fade-in">
                      <h2>Поиск и кастомная цена по модели</h2>
                      <div className="form-row">
                        <input
                          placeholder="Модель товара"
                          value={searchModel}
                          onChange={e => setSearchModel(e.target.value)}
                          onKeyPress={e => e.key === 'Enter' && handleSearch()}
                          className="admin-input"
                        />
                        <button className="btn-action btn-primary" onClick={handleSearch}>Найти</button>
                      </div>
                      {selectedProduct && (
                        <div className="product-info fade-in">
                          <h3>{selectedProduct.name || selectedProduct.model}</h3>
                          <p><strong>Модель:</strong> {selectedProduct.model} <strong>Бренд:</strong> {selectedProduct.brand || '—'}</p>
                          <p><strong>Текущая цена:</strong> {selectedProduct.final_price != null ? `${selectedProduct.final_price} ₸` : 'не установлена'}</p>
                          <div className="form-row">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="Цена ₸"
                              value={price}
                              onChange={e => setPrice(e.target.value)}
                              className="admin-input"
                            />
                            <button className="btn-action btn-success" onClick={handleUpdatePrice}>Установить цену</button>
                            <button type="button" className="btn-action btn-secondary danger" onClick={handleDeletePrice}>Удалить цену</button>
                          </div>
                        </div>
                      )}
                    </section>

                    <section className="admin-section fade-in">
                      <h2>Товары без цены (первые 50)</h2>
                      {loading ? (
                        <div className="loading">
                          <div className="spinner"></div>
                          <p>Загрузка...</p>
                        </div>
                      ) : (
                        <div className="product-list">
                          {withoutPrice.map((p, idx) => (
                            <div key={p.model} className="list-item fade-in" style={{ animationDelay: `${idx * 0.02}s` }}>
                              <div>
                                <strong>{p.name || p.model}</strong>
                                <div className="list-item-meta">{p.model} {p.brand && `• ${p.brand}`}</div>
                              </div>
                              <button className="btn-action btn-primary" onClick={() => { setSearchModel(p.model); setSelectedProduct(p); setPrice(''); }}>Установить цену</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </>
                )}
              </div>
            )}

            {tab === 'parser' && (
              <div className="admin-parser">
                <section className="admin-section fade-in">
                  <h2>Парсер портала (portal_parser_cannon)</h2>
                  {portalParserStatus?.error ? (
                    <p className="admin-error">{portalParserStatus.error}</p>
                  ) : portalParserStatus == null ? (
                    <div className="loading"><div className="spinner"></div><p>Загрузка статуса...</p></div>
                  ) : (
                    <>
                      <div className="admin-portal-parser-status">
                        <span className={`admin-portal-parser-badge ${portalParserStatus.running ? 'running' : 'stopped'}`}>
                          {portalParserStatus.running ? 'Работает' : 'Остановлен'}
                        </span>
                        {portalParserStatus?.started_at && (
                          <span className="admin-portal-parser-time">
                            Запущен: {new Date(portalParserStatus.started_at).toLocaleString('ru')}
                          </span>
                        )}
                        <div className="form-actions" style={{ marginTop: 8 }}>
                          <button
                            className="btn-action btn-primary"
                            onClick={startPortalParser}
                            disabled={parserAction === 'portal' || portalParserStatus?.running}
                          >
                            {parserAction === 'portal' ? 'Запуск...' : 'Запустить'}
                          </button>
                          <button
                            className="btn-action btn-secondary danger"
                            onClick={stopPortalParser}
                            disabled={!portalParserStatus?.running || parserAction === 'stop'}
                          >
                            {parserAction === 'stop' ? 'Остановка...' : 'Остановить парсер'}
                          </button>
                        </div>
                      </div>
                      <div className="admin-portal-parser-logs">
                        <h3>Лог действий</h3>
                        <pre className="admin-log-view" ref={portalLogPreRef}>
                          {portalParserLogs.length ? portalParserLogs.join('\n') : 'Нет записей. Запустите парсер.'}
                        </pre>
                      </div>
                    </>
                  )}
                </section>
                <section className="admin-section fade-in">
                  <h2>Статус парсера изображений</h2>
                  {parserStatus?.error ? (
                    <p className="admin-error">{parserStatus.error}</p>
                  ) : parserStatus ? (
                    <ul className="admin-status-list">
                      <li>Включён: {parserStatus.enabled ? 'да' : 'нет'}</li>
                      <li>Запущен: {parserStatus.running ? 'да' : 'нет'}</li>
                      <li>Последний запуск: {parserStatus.last_run || '—'}</li>
                      <li>Макс. страниц: {parserStatus.max_pages ?? '—'}</li>
                    </ul>
                  ) : (
                    <div className="loading">
                      <div className="spinner"></div>
                      <p>Загрузка...</p>
                    </div>
                  )}
                </section>
                <section className="admin-section fade-in">
                  <h2>Действия</h2>
                  <div className="form-actions">
                    <button className="btn-action btn-success" onClick={startParser} disabled={parserAction === 'start'}>
                      {parserAction === 'start' ? 'Запуск...' : 'Запустить парсинг изображений (5 страниц)'}
                    </button>
                    <button className="btn-action btn-primary" onClick={startPortalParser} disabled={parserAction === 'portal'}>
                      {parserAction === 'portal' ? 'Запуск...' : 'Запустить portal_parser_cannon'}
                    </button>
                    <button className="btn-action btn-secondary danger" onClick={clearParserCache} disabled={parserAction === 'clear'}>
                      {parserAction === 'clear' ? 'Очистка...' : 'Очистить кэш парсера'}
                    </button>
                  </div>
                </section>
                <section className="admin-section fade-in">
                  <h2>Статистика изображений</h2>
                  {parserStats?.error ? (
                    <p className="admin-error">{parserStats.error}</p>
                  ) : parserStats ? (
                    <ul className="admin-status-list">
                      <li>Товаров с изображениями: {parserStats.total_products ?? 0}</li>
                      <li>Всего изображений: {parserStats.total_images ?? 0}</li>
                    </ul>
                  ) : (
                    <div className="loading">
                      <div className="spinner"></div>
                      <p>Загрузка...</p>
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'portal' && (
              <div className="admin-portal">
                <section className="admin-section fade-in">
                  <h2>Товары без папки в portal_export</h2>
                  {portalLoading ? (
                    <div className="loading">
                      <div className="spinner"></div>
                      <p>Загрузка...</p>
                    </div>
                  ) : portalMismatch?.error ? (
                    <p className="admin-error">{portalMismatch.error}</p>
                  ) : portalMismatch ? (
                    <>
                      <p>Всего товаров в B2B: {portalMismatch.total_products}. Без папки: {portalMismatch.missing_count}.</p>
                      <div className="form-actions" style={{ marginBottom: 16 }}>
                        <button
                          className="btn-action btn-success"
                          onClick={startPortalParserMissing}
                          disabled={!portalMismatch.missing_count || parserAction === 'missing'}
                        >
                          {parserAction === 'missing' ? 'Запуск...' : 'Запустить парсер для недостающих папок'}
                        </button>
                      </div>
                      {!portalMismatch.missing_count && (
                        <p className="admin-hint">Недостающих папок нет. Парсер ищет наименования в каталоге портала и создаёт папки в portal_export.</p>
                      )}
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Модель</th>
                              <th>Название</th>
                              <th>Бренд</th>
                              <th>Ожидаемая папка</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(portalMismatch.missing || []).map((row, i) => (
                              <tr key={row.model + i} className="fade-in" style={{ animationDelay: `${i * 0.01}s` }}>
                                <td>{row.model}</td>
                                <td>{row.name}</td>
                                <td>{row.brand}</td>
                                <td><code>{row.expected_folder || row.clean_id || '—'}</code></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : null}
                </section>
              </div>
            )}
          </div>

          <div className="admin-footer">
            <Link to="/" className="btn-action btn-secondary">← Вернуться в каталог</Link>
          </div>
        </div>
      </div>
    </>
  );
}
