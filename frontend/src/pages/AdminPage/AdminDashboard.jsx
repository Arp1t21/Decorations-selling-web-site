import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ExternalLink,
  LogOut,
  X,
  Check,
  AlertCircle,
  Upload,
  ChevronLeft,
  ChevronRight,
  Star,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
} from 'lucide-react';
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
  collections as defaultCollections,
  hiddenCategories,
} from '../../services/api';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import {
  formatPrice,
  formatExpectedDate,
  formatDateTime,
  ORDER_STATUS_META,
} from '../../utils/format';
import styles from './AdminDashboard.module.css';
import NotificationsPanel from './NotificationsPanel';

const EMPTY_FORM = {
  name: '',
  price: '',
  old_price: '',
  discount_percent: '',
  category: 'СЕРЬГИ',
  collection: 'БАЗОВАЯ',
  description: '',
  material: '',
  weight: '',
  length: '',
  size: '',
  extra_details: '',
  in_stock: true,
  expected_date: '',
  images: [],
};

const ORDER_FILTER_OPTIONS = [
  { key: 'all', label: 'Все' },
  { key: 'pending', label: 'Ожидают' },
  { key: 'paid', label: 'Оплачены' },
  { key: 'shipped', label: 'Отправлены' },
  { key: 'cancelled', label: 'Отменены' },
];

