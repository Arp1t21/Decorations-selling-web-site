import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct, 
  uploadImage,
  fetchOrders,
  updateOrderStatus,
  categories as defaultCategories, 
  collections as defaultCollections 
} from '../../services/api';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  LogOut, 
  Search, 
  Upload, 
  X, 
  Check, 
  AlertCircle, 
  Eye, 
  Image as ImageIcon,
  ShoppingBag,
  Package,
  RefreshCw
} from 'lucide-react';
import styles from './AdminDashboard.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const initialFormState = {
  name: '',
  price: '',
  category: 'СЕРЬГИ',
  collection: 'БАЗОВАЯ',
  description: '',
  image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop',
  images: [],
  in_stock: true,
  expected_date: '',
  material: '',
  weight: '',
  length: '',
  size: '',
  extra_details: '',
  old_price: '',
  discount_percent: '',
};

const AdminDashboard = () => {
  const { isAuthenticated, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('Все');

  // Orders tab states
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'orders'
  const [ordersList, setOrdersList] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderFilterStatus, setOrderFilterStatus] = useState('Все');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/admin/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts();
      setProductsList(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const data = await fetchOrders(orderFilterStatus === 'Все' ? null : orderFilterStatus);
      setOrdersList(data || []);
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadOrders();
  }, []);

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders();
    }
  }, [activeTab, orderFilterStatus]);

  const handleUpdateOrderStatus = async (orderNumber, newStatus) => {
    try {
      await updateOrderStatus(orderNumber, newStatus);
      setOrdersList((prev) =>
        prev.map((o) => (o.order_number === orderNumber ? { ...o, status: newStatus } : o))
      );
      showNotification(`Статус заказа ${orderNumber} обновлен: ${newStatus}`);
    } catch {
      showNotification('Не удалось изменить статус заказа', 'error');
    }
  };

  const showNotification = (text, type = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setFormData(initialFormState);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setEditingProduct(product);
    const imgs = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
    setFormData({
      name: product.name,
      price: product.price,
      category: product.category,
      collection: product.collection,
      description: product.description || '',
      image: product.image,
      images: imgs,
      in_stock: product.in_stock !== false,
      expected_date: product.expected_date || '',
      material: product.material || '',
      weight: product.weight || '',
      length: product.length || '',
      size: product.size || '',
      extra_details: product.extra_details || '',
      old_price: product.old_price ? String(product.old_price) : '',
      discount_percent: product.discount_percent ? String(product.discount_percent) : '',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const url = await uploadImage(file);
      setFormData((prev) => ({ ...prev, image: url }));
      showNotification('Фотография успешно загружена');
    } catch {
      showNotification('Не удалось загрузить фотографию', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price) {
      showNotification('Пожалуйста, заполните название и стоимость', 'error');
      return;
    }

    try {
      const numPrice = Number(formData.price);
      let numOldPrice = formData.old_price ? Number(formData.old_price) : null;
      let numDiscount = formData.discount_percent ? Number(formData.discount_percent) : null;
      if (numOldPrice && numOldPrice > numPrice && !numDiscount) {
        numDiscount = Math.round(((numOldPrice - numPrice) / numOldPrice) * 100);
      } else if (numDiscount && numDiscount > 0 && !numOldPrice) {
        numOldPrice = Math.round(numPrice / (1 - numDiscount / 100));
      }

      const payload = {
        ...formData,
        price: numPrice,
        material: formData.material?.trim() || null,
        weight: formData.weight?.trim() || null,
        length: formData.length?.trim() || null,
        size: formData.size?.trim() || null,
        extra_details: formData.extra_details?.trim() || null,
        old_price: numOldPrice,
        discount_percent: numDiscount,
      };

      if (editingProduct) {
        // Edit existing product
        await updateProduct(editingProduct.id, payload);
        showNotification(`Товар "${formData.name}" успешно обновлен`);
      } else {
        // Create new product
        await createProduct(payload);
        showNotification(`Новый товар "${formData.name}" успешно добавлен в продажу`);
      }

      handleCloseModal();
      await loadData();
    } catch {
      showNotification('Произошла ошибка при сохранении', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteProduct(id);
      setDeleteConfirmId(null);
      showNotification('Товар успешно удален из магазина');
      await loadData();
    } catch {
      showNotification('Не удалось удалить товар', 'error');
    }
  };

  const filteredProducts = useMemo(() => {
    return productsList.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = filterCategory === 'Все' || p.category === filterCategory;
      return matchesSearch && matchesCat;
    });
  }, [productsList, searchQuery, filterCategory]);

  return (
    <div className={styles.adminPage}>
      {/* Шапка админ-панели */}
      <header className={styles.adminHeader}>
        <div className={styles.headerContainer}>
          <div className={styles.brandGroup}>
            <span className={styles.adminBadge}>АДМИНИСТРАТОР</span>
            <h1 className={styles.headerTitle}>Управление товарами ARU STONE</h1>
          </div>

          <div className={styles.headerActions}>
            <Link to="/" className={styles.viewSiteBtn} target="_blank">
              <Eye size={16} /> Перейти на сайт
            </Link>
            <button onClick={logout} className={styles.logoutBtn} title="Выйти из системы">
              <LogOut size={16} /> Выйти
            </button>
          </div>
        </div>
      </header>

      {/* Переключатель вкладок: Каталог товаров / Заказы покупателей */}
      <div style={{ maxWidth: '1400px', margin: '1.2rem auto 0', padding: '0 2rem', display: 'flex', gap: '0.8rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          style={{
            padding: '0.65rem 1.4rem',
            borderRadius: '6px',
            border: activeTab === 'products' ? '1px solid #B8860B' : '1px solid #ddd',
            background: activeTab === 'products' ? '#B8860B' : '#fff',
            color: activeTab === 'products' ? '#fff' : '#333',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.2s',
          }}
        >
          <Package size={17} />
          <span>Каталог товаров ({productsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '0.65rem 1.4rem',
            borderRadius: '6px',
            border: activeTab === 'orders' ? '1px solid #B8860B' : '1px solid #ddd',
            background: activeTab === 'orders' ? '#B8860B' : '#fff',
            color: activeTab === 'orders' ? '#fff' : '#333',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.2s',
          }}
        >
          <ShoppingBag size={17} />
          <span>Заказы покупателей ({ordersList.length})</span>
        </button>
      </div>

      <main className={styles.mainContent}>
        {activeTab === 'orders' ? (
          <div className={styles.tableCard}>
            <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <h2 className={styles.tableTitle}>
                Поступившие заказы ({ordersList.length})
              </h2>
              <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                <select
                  value={orderFilterStatus}
                  onChange={(e) => setOrderFilterStatus(e.target.value)}
                  className={styles.categorySelect}
                >
                  <option value="Все">Все статусы</option>
                  <option value="pending">Ожидает оплаты (pending)</option>
                  <option value="paid">Оплачен (paid)</option>
                  <option value="shipped">Отправлен (shipped)</option>
                  <option value="cancelled">Отменен (cancelled)</option>
                </select>
                <button
                  type="button"
                  onClick={loadOrders}
                  className={styles.createBtn}
                  style={{ background: '#f5f5f5', color: '#222', border: '1px solid #ccc', padding: '0.45rem 0.85rem' }}
                >
                  <RefreshCw size={14} /> Обновить
                </button>
              </div>
            </div>

            {ordersLoading ? (
              <div className={styles.loadingState}>Загрузка списка заказов...</div>
            ) : ordersList.length === 0 ? (
              <div className={styles.emptyState}>Заказы отсутствуют</div>
            ) : (
              <div className={styles.tableResponsive}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Номер заказа</th>
                      <th>Покупатель</th>
                      <th>Контакты и доставка</th>
                      <th>Состав заказа</th>
                      <th>Сумма</th>
                      <th>Статус заказа</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordersList.map((order) => {
                      let items = [];
                      try {
                        items = JSON.parse(order.items_json || '[]');
                      } catch {
                        items = [];
                      }
                      return (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.order_number}</strong>
                            <div style={{ fontSize: '0.75rem', color: '#888', marginTop: '2px' }}>
                              {order.created_at ? new Date(order.created_at).toLocaleString('ru-RU') : '—'}
                            </div>
                          </td>
                          <td>
                            <strong>{order.customer_name}</strong>
                          </td>
                          <td>
                            <div>📞 {order.customer_phone}</div>
                            {order.customer_email && <div style={{ fontSize: '0.8rem', color: '#666' }}>✉️ {order.customer_email}</div>}
                            {order.delivery_address && <div style={{ fontSize: '0.8rem', color: '#444', marginTop: '2px' }}>📍 {order.delivery_address}</div>}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem' }}>
                              {items.map((it, idx) => (
                                <div key={idx} style={{ marginBottom: '2px' }}>
                                  • {it.name} × {it.quantity} шт. ({formatPrice(it.price)})
                                </div>
                              ))}
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: '#B8860B', fontSize: '1rem' }}>
                              {formatPrice(order.total_amount)}
                            </strong>
                          </td>
                          <td>
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.order_number, e.target.value)}
                              style={{
                                padding: '0.35rem 0.6rem',
                                borderRadius: '4px',
                                fontSize: '0.85rem',
                                fontWeight: '600',
                                border: '1px solid #ccc',
                                cursor: 'pointer',
                                background:
                                  order.status === 'paid'
                                    ? '#e6f7ec'
                                    : order.status === 'shipped'
                                    ? '#e6f0ff'
                                    : order.status === 'cancelled'
                                    ? '#fdf2f2'
                                    : '#fff8e6',
                                color:
                                  order.status === 'paid'
                                    ? '#27ae60'
                                    : order.status === 'shipped'
                                    ? '#2980b9'
                                    : order.status === 'cancelled'
                                    ? '#c0392b'
                                    : '#d35400',
                              }}
                            >
                              <option value="pending">Ожидает оплаты</option>
                              <option value="paid">Оплачен</option>
                              <option value="shipped">Отправлен</option>
                              <option value="cancelled">Отменен</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Панель статистики и фильтров */}
            <div className={styles.toolbar}>
              <div className={styles.searchAndFilter}>
                <div className={styles.searchWrapper}>
                  <Search size={16} className={styles.searchIcon} />
                  <input
                    type="text"
                    placeholder="Поиск по названию изделия..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className={styles.categorySelect}
                >
                  <option value="Все">Все категории</option>
                  {defaultCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <button onClick={handleOpenCreateModal} className={styles.createBtn}>
                <Plus size={18} /> Добавить товар
              </button>
            </div>

            {/* Таблица товаров */}
            <div className={styles.tableCard}>
              <div className={styles.tableHeader}>
                <h2 className={styles.tableTitle}>
                  Каталог украшений ({filteredProducts.length})
                </h2>
              </div>

              {loading ? (
                <div className={styles.loadingState}>Загрузка данных каталога...</div>
              ) : filteredProducts.length === 0 ? (
                <div className={styles.emptyState}>Товары не найдены</div>
              ) : (
                <div className={styles.tableResponsive}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Фото</th>
                        <th>Название изделия</th>
                        <th>Категория</th>
                        <th>Коллекция</th>
                        <th>Стоимость</th>
                        <th>Наличие</th>
                        <th className={styles.actionsCol}>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => (
                        <tr key={product.id}>
                          <td className={styles.thumbCol}>
                            <img 
                              src={product.image} 
                              alt={product.name} 
                              className={styles.thumbImage} 
                            />
                          </td>
                          <td className={styles.nameCol}>
                            <strong>{product.name}</strong>
                            {product.material && (
                              <div className={styles.tableMaterialTag}>{product.material}</div>
                            )}
                            {product.description && (
                              <p className={styles.shortDesc}>{product.description}</p>
                            )}
                          </td>
                          <td>
                            <span className={styles.categoryBadge}>{product.category}</span>
                          </td>
                          <td>{product.collection}</td>
                          <td className={styles.priceCol}>
                            <div className={styles.tablePriceBlock}>
                              <span className={product.old_price && product.old_price > product.price ? styles.tablePriceDiscount : ''}>
                                {formatPrice(product.price)}
                              </span>
                              {product.old_price && product.old_price > product.price && (
                                <div className={styles.tableOldPriceLine}>
                                  <span className={styles.tableOldPrice}>{formatPrice(product.old_price)}</span>
                                  <span className={styles.tableDiscountBadge}>
                                    -{product.discount_percent || Math.round((1 - product.price / product.old_price) * 100)}%
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className={product.in_stock !== false ? styles.stockIn : styles.stockOut}>
                              {product.in_stock !== false 
                                ? 'В наличии' 
                                : (product.expected_date ? `Ожидается: ${product.expected_date}` : 'Под заказ')}
                            </span>
                          </td>
                          <td className={styles.actionsCol}>
                            <div className={styles.actionButtons}>
                              <button
                                onClick={() => handleOpenEditModal(product)}
                                className={styles.editBtn}
                                title="Редактировать параметры"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(product.id)}
                                className={styles.deleteBtn}
                                title="Удалить товар"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Модальное окно создания / редактирования */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={handleCloseModal}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {editingProduct ? 'Редактировать параметры товара' : 'Добавить новый товар в продажу'}
              </h3>
              <button onClick={handleCloseModal} className={styles.modalCloseBtn}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Название изделия *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Например: Серьги с малахитом"
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Стоимость (₸) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="25000"
                    className={styles.formInput}
                  />
                </div>
              </div>

              {/* Скидка на товар */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Старая цена до скидки (₸) <span className={styles.optionalHint}>(необязательно)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.old_price}
                    onChange={(e) => {
                      const val = e.target.value;
                      const updated = { ...formData, old_price: val };
                      if (val && formData.price && Number(val) > Number(formData.price)) {
                        updated.discount_percent = String(Math.round(((Number(val) - Number(formData.price)) / Number(val)) * 100));
                      }
                      setFormData(updated);
                    }}
                    placeholder="Например: 32000"
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Скидка (%) <span className={styles.optionalHint}>(необязательно)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={formData.discount_percent}
                    onChange={(e) => {
                      const val = e.target.value;
                      const updated = { ...formData, discount_percent: val };
                      if (val && formData.price && Number(val) > 0 && Number(val) < 100) {
                        updated.old_price = String(Math.round(Number(formData.price) / (1 - Number(val) / 100)));
                      }
                      setFormData(updated);
                    }}
                    placeholder="Например: 20"
                    className={styles.formInput}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Категория</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={styles.formSelect}
                  >
                    {defaultCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Коллекция</label>
                  <select
                    value={formData.collection}
                    onChange={(e) => setFormData({ ...formData, collection: e.target.value })}
                    className={styles.formSelect}
                  >
                    {defaultCollections.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Характеристики украшения (необязательно к заполнению) */}
              <div className={styles.sectionSubtitle}>
                Характеристики изделия <span className={styles.optionalHint}>(необязательно)</span>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Материал</label>
                  <input
                    type="text"
                    value={formData.material}
                    onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                    placeholder="Напр.: Малахит, позолота 18K"
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Вес</label>
                  <input
                    type="text"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    placeholder="Напр.: 14.5 г"
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Длина</label>
                  <input
                    type="text"
                    value={formData.length}
                    onChange={(e) => setFormData({ ...formData, length: e.target.value })}
                    placeholder="Напр.: 45 см (+5 см)"
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Размер</label>
                  <input
                    type="text"
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder="Напр.: 17.5 или Универсальный"
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Другое / Дополнительно</label>
                <input
                  type="text"
                  value={formData.extra_details}
                  onChange={(e) => setFormData({ ...formData, extra_details: e.target.value })}
                  placeholder="Напр.: Замок: карабин с фирменной гравировкой"
                  className={styles.formInput}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Описание изделия</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Материалы, свойства камней, особенности ручной работы..."
                  className={styles.formTextarea}
                />
              </div>

              {/* Управление фотографией */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Фотография товара</label>
                <div className={styles.imageControl}>
                  {formData.image && (
                    <img 
                      src={formData.image} 
                      alt="Превью" 
                      className={styles.previewImage} 
                    />
                  )}
                  <div className={styles.uploadInputs}>
                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="Ссылка на изображение (URL)"
                      className={styles.formInput}
                    />
                    <label className={styles.fileUploadLabel}>
                      <Upload size={16} />
                      <span>{uploadingImage ? 'Загрузка фото...' : 'Загрузить файл с компьютера'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className={styles.hiddenFileInput}
                        disabled={uploadingImage}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.checkboxGroup}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={formData.in_stock}
                    onChange={(e) => setFormData({ ...formData, in_stock: e.target.checked })}
                  />
                  <span>Товар доступен к покупке (в наличии)</span>
                </label>
              </div>

              {!formData.in_stock && (
                <div className={styles.formGroup} style={{ marginTop: '0.8rem' }}>
                  <label className={styles.formLabel}>Ожидаемая дата появления в наличии</label>
                  <input
                    type="date"
                    value={formData.expected_date || ''}
                    onChange={(e) => setFormData({ ...formData, expected_date: e.target.value })}
                    className={styles.formInput}
                  />
                  <small style={{ color: '#888', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                    Эта дата будет отображаться в специальном лейбле для покупателей
                  </small>
                </div>
              )}

              <div className={styles.modalFooter}>
                <button type="button" onClick={handleCloseModal} className={styles.cancelBtn}>
                  Отмена
                </button>
                <button type="submit" className={styles.saveBtn}>
                  {editingProduct ? 'Сохранить изменения' : 'Добавить в каталог'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно подтверждения удаления */}
      {deleteConfirmId && (
        <div className={styles.modalOverlay} onClick={() => setDeleteConfirmId(null)}>
          <div className={styles.confirmModal} onClick={(e) => e.stopPropagation()}>
            <AlertCircle size={44} className={styles.confirmIcon} />
            <h3 className={styles.confirmTitle}>Удалить данный товар?</h3>
            <p className={styles.confirmText}>
              Изделие будет навсегда удалено из каталога магазина и базы данных.
            </p>
            <div className={styles.confirmActions}>
              <button 
                onClick={() => setDeleteConfirmId(null)} 
                className={styles.cancelBtn}
              >
                Отмена
              </button>
              <button 
                onClick={() => handleDelete(deleteConfirmId)} 
                className={styles.confirmDeleteBtn}
              >
                Да, удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
