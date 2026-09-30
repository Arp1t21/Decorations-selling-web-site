import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchProducts, 
  updateProduct, 
  uploadImage,
  categories as defaultCategories,
  collections as defaultCollections 
} from '../../services/api';
import { 
  ShoppingBag, 
  ArrowLeft, 
  Check, 
  Sparkles, 
  Truck, 
  ShieldCheck, 
  Heart, 
  Pencil, 
  Save, 
  X, 
  Camera, 
  AlertCircle 
} from 'lucide-react';
import ProductCard from '../../components/ProductCard/ProductCard';
import styles from './ProductPage.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const ProductPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAdmin } = useAuth();

  const [productsList, setProductsList] = useState([]);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Режим редактирования товара
  const isEditFromUrl = searchParams.get('edit') === 'true';
  const [isEditing, setIsEditing] = useState(isEditFromUrl);

  // Поля формы редактирования
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editCollection, setEditCollection] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editInStock, setEditInStock] = useState(true);

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState({ type: '', text: '' });

  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProducts().then(setProductsList);
  }, []);

  const product = productsList.find(p => p.id === parseInt(id));

  // Синхронизация полей редактирования с данными найденного товара
  useEffect(() => {
    if (product) {
      setEditName(product.name || '');
      setEditPrice(product.price ? String(product.price) : '');
      setEditCategory(product.category || 'СЕРЬГИ');
      setEditCollection(product.collection || 'БАЗОВАЯ');
      setEditDescription(product.description || '');
      setEditImage(product.image || '');
      setEditInStock(product.in_stock ?? true);
    }
  }, [product]);

  // Синхронизация флага edit из URL
  useEffect(() => {
    if (isEditFromUrl && isAdmin) {
      setIsEditing(true);
    }
  }, [isEditFromUrl, isAdmin]);

  const fav = product ? isFavorite(product.id) : false;

  if (!product && productsList.length > 0) {
    return (
      <div className={styles.notFound}>
        <h2>Товар не найден</h2>
        <Link to="/catalog" className={styles.backLink}>← Вернуться в каталог</Link>
      </div>
    );
  }

  if (!product) {
    return <div className={styles.loading}>Загрузка данных...</div>;
  }

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  // Вход в режим редактирования
  const handleStartEdit = () => {
    setIsEditing(true);
    setSearchParams({ edit: 'true' });
    setFeedbackMessage({ type: '', text: '' });
  };

  // Отмена редактирования
  const handleCancelEdit = () => {
    setIsEditing(false);
    searchParams.delete('edit');
    setSearchParams(searchParams);
    // Возвращаем исходные значения
    setEditName(product.name || '');
    setEditPrice(product.price ? String(product.price) : '');
    setEditCategory(product.category || 'СЕРЬГИ');
    setEditCollection(product.collection || 'БАЗОВАЯ');
    setEditDescription(product.description || '');
    setEditImage(product.image || '');
    setEditInStock(product.in_stock ?? true);
    setFeedbackMessage({ type: '', text: '' });
  };

  // Загрузка нового фото товара
  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const url = await uploadImage(file);
      setEditImage(url);
      setFeedbackMessage({ type: 'success', text: 'Фотография успешно обновлена!' });
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: 'Ошибка при загрузке фото' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Сохранение изменений товара
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      setFeedbackMessage({ type: 'error', text: 'Название товара не может быть пустым' });
      return;
    }
    const numPrice = Number(editPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFeedbackMessage({ type: 'error', text: 'Укажите корректную стоимость товара' });
      return;
    }

    setSaving(true);
    setFeedbackMessage({ type: '', text: '' });

    try {
      const updatedData = {
        name: editName.trim(),
        price: numPrice,
        category: editCategory,
        collection: editCollection.trim(),
        description: editDescription.trim(),
        image: editImage,
        in_stock: editInStock,
      };

      const result = await updateProduct(product.id, updatedData);

      // Обновляем список товаров в памяти
      setProductsList(prev => prev.map(p => p.id === product.id ? { ...p, ...result } : p));
      
      setIsEditing(false);
      searchParams.delete('edit');
      setSearchParams(searchParams);

      setFeedbackMessage({ type: 'success', text: 'Параметры товара успешно сохранены!' });
      setTimeout(() => {
        setFeedbackMessage({ type: '', text: '' });
      }, 4000);
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Ошибка сохранения товара' });
    } finally {
      setSaving(false);
    }
  };

  const relatedProducts = productsList
    .filter(p => p.id !== product.id && (p.category === product.category || p.collection === product.collection))
    .slice(0, 3);

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/catalog" className={styles.backLink}>
          <ArrowLeft size={16} /> Назад в каталог
        </Link>
        <span className={styles.divider}>/</span>
        {isEditing ? (
          <span className={styles.editingTag}>[Режим редактирования]</span>
        ) : (
          <span className={styles.currentCategory}>{product.category}</span>
        )}
      </div>

      {/* Сообщения обратной связи */}
      {feedbackMessage.text && (
        <div className={feedbackMessage.type === 'error' ? styles.alertError : styles.alertSuccess}>
          {feedbackMessage.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}
          <span>{feedbackMessage.text}</span>
        </div>
      )}
      
      <div className={styles.productLayout}>
        {/* Изображение товара */}
        <div className={styles.imageCol}>
          <div className={styles.imageContainer}>
            <img 
              src={isEditing ? editImage : product.image} 
              alt={isEditing ? editName : product.name} 
              className={styles.productImage} 
            />

            {/* В режиме редактирования: кнопка смены фото поверх изображения */}
            {isEditing && (
              <div className={styles.changeImageOverlay}>
                <button
                  type="button"
                  className={styles.changePhotoBtn}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                >
                  <Camera size={18} />
                  <span>{uploadingPhoto ? 'Загрузка...' : 'Заменить фотографию'}</span>
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept="image/*"
                  onChange={handleImageFileChange}
                />
              </div>
            )}
          </div>
        </div>
        
        {/* Информационная колонка (обычный вид или визуальное редактирование) */}
        <div className={styles.infoCol}>
          {isEditing ? (
            /* ========================================================
               ВИЗУАЛЬНОЕ РЕДАКТИРОВАНИЕ ДЛЯ АДМИНИСТРАТОРА
               (выглядит так же, как карточка товара, но инпуты кликабельны)
               ======================================================== */
            <form onSubmit={handleSaveProduct} className={styles.editForm}>
              {/* Коллекция */}
              <div className={styles.editRowBlock}>
                <label className={styles.editLabelSmall}>Коллекция:</label>
                <input
                  type="text"
                  value={editCollection}
                  onChange={(e) => setEditCollection(e.target.value)}
                  className={styles.inlineCollectionInput}
                  placeholder="Например: БАЗОВАЯ"
                  required
                />
              </div>

              {/* Название украшения */}
              <div className={styles.editRowBlock}>
                <label className={styles.editLabelSmall}>Название изделия:</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={styles.inlineTitleInput}
                  placeholder="Название украшения"
                  required
                />
              </div>

              {/* Категория каталога */}
              <div className={styles.editRowBlock}>
                <label className={styles.editLabelSmall}>Категория каталога:</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className={styles.inlineSelectInput}
                >
                  {defaultCategories.filter(c => c !== 'Все').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Стоимость */}
              <div className={styles.editRowBlock}>
                <label className={styles.editLabelSmall}>Цена в тенге:</label>
                <div className={styles.priceInputGroup}>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className={styles.inlinePriceInput}
                    placeholder="15000"
                    min="1"
                    required
                  />
                  <span className={styles.tengeSign}>₸</span>
                </div>
              </div>
              
              {/* Описание */}
              <div className={styles.editRowBlock}>
                <label className={styles.editLabelSmall}>Описание украшения:</label>
                <textarea
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className={styles.inlineTextarea}
                  placeholder="Опишите камни, форму, фурнитуру и особенности..."
                />
              </div>

              {/* Наличие */}
              <div className={styles.editRowBlock}>
                <label className={styles.checkboxWrapper}>
                  <input
                    type="checkbox"
                    checked={editInStock}
                    onChange={(e) => setEditInStock(e.target.checked)}
                  />
                  <span>Товар в наличии и доступен для заказа</span>
                </label>
              </div>

              {/* Кнопки сохранения и отмены */}
              <div className={styles.editActionsBar}>
                <button 
                  type="submit" 
                  className={styles.saveProductBtn} 
                  disabled={saving}
                >
                  <Save size={18} />
                  <span>{saving ? 'Сохранение...' : 'Сохранить изменения'}</span>
                </button>
                <button 
                  type="button" 
                  className={styles.cancelProductBtn} 
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  <X size={18} />
                  <span>Отмена</span>
                </button>
              </div>
            </form>
          ) : (
            /* ========================================================
               ОБЫЧНЫЙ ВИД СТРАНИЦЫ ТОВАРА ДЛЯ ПОКУПАТЕЛЕЙ
               ======================================================== */
            <>
              <div className={styles.collection}>Коллекция: {product.collection}</div>
              <h1 className={styles.productName}>{product.name}</h1>
              <div className={styles.price}>{formatPrice(product.price)}</div>
              
              <div className={styles.description}>
                {product.description || 'Изысканное дизайнерское украшение ручной работы из натуральных полудрагоценных камней.'}
              </div>

              <div className={styles.features}>
                <div className={styles.featureItem}>
                  <Sparkles size={18} className={styles.featureIcon} />
                  <span>100% ручная авторская работа</span>
                </div>
                <div className={styles.featureItem}>
                  <Truck size={18} className={styles.featureIcon} />
                  <span>Бесплатная доставка при заказе от 20 000 ₸</span>
                </div>
                <div className={styles.featureItem}>
                  <ShieldCheck size={18} className={styles.featureIcon} />
                  <span>Фирменная подарочная упаковка в комплекте</span>
                </div>
              </div>
              
              <div className={styles.actions}>
                <div className={styles.qtySelector}>
                  <button 
                    type="button" 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className={styles.qtyBtn}
                  >
                    -
                  </button>
                  <span className={styles.qtyNum}>{quantity}</span>
                  <button 
                    type="button" 
                    onClick={() => setQuantity(quantity + 1)}
                    className={styles.qtyBtn}
                  >
                    +
                  </button>
                </div>

                <button 
                  className={`${styles.addToCartBtn} ${added ? styles.addToCartBtnSuccess : ''}`} 
                  onClick={handleAddToCart}
                >
                  {added ? (
                    <>
                      <Check size={18} /> Добавлено в корзину!
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={18} /> Добавить в корзину
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className={styles.favBtn}
                  onClick={() => toggleFavorite(product)}
                  title={fav ? 'Удалить из избранного' : 'Добавить в избранное'}
                >
                  <Heart size={20} fill={fav ? '#e53935' : 'none'} color={fav ? '#e53935' : '#222'} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Требования 4 и 5: справа снизу иконка изменения товара для администратора с надписью 'изменить' */}
      {isAdmin && !isEditing && (
        <div className={styles.bottomRightEditWrapper}>
          <button
            type="button"
            className={styles.bottomRightEditBtn}
            onClick={handleStartEdit}
            aria-label="Изменить"
          >
            <Pencil size={20} />
            <span className={styles.editTooltip}>изменить</span>
          </button>
        </div>
      )}

      {relatedProducts.length > 0 && (
        <section className={styles.relatedSection}>
          <h2 className={styles.relatedTitle}>Вам также может понравиться</h2>
          <div className={styles.relatedGrid}>
            {relatedProducts.map(relProduct => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductPage;