function parseOrderItems(itemsJson) {
  if (!itemsJson) return [];
  try {
    const parsed = JSON.parse(itemsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminDashboard() {
  const { user, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('products');
  const [productsList, setProductsList] = useState([]);
  const [ordersList, setOrdersList] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Все');
  const [stockFilter, setStockFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [updatingOrderNumber, setUpdatingOrderNumber] = useState(null);

  // Studio feedback toast/banner
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Product modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const fileInputRef = useRef(null);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = 'Студия управления — Aru Stone';
    return () => {
      document.title = 'Украшения ручной работы в Астане — Aru Stone';
    };
  }, []);

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/admin/login', { replace: true });
    }
  }, [loading, isAdmin, navigate]);

  const notify = useCallback((type, text) => {
    setStatusMessage({ type, text });
    if (type === 'success') {
      setTimeout(() => {
        setStatusMessage((prev) => (prev.text === text ? { type: '', text: '' } : prev));
      }, 4500);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await fetchOrders();
      setOrdersList(Array.isArray(data) ? data : []);
    } catch (err) {
      notify('error', err.message || 'Не удалось загрузить заказы');
    } finally {
      setOrdersLoading(false);
    }
  }, [notify]);

  const loadAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [prods, ords] = await Promise.all([fetchProducts(), fetchOrders()]);
      setProductsList(Array.isArray(prods) ? prods : []);
      setOrdersList(Array.isArray(ords) ? ords : []);
    } catch (err) {
      notify('error', err.message || 'Ошибка загрузки данных студии');
    } finally {
      setDataLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (isAdmin) {
      loadAllData();
    }
  }, [isAdmin, loadAllData]);

  // Derived metrics
  const summary = useMemo(() => {
    const totalProducts = productsList.length;
    const outOfStockCount = productsList.filter((p) => p.in_stock === false).length;
    const totalOrders = ordersList.length;
    const confirmedRevenue = ordersList
      .filter((o) => o.status === 'paid' || o.status === 'shipped')
      .reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
    const pendingOrders = ordersList.filter((o) => o.status === 'pending').length;

    return {
      totalProducts,
      outOfStockCount,
      totalOrders,
      confirmedRevenue,
      pendingOrders,
    };
  }, [productsList, ordersList]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return productsList.filter((p) => {
      if (categoryFilter !== 'Все') {
        if (categoryFilter === 'СКИДКИ') {
          const discounted =
            p.category === 'СКИДКИ' ||
            (p.old_price && p.old_price > p.price) ||
            (p.discount_percent && p.discount_percent > 0);
          if (!discounted) return false;
        } else if (p.category !== categoryFilter) {
          return false;
        }
      }
      if (stockFilter === 'in_stock' && p.in_stock === false) return false;
      if (stockFilter === 'out_of_stock' && p.in_stock !== false) return false;

      if (q) {
        const hay = [p.name, p.collection, p.material, p.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [productsList, productSearch, categoryFilter, stockFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return ordersList.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          order.order_number,
          order.customer_name,
          order.customer_phone,
          order.customer_email,
          order.delivery_address,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ordersList, orderStatusFilter, orderSearch]);

  // Скрытые с витрины разделы (например, КАФФЫ) остаются в админке,
  // чтобы старые товары можно было найти, перенести или удалить.
  const editableCategories = useMemo(
    () => [...defaultCategories, ...hiddenCategories].filter((c) => c !== 'Все'),
    []
  );

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setImageUrlDraft('');
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    const imgs =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : [];
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      price: product.price ? String(product.price) : '',
      old_price: product.old_price ? String(product.old_price) : '',
      discount_percent: product.discount_percent ? String(product.discount_percent) : '',
      category: product.category || 'СЕРЬГИ',
      collection: product.collection || 'БАЗОВАЯ',
      description: product.description || '',
      material: product.material || '',
      weight: product.weight || '',
      length: product.length || '',
      size: product.size || '',
      extra_details: product.extra_details || '',
      in_stock: product.in_stock ?? true,
      expected_date: product.expected_date || '',
      images: imgs,
    });
    setImageUrlDraft('');
    setModalError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setModalError('');
  };

  const handleUploadPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 10 - formData.images.length;
    if (remaining <= 0) {
      setModalError('Достигнут лимит в 10 фотографий на одно изделие');
      return;
    }

    setUploadingPhotos(true);
    setModalError(
      files.length > remaining
        ? `Лимит — 10 фото. Будут загружены первые ${remaining} из ${files.length} выбранных.`
        : ''
    );
    try {
      const slice = files.slice(0, remaining);
      for (const file of slice) {
        const url = await uploadImage(file);
        setFormData((prev) => ({
          ...prev,
          images: [...prev.images, url].slice(0, 10),
        }));
      }
    } catch (err) {
      setModalError(err.message || 'Не удалось загрузить фотографию');
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://') && !trimmed.startsWith('/uploads/')) {
      setModalError('Укажите корректную ссылку (https://... или /uploads/...)');
      return;
    }
    if (formData.images.length >= 10) {
      setModalError('Можно добавить не более 10 фотографий');
      return;
    }
    setModalError('');
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
    }));
    setImageUrlDraft('');
  };

  const handleMoveImage = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= formData.images.length) return;
    setFormData((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, images: next };
    });
  };

  const handleSetPrimaryImage = (index) => {
    setFormData((prev) => {
      const chosen = prev.images[index];
      const rest = prev.images.filter((_, i) => i !== index);
      return { ...prev, images: [chosen, ...rest] };
    });
  };

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setModalError('');

    const cleanName = formData.name.trim();
    const numPrice = Number(formData.price);
    if (cleanName.length < 2) {
      setModalError('Название изделия должно содержать минимум 2 символа');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setModalError('Укажите корректную цену больше нуля');
      return;
    }

    let numOldPrice = formData.old_price !== '' ? Number(formData.old_price) : null;
    let numDiscount = formData.discount_percent !== '' ? Number(formData.discount_percent) : null;

    if (numDiscount !== null && (!Number.isFinite(numDiscount) || numDiscount < 0 || numDiscount > 99)) {
      setModalError('Скидка должна быть в диапазоне от 0 до 99%');
      return;
    }
    if (numOldPrice !== null && (!Number.isFinite(numOldPrice) || numOldPrice <= 0)) {
      setModalError('Старая цена должна быть больше нуля');
      return;
    }
    if (numDiscount === 0) {
      numOldPrice = null;
      numDiscount = null;
    } else if (numOldPrice !== null && numOldPrice <= numPrice) {
      numOldPrice = null;
      numDiscount = null;
    } else if (numOldPrice && numOldPrice > numPrice) {
      numDiscount = Math.max(1, Math.min(99, Math.round(((numOldPrice - numPrice) / numOldPrice) * 100)));
    } else if (numDiscount && numDiscount > 0 && numDiscount < 100) {
      numOldPrice = Math.round(numPrice / (1 - numDiscount / 100));
    }

    const cleanImages = formData.images.map((u) => u.trim()).filter(Boolean).slice(0, 10);
    const primaryImage = cleanImages[0] || null;

    const payload = {
      name: cleanName,
      price: Math.round(numPrice),
      old_price: numOldPrice ? Math.round(numOldPrice) : null,
      discount_percent: numDiscount ? Math.round(numDiscount) : null,
      category: formData.category,
      collection: formData.collection.trim() || 'БАЗОВАЯ',
      description: formData.description.trim() || null,
      material: formData.material.trim() || null,
      weight: formData.weight.trim() || null,
      length: formData.length.trim() || null,
      size: formData.size.trim() || null,
      extra_details: formData.extra_details.trim() || null,
      in_stock: Boolean(formData.in_stock),
      expected_date: formData.in_stock ? null : formData.expected_date || null,
      image: primaryImage,
      images: cleanImages,
    };

    setSubmitting(true);
    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload);
        setProductsList((prev) =>
          prev.map((item) => (item.id === editingProduct.id ? updated : item))
        );
        notify('success', `Изделие «${updated.name}» обновлено`);
      } else {
        const created = await createProduct(payload);
        setProductsList((prev) => [created, ...prev]);
        notify('success', `Новое изделие «${created.name}» добавлено в каталог`);
      }
      closeModal();
    } catch (err) {
      setModalError(err.message || 'Не удалось сохранить изделие');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      setProductsList((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      notify('success', `Изделие «${deleteTarget.name}» удалено из каталога`);
      setDeleteTarget(null);
    } catch (err) {
      notify('error', err.message || 'Не удалось удалить изделие');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleOrderStatusChange = async (orderNumber, newStatus) => {
    setUpdatingOrderNumber(orderNumber);
    try {
      const updated = await updateOrderStatus(orderNumber, newStatus);
      setOrdersList((prev) =>
        prev.map((order) => (order.order_number === orderNumber ? updated : order))
      );
      notify(
        'success',
        `Статус заказа ${orderNumber} изменён на «${ORDER_STATUS_META[newStatus]?.label || newStatus}»`
      );
    } catch (err) {
      notify('error', err.message || 'Не удалось изменить статус заказа');
    } finally {
      setUpdatingOrderNumber(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  if (loading || !isAdmin) {
    return <div className={styles.loadingPage}>Проверка доступа...</div>;
  }

  return (
    <div className={styles.studioPage}>
      <header className={styles.studioHeader}>
        <div className={styles.headerInner}>
          <div className={styles.brandGroup}>
            <span className={styles.brandWord}>Aru Stone</span>
            <span className={styles.brandDivider} />
            <span className={styles.brandSub}>Студия управления</span>
          </div>

          <nav className={styles.headerTabs} aria-label="Разделы студии">
            <button
              type="button"
              className={`${styles.headerTab} ${activeTab === 'products' ? styles.headerTabActive : ''}`}
              onClick={() => setActiveTab('products')}
            >
              <span>Каталог</span>
              <span className={styles.tabCounter}>{summary.totalProducts}</span>
            </button>
            <button
              type="button"
              className={`${styles.headerTab} ${activeTab === 'orders' ? styles.headerTabActive : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <span>Заказы</span>
              {summary.pendingOrders > 0 && (
                <span className={styles.pendingCounter}>{summary.pendingOrders}</span>
              )}
            </button>
            <button
              type="button"
              className={`${styles.headerTab} ${activeTab === 'notifications' ? styles.headerTabActive : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              <span>Уведомления</span>
            </button>
          </nav>

          <div className={styles.headerUtilities}>
            <Link to="/" className={styles.utilityLink}>
              <span>Витрина</span>
              <ExternalLink size={13} />
            </Link>
            <Link to="/profile" className={styles.utilityUser}>
              {user?.username || 'admin'}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className={styles.utilityLogout}
              title="Выйти"
              aria-label="Выйти из студии"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.studioMain}>
        <section className={styles.summaryStrip} aria-label="Сводка магазина">
          <div className={styles.metricCell}>
            <span className={styles.metricLabel}>Изделий в каталоге</span>
            <span className={styles.metricValue}>{summary.totalProducts}</span>
          </div>
          <div className={styles.metricCell}>
            <span className={styles.metricLabel}>Ожидают поступления</span>
            <span className={styles.metricValue}>{summary.outOfStockCount}</span>
          </div>
          <div className={styles.metricCell}>
            <span className={styles.metricLabel}>Оформлено заказов</span>
            <span className={styles.metricValue}>{summary.totalOrders}</span>
          </div>
          <div className={styles.metricCell}>
            <span className={styles.metricLabel}>Подтверждённая выручка</span>
            <span className={styles.metricValue}>{formatPrice(summary.confirmedRevenue)}</span>
          </div>
        </section>

        {statusMessage.text && (
          <div
            className={
              statusMessage.type === 'error'
                ? styles.toastError
                : styles.toastSuccess
            }
            role="status"
          >
            <div className={styles.toastBody}>
              {statusMessage.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              className={styles.toastCloseBtn}
              onClick={() => setStatusMessage({ type: '', text: '' })}
              aria-label="Закрыть сообщение"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {activeTab === 'products' ? (
          <section>
            <div className={styles.toolbar}>
              <div className={styles.toolbarFilters}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Поиск по названию, камню, коллекции..."
                    className={styles.searchInput}
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={styles.filterSelect}
                  aria-label="Фильтр по категории"
                >
                  {['Все', ...editableCategories].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'Все' ? 'Все категории' : cat}
                    </option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className={styles.filterSelect}
                  aria-label="Фильтр по наличию"
                >
                  <option value="all">Все статусы</option>
                  <option value="in_stock">В наличии</option>
                  <option value="out_of_stock">Нет в наличии</option>
                </select>
              </div>

              <button type="button" onClick={openCreateModal} className={styles.addBtn}>
                <Plus size={16} />
                <span>Добавить изделие</span>
              </button>
            </div>

            {dataLoading ? (
              <div className={styles.emptyBlock}>Загрузка каталога...</div>
            ) : filteredProducts.length === 0 ? (
              <div className={styles.emptyBlock}>
                По заданным фильтрам изделия не найдены.
              </div>
            ) : (
              <div className={styles.tableFrame}>
                <table className={styles.ledgerTable}>
                  <thead>
                    <tr>
                      <th>Изделие</th>
                      <th>Категория</th>
                      <th>Наличие</th>
                      <th className={styles.alignRight}>Стоимость</th>
                      <th className={styles.alignRight}>Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const hasDiscount = Boolean(
                        (product.old_price && product.old_price > product.price) ||
                          (product.discount_percent && product.discount_percent > 0)
                      );
                      const isAvailable = product.in_stock !== false;

                      return (
                        <tr key={product.id}>
                          <td>
                            <div className={styles.productIdentity}>
                              <img
                                src={product.image || FALLBACK_JEWELRY_IMAGE}
                                alt={product.name}
                                className={styles.rowThumb}
                                onError={handleImageError()}
                              />
                              <div className={styles.productText}>
                                <Link to={`/product/${product.id}`} className={styles.productNameLink}>
                                  {product.name}
                                </Link>
                                <div className={styles.productSubMeta}>
                                  <span>{product.collection}</span>
                                  {product.material && <span> · {product.material}</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={styles.categoryLabel}>{product.category}</span>
                          </td>
                          <td>
                            <div className={styles.stockCell}>
                              <span
                                className={`${styles.stockDot} ${isAvailable ? styles.stockDotAvailable : styles.stockDotOut}`}
                              />
                              <span>
                                {isAvailable
                                  ? 'В наличии'
                                  : `Ожидается · ${formatExpectedDate(product.expected_date)}`}
                              </span>
                            </div>
                          </td>
                          <td className={styles.alignRight}>
                            <div className={styles.priceCell}>
                              <span className={styles.currentPrice}>{formatPrice(product.price)}</span>
                              {hasDiscount && product.old_price && (
                                <span className={styles.oldPriceStrike}>
                                  {formatPrice(product.old_price)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className={styles.alignRight}>
                            <div className={styles.rowActions}>
                              <Link
                                to={`/product/${product.id}`}
                                className={styles.iconGhostBtn}
                                title="Открыть на витрине"
                                aria-label="Открыть карточку товара"
                              >
                                <ExternalLink size={15} />
                              </Link>
                              <button
                                type="button"
                                className={styles.iconGhostBtn}
                                onClick={() => openEditModal(product)}
                                title="Редактировать"
                                aria-label="Редактировать изделие"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className={`${styles.iconGhostBtn} ${styles.iconDangerBtn}`}
                                onClick={() => setDeleteTarget(product)}
                                title="Удалить"
                                aria-label="Удалить изделие"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : activeTab === 'notifications' ? (
          <NotificationsPanel />
        ) : (
          <section>
            <div className={styles.toolbar}>
              <div className={styles.toolbarFilters}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Поиск по номеру ARU-, клиенту или телефону..."
                    className={styles.searchInput}
                  />
                </div>

                <div className={styles.statusFilterGroup} role="group" aria-label="Статус заказа">
                  {ORDER_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`${styles.statusFilterBtn} ${orderStatusFilter === opt.key ? styles.statusFilterBtnActive : ''}`}
                      onClick={() => setOrderStatusFilter(opt.key)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className={styles.refreshBtn}
                onClick={loadOrders}
                disabled={ordersLoading}
              >
                <RefreshCw size={14} />
                <span>{ordersLoading ? 'Обновление...' : 'Обновить'}</span>
              </button>
            </div>

            {dataLoading || ordersLoading ? (
              <div className={styles.emptyBlock}>Загрузка заказов...</div>
            ) : filteredOrders.length === 0 ? (
              <div className={styles.emptyBlock}>Заказов по выбранным параметрам нет.</div>
            ) : (
              <div className={styles.ordersStack}>
                {filteredOrders.map((order) => {
                  const items = parseOrderItems(order.items_json);
                  const isBusy = updatingOrderNumber === order.order_number;

                  return (
                    <article key={order.id} className={styles.orderRowCard}>
                      <div className={styles.orderHeadCol}>
                        <div className={styles.orderCode}>{order.order_number}</div>
                        <div className={styles.orderDateText}>
                          {formatDateTime(order.created_at)}
                        </div>
                        <div className={styles.orderPaymentMeta}>
                          Способ: {order.payment_method === 'kaspi_link' ? 'Ссылка Kaspi через WhatsApp' : order.payment_method === 'kaspi' ? 'Kaspi (счёт / ссылка)' : order.payment_method === 'kaspi_qr' ? 'Kaspi QR' : 'Карта'}
                        </div>
                      </div>

                      <div className={styles.orderClientCol}>
                        <div className={styles.clientName}>{order.customer_name}</div>
                        <div className={styles.clientContactRow}>
                          <Phone size={13} />
                          <span>{order.customer_phone}</span>
                        </div>
                        {order.customer_email && (
                          <div className={styles.clientContactRow}>
                            <Mail size={13} />
                            <span>{order.customer_email}</span>
                          </div>
                        )}
                        {order.delivery_address && (
                          <div className={styles.clientContactRow}>
                            <MapPin size={13} />
                            <span>{order.delivery_address}</span>
                          </div>
                        )}
                      </div>

                      <div className={styles.orderItemsCol}>
                        {items.map((item, idx) => (
                          <div key={idx} className={styles.orderItemRow}>
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <span>{formatPrice((item.price || 0) * (item.quantity || 1))}</span>
                          </div>
                        ))}
                      </div>

                      <div className={styles.orderStatusCol}>
                        <div className={styles.orderAmountTotal}>
                          {formatPrice(order.total_amount)}
                        </div>
                        <div className={styles.orderStatusSelectWrap}>
                          <span
                            className={`${styles.statusIndicatorDot} ${styles[`orderDot_${order.status}`] || ''}`}
                          />
                          <select
                            value={order.status}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleOrderStatusChange(order.order_number, e.target.value)
                            }
                            className={styles.orderStatusSelect}
                            aria-label={`Статус заказа ${order.order_number}`}
                          >
                            <option value="pending">Ожидает подтверждения</option>
                            <option value="paid">Оплачен</option>
                            <option value="shipped">Отправлен</option>
                            <option value="cancelled">Отменён</option>
                          </select>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {isModalOpen && (
        <div className={styles.modalBackdrop} onClick={closeModal}>
          <div className={styles.modalPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                {editingProduct ? 'Редактирование изделия' : 'Новое изделие в каталоге'}
              </h2>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={closeModal}
                aria-label="Закрыть окно"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className={styles.modalErrorBox} role="alert">
                <AlertCircle size={16} />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className={styles.modalForm}>
              <div className={styles.modalSection}>
                <div className={styles.modalSectionHead}>
                  <span className={styles.modalLabel}>
                    Фотографии ({formData.images.length} / 10)
                  </span>
                  <button
                    type="button"
                    className={styles.uploadMiniBtn}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhotos || formData.images.length >= 10}
                  >
                    <Upload size={13} />
                    <span>{uploadingPhotos ? 'Загрузка...' : 'Загрузить с диска'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadPhotos}
                    style={{ display: 'none' }}
                  />
                </div>

                {formData.images.length > 0 && (
                  <div className={styles.modalPhotosGrid}>
                    {formData.images.map((url, idx) => (
                      <div key={idx} className={styles.modalPhotoTile}>
                        <img
                          src={url || FALLBACK_JEWELRY_IMAGE}
                          alt={`Фото ${idx + 1}`}
                          className={styles.modalPhotoImg}
                          onError={handleImageError()}
                        />
                        {idx === 0 && <span className={styles.primaryPhotoFlag}>Главное</span>}
                        <div className={styles.photoTileControls}>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(idx)}
                              title="Сделать главным"
                              aria-label="Сделать главным фото"
                            >
                              <Star size={11} />
                            </button>
                          )}
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleMoveImage(idx, -1)}
                              title="Влево"
                              aria-label="Сдвинуть фото влево"
                            >
                              <ChevronLeft size={12} />
                            </button>
                          )}
                          {idx < formData.images.length - 1 && (
                            <button
                              type="button"
                              onClick={() => handleMoveImage(idx, 1)}
                              title="Вправо"
                              aria-label="Сдвинуть фото вправо"
                            >
                              <ChevronRight size={12} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            title="Удалить фото"
                            aria-label="Удалить фото"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className={styles.urlAddRow}>
                  <input
                    type="text"
                    value={imageUrlDraft}
                    onChange={(e) => setImageUrlDraft(e.target.value)}
                    placeholder="Или вставьте прямую ссылку (https://...)"
                    className={styles.modalInput}
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className={styles.urlAddBtn}
                  >
                    Добавить URL
                  </button>
                </div>
              </div>

              <div className={styles.modalGridTwo}>
                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-name">
                    Название *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    className={styles.modalInput}
                    required
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-price">
                    Цена (₸) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    value={formData.price}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => {
                        const next = { ...prev, price: val };
                        const p = Number(val);
                        const oldP = Number(prev.old_price);
                        if (prev.old_price !== '' && Number.isFinite(p) && p > 0) {
                          if (oldP <= p) {
                            next.old_price = '';
                            next.discount_percent = '';
                          } else {
                            next.discount_percent = String(
                              Math.max(1, Math.min(99, Math.round(((oldP - p) / oldP) * 100)))
                            );
                          }
                        }
                        return next;
                      });
                    }}
                    className={styles.modalInput}
                    required
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-old-price">
                    Старая цена (₸)
                  </label>
                  <input
                    id="prod-old-price"
                    type="number"
                    min="1"
                    value={formData.old_price}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => {
                        const next = { ...prev, old_price: val };
                        if (val === '') {
                          next.discount_percent = '';
                        } else {
                          const p = Number(prev.price);
                          const oldP = Number(val);
                          if (p > 0 && oldP > p) {
                            next.discount_percent = String(
                              Math.max(1, Math.min(99, Math.round(((oldP - p) / oldP) * 100)))
                            );
                          } else if (p > 0 && oldP <= p) {
                            next.discount_percent = '';
                          }
                        }
                        return next;
                      });
                    }}
                    className={styles.modalInput}
                    placeholder="Для зачеркнутой цены"
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-discount">
                    Скидка (%)
                  </label>
                  <input
                    id="prod-discount"
                    type="number"
                    min="0"
                    max="99"
                    value={formData.discount_percent}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => {
                        const next = { ...prev, discount_percent: val };
                        if (val === '' || Number(val) <= 0) {
                          next.old_price = '';
                        } else {
                          const p = Number(prev.price);
                          const disc = Number(val);
                          if (p > 0 && disc > 0 && disc < 100) {
                            next.old_price = String(Math.round(p / (1 - disc / 100)));
                          }
                        }
                        return next;
                      });
                    }}
                    className={styles.modalInput}
                    placeholder="0–99"
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-category">
                    Категория *
                  </label>
                  <select
                    id="prod-category"
                    value={formData.category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                    className={styles.modalSelect}
                  >
                    {editableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-collection">
                    Коллекция *
                  </label>
                  <input
                    id="prod-collection"
                    list="collection-suggestions"
                    type="text"
                    value={formData.collection}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, collection: e.target.value }))
                    }
                    className={styles.modalInput}
                    required
                  />
                  <datalist id="collection-suggestions">
                    {defaultCollections.map((col) => (
                      <option key={col} value={col} />
                    ))}
                  </datalist>
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-material">
                    Материалы и камни
                  </label>
                  <input
                    id="prod-material"
                    type="text"
                    value={formData.material}
                    onChange={(e) => setFormData((prev) => ({ ...prev, material: e.target.value }))}
                    className={styles.modalInput}
                    placeholder="Малахит, латунь 24К"
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-weight">
                    Вес
                  </label>
                  <input
                    id="prod-weight"
                    type="text"
                    value={formData.weight}
                    onChange={(e) => setFormData((prev) => ({ ...prev, weight: e.target.value }))}
                    className={styles.modalInput}
                    placeholder="12 г"
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-length">
                    Длина / Высота
                  </label>
                  <input
                    id="prod-length"
                    type="text"
                    value={formData.length}
                    onChange={(e) => setFormData((prev) => ({ ...prev, length: e.target.value }))}
                    className={styles.modalInput}
                    placeholder="45 см"
                  />
                </div>

                <div className={styles.modalField}>
                  <label className={styles.modalLabel} htmlFor="prod-size">
                    Размер
                  </label>
                  <input
                    id="prod-size"
                    type="text"
                    value={formData.size}
                    onChange={(e) => setFormData((prev) => ({ ...prev, size: e.target.value }))}
                    className={styles.modalInput}
                    placeholder="17 / Регулируемый"
                  />
                </div>
              </div>

              <div className={styles.stockCheckboxRow}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={formData.in_stock}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, in_stock: e.target.checked }))
                    }
                  />
                  <span>Изделие в наличии и доступно для заказа</span>
                </label>

                {!formData.in_stock && (
                  <div className={styles.expectedInputWrap}>
                    <label className={styles.modalLabel} htmlFor="prod-expected-date">
                      Дата поступления
                    </label>
                    <input
                      id="prod-expected-date"
                      type="date"
                      value={formData.expected_date}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, expected_date: e.target.value }))
                      }
                      className={styles.modalInput}
                    />
                  </div>
                )}
              </div>

              <div className={styles.modalField}>
                <label className={styles.modalLabel} htmlFor="prod-description">
                  Описание
                </label>
                <textarea
                  id="prod-description"
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className={styles.modalTextarea}
                />
              </div>

              <div className={styles.modalFooter}>
                <button type="button" onClick={closeModal} className={styles.modalCancelBtn}>
                  Отмена
                </button>
                <button type="submit" disabled={submitting} className={styles.modalSaveBtn}>
                  {submitting
                    ? 'Сохранение...'
                    : editingProduct
                      ? 'Сохранить изменения'
                      : 'Добавить изделие'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className={styles.modalBackdrop} onClick={() => !deleting && setDeleteTarget(null)}>
          <div className={styles.confirmDialog} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.confirmTitle}>Удаление изделия</h3>
            <p className={styles.confirmCopy}>
              Вы уверены, что хотите удалить «<strong>{deleteTarget.name}</strong>»? Это действие нельзя отменить.
            </p>
            <div className={styles.confirmActions}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className={styles.modalCancelBtn}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                disabled={deleting}
                className={styles.confirmDangerBtn}
              >
                {deleting ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
