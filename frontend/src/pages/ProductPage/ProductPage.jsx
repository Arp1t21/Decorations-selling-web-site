import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchProducts,
  fetchProductById,
  updateProduct, 
  deleteProduct,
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
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Trash2,
  Plus,
  Star,
  GripVertical
} from 'lucide-react';
import ProductCard from '../../components/ProductCard/ProductCard';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, formatExpectedDate } from '../../utils/format';
import styles from './ProductPage.module.css';

const ProductPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAdmin } = useAuth();

  const [productsList, setProductsList] = useState([]);
  const [directProduct, setDirectProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedImgIndex, setSelectedImgIndex] = useState(0);

  // Режим редактирования товара (доступен только администратору)
  const isEditFromUrl = searchParams.get('edit') === 'true';
  const [isEditing, setIsEditing] = useState(false);

  // Поля формы редактирования
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editCollection, setEditCollection] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImages, setEditImages] = useState([]); // массив до 10 фотографий
  const [editInStock, setEditInStock] = useState(true);
  const [editExpectedDate, setEditExpectedDate] = useState('');
  const [editMaterial, setEditMaterial] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editLength, setEditLength] = useState('');
  const [editSize, setEditSize] = useState('');
  const [editExtraDetails, setEditExtraDetails] = useState('');
  const [editOldPrice, setEditOldPrice] = useState('');
  const [editDiscountPercent, setEditDiscountPercent] = useState('');

  // Drag and Drop состояния для фотографий
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  // Состояния сохранения и удаления
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState({ type: '', text: '' });

  const multiFileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingProduct(true);
    setSelectedImgIndex(0);
    setQuantity(1);
    setAdded(false);
    setFeedbackMessage({ type: '', text: '' });
    if (!isEditFromUrl) {
      setIsEditing(false);
    }

    Promise.allSettled([fetchProductById(id), fetchProducts({}, { fallbackOnError: true, storefront: true })])
      .then(([itemRes, listRes]) => {
        if (!active) return;
        const fetchedItem = itemRes.status === 'fulfilled' ? itemRes.value : null;
        const fetchedList = listRes.status === 'fulfilled' ? listRes.value : [];
        setDirectProduct(fetchedItem);
        setProductsList(Array.isArray(fetchedList) ? fetchedList : []);
      })
      .finally(() => {
        if (active) setLoadingProduct(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEditFromUrl]);

  const product = directProduct || productsList.find((p) => p.id === parseInt(id, 10));

  // Получаем список фотографий товара (до 10 штук)
  const productImages = product 
    ? (Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image])
    : [];

  // Синхронизация полей редактирования с данными найденного товара
  useEffect(() => {
    if (product) {
      setEditName(product.name || '');
      setEditPrice(product.price ? String(product.price) : '');
      setEditCategory(product.category || 'СЕРЬГИ');
      setEditCollection(product.collection || 'БАЗОВАЯ');
      setEditDescription(product.description || '');
      const imgs = Array.isArray(product.images) && product.images.length > 0 
        ? product.images 
        : (product.image ? [product.image] : []);
      setEditImages(imgs);
      setEditInStock(product.in_stock ?? true);
      setEditExpectedDate(product.expected_date || '');
      setEditMaterial(product.material || '');
      setEditWeight(product.weight || '');
      setEditLength(product.length || '');
      setEditSize(product.size || '');
      setEditExtraDetails(product.extra_details || '');
      setEditOldPrice(product.old_price ? String(product.old_price) : '');
      setEditDiscountPercent(product.discount_percent ? String(product.discount_percent) : '');
    }
  }, [product]);

  // Синхронизация флага edit из URL строго при наличии прав администратора
  useEffect(() => {
    setIsEditing(Boolean(isEditFromUrl && isAdmin));
    if (!isAdmin) {
      setShowDeleteModal(false);
    }
  }, [isEditFromUrl, isAdmin]);

  const fav = product ? isFavorite(product.id) : false;
  const isOutOfStock = product ? (product.in_stock === false) : false;
  const hasProductDiscount = Boolean(
    (product?.old_price && product?.old_price > product?.price) || 
    (product?.discount_percent && product?.discount_percent > 0)
  );
  const productDiscountPercent = product?.discount_percent 
    ? product.discount_percent 
    : (product?.old_price && product?.price ? Math.round(((product.old_price - product.price) / product.old_price) * 100) : null);

  const hasSpecifications = Boolean(
    product && (product.material || product.weight || product.length || product.size || product.extra_details)
  );

  if (loadingProduct) {
    return <div className={styles.loading}>Загрузка данных...</div>;
  }

  if (!product) {
    return (
      <div className={styles.notFound}>
        <h2>Товар не найден</h2>
        <Link to="/catalog" className={styles.backLink}>← Вернуться в каталог</Link>
      </div>
    );
  }

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (addToCart(product, quantity)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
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

    // Сброс значений к исходным
    setEditName(product.name || '');
    setEditPrice(product.price ? String(product.price) : '');
    setEditCategory(product.category || 'СЕРЬГИ');
    setEditCollection(product.collection || 'БАЗОВАЯ');
    setEditDescription(product.description || '');
    setEditImages(productImages);
    setEditInStock(product.in_stock ?? true);
    setEditExpectedDate(product.expected_date || '');
    setEditMaterial(product.material || '');
    setEditWeight(product.weight || '');
    setEditLength(product.length || '');
    setEditSize(product.size || '');
    setEditExtraDetails(product.extra_details || '');
    setEditOldPrice(product.old_price ? String(product.old_price) : '');
    setEditDiscountPercent(product.discount_percent ? String(product.discount_percent) : '');
    setFeedbackMessage({ type: '', text: '' });
  };

  // Загрузка фотографий товара (поддержка мультизагрузки до 10 фото)
  const handleMultiFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 10 - editImages.length;
    if (remaining <= 0) {
      setFeedbackMessage({
        type: 'error',
        text: 'Достигнут лимит в 10 фотографий на одно изделие.',
      });
      return;
    }

    setUploadingPhotos(true);
    setFeedbackMessage({ type: '', text: '' });

    let uploadedCount = 0;
    try {
      const slice = files.slice(0, remaining);
      for (const file of slice) {
        const url = await uploadImage(file);
        uploadedCount += 1;
        setEditImages((prev) => [...prev, url].slice(0, 10));
      }
      const limitNote =
        files.length > remaining
          ? ` (загружены первые ${remaining} до лимита в 10 фото)`
          : '';
      setFeedbackMessage({
        type: 'success',
        text: `Успешно загружено ${uploadedCount} фото${limitNote}!`,
      });
    } catch (err) {
      setFeedbackMessage({
        type: 'error',
        text: err.message || 'Ошибка при загрузке фотографий',
      });
    } finally {
      setUploadingPhotos(false);
      if (multiFileInputRef.current) {
        multiFileInputRef.current.value = '';
      }
    }
  };

  // ==========================================
  // DRAG & DROP ПЕРЕТАСКИВАНИЕ ФОТОГРАФИЙ МЫШКОЙ
  // ==========================================
  const handleDragStart = (e, index) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIdx !== index) {
      setDragOverIdx(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIdx(null);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetIndex) {
      setDraggedIdx(null);
      setDragOverIdx(null);
      return;
    }

    setEditImages(prev => {
      const updated = [...prev];
      const [draggedItem] = updated.splice(draggedIdx, 1);
      updated.splice(targetIndex, 0, draggedItem);
      return updated;
    });

    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // Удаление отдельной фотографии из списка
  const handleRemovePhoto = (indexToRemove) => {
    if (editImages.length <= 1) {
      setFeedbackMessage({ type: 'error', text: 'У товара должна оставаться хотя бы одна фотография' });
      return;
    }
    setEditImages((prev) => {
      const next = prev.filter((_, idx) => idx !== indexToRemove);
      setSelectedImgIndex((cur) => Math.min(cur, Math.max(0, next.length - 1)));
      return next;
    });
  };

  // Назначение фотографии главной (перенос на 1-ю позицию)
  const handleSetPrimaryPhoto = (indexToPrimary) => {
    setEditImages(prev => {
      const item = prev[indexToPrimary];
      const rest = prev.filter((_, idx) => idx !== indexToPrimary);
      return [item, ...rest];
    });
  };

  // Сдвиг фото кнопками (для мобильных устройств без Drag & Drop)
  const handleMovePhoto = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= editImages.length) return;
    setEditImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  // Сохранение изменений товара
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      setFeedbackMessage({ type: 'error', text: 'Название товара должно содержать минимум 2 символа' });
      return;
    }
    const rawPrice = Number(editPrice);
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
      setFeedbackMessage({ type: 'error', text: 'Укажите корректную стоимость товара больше нуля' });
      return;
    }
    const numPrice = Math.round(rawPrice);
    if (editImages.length === 0) {
      setFeedbackMessage({ type: 'error', text: 'Добавьте хотя бы одну фотографию товара' });
      return;
    }

    let numOldPrice = editOldPrice !== '' ? Math.round(Number(editOldPrice)) : null;
    let numDiscount = editDiscountPercent !== '' ? Math.round(Number(editDiscountPercent)) : null;

    if (numDiscount !== null && (!Number.isFinite(numDiscount) || numDiscount < 0 || numDiscount > 99)) {
      setFeedbackMessage({ type: 'error', text: 'Скидка должна быть в диапазоне от 0 до 99%' });
      return;
    }
    if (numOldPrice !== null && (!Number.isFinite(numOldPrice) || numOldPrice <= 0)) {
      setFeedbackMessage({ type: 'error', text: 'Старая цена должна быть больше нуля' });
      return;
    }

    setSaving(true);
    setFeedbackMessage({ type: '', text: '' });

    try {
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

      const updatedData = {
        name: editName.trim(),
        price: numPrice,
        category: editCategory,
        collection: editCollection.trim() || 'БАЗОВАЯ',
        description: editDescription.trim() || null,
        image: editImages[0],
        images: editImages,
        in_stock: editInStock,
        expected_date: !editInStock ? editExpectedDate || null : null,
        material: editMaterial.trim() || null,
        weight: editWeight.trim() || null,
        length: editLength.trim() || null,
        size: editSize.trim() || null,
        extra_details: editExtraDetails.trim() || null,
        old_price: numOldPrice,
        discount_percent: numDiscount,
      };

      const result = await updateProduct(product.id, updatedData);

      // Обновляем товар в состоянии страницы
      setDirectProduct(result);
      setProductsList(prev => prev.map(p => p.id === product.id ? { ...p, ...result } : p));
      
      setIsEditing(false);
      searchParams.delete('edit');
      setSearchParams(searchParams);

      setFeedbackMessage({ type: 'success', text: 'Параметры товара и порядок фотографий успешно сохранены!' });
      setTimeout(() => {
        setFeedbackMessage({ type: '', text: '' });
      }, 4500);
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Ошибка сохранения товара' });
    } finally {
      setSaving(false);
    }
  };

  // Удаление товара администратором
  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      setShowDeleteModal(false);
      navigate('/catalog', {
        state: {
          showSuccessBanner: true,
          bannerMessage: `Товар «${product.name}» успешно удалён из каталога`,
        },
      });
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Ошибка при удалении товара' });
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const canEdit = Boolean(isAdmin && isEditing);
  const currentDisplayImages = canEdit ? editImages : productImages;
  const safeSelectedImgIndex =
    currentDisplayImages.length > 0
      ? Math.min(selectedImgIndex, currentDisplayImages.length - 1)
      : 0;
  const activeMainImage =
    currentDisplayImages[safeSelectedImgIndex] || currentDisplayImages[0] || product.image;

  const handlePrevMainImg = () => {
    setSelectedImgIndex(prev => (prev - 1 + currentDisplayImages.length) % currentDisplayImages.length);
  };

  const handleNextMainImg = () => {
    setSelectedImgIndex(prev => (prev + 1) % currentDisplayImages.length);
  };

  const relatedProducts = productsList
    .filter(p => p.id !== product.id && (p.category === product.category || p.collection === product.collection))
    // Сертификаты не подмешиваем к украшениям, только к другим сертификатам
    .filter(p => (p.category === 'СЕРТИФИКАТЫ') === (product.category === 'СЕРТИФИКАТЫ'))
    .sort((a, b) => (product.category === 'СЕРТИФИКАТЫ' ? a.price - b.price : 0))
    .slice(0, 3);

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/catalog" className={styles.backLink}>
          <ArrowLeft size={16} /> Назад в каталог
        </Link>
        <span className={styles.divider}>/</span>
        {canEdit ? (
          <span className={styles.editingTag}>[Режим редактирования товара]</span>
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
        {/* Изображение товара и галерея до 10 фотографий */}
        <div className={styles.imageCol}>
          <div className={styles.mainImageContainer}>
            <img 
              src={activeMainImage || FALLBACK_JEWELRY_IMAGE} 
              alt={isEditing ? editName : product.name} 
              className={`${styles.productImage} ${isOutOfStock ? styles.imageOutOfStock : ''}`} 
              onError={handleImageError()}
            />

            {/* Лейбл на фото при отсутствии в наличии */}
            {isOutOfStock && !isEditing && (
              <div className={styles.pageOutOfStockBadge}>
                <span>НЕТ В НАЛИЧИИ</span>
              </div>
            )}

            {/* Стрелки перелистывания фотографий */}
            {currentDisplayImages.length > 1 && (
              <>
                <button
                  type="button"
                  className={`${styles.galleryArrow} ${styles.galleryArrowPrev}`}
                  onClick={handlePrevMainImg}
                  aria-label="Предыдущее фото"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  className={`${styles.galleryArrow} ${styles.galleryArrowNext}`}
                  onClick={handleNextMainImg}
                  aria-label="Следующее фото"
                >
                  <ChevronRight size={22} />
                </button>
                <div className={styles.counterBadge}>
                  {safeSelectedImgIndex + 1} / {currentDisplayImages.length}
                </div>
              </>
            )}
          </div>

          {/* Превью-миниатюры (до 10 фотографий) */}
          {currentDisplayImages.length > 1 && (
            <div className={styles.thumbnailsRow}>
              {currentDisplayImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`${styles.thumbBtn} ${idx === safeSelectedImgIndex ? styles.thumbActive : ''}`}
                  onClick={() => setSelectedImgIndex(idx)}
                >
                  <img src={imgUrl || FALLBACK_JEWELRY_IMAGE} alt={`Фото ${idx + 1}`} className={styles.thumbImg} onError={handleImageError()} />
                </button>
              ))}
            </div>
          )}

          {/* В режиме редактирования: менеджер фотографий с поддержкой DRAG & DROP перетаскивания */}
          {canEdit && (
            <div className={styles.photoManagerBox}>
              <div className={styles.photoManagerHeader}>
                <div>
                  <span className={styles.photoManagerTitle}>
                    Фотографии товара ({editImages.length} из 10)
                  </span>
                  <p className={styles.dragHelpText}>
                    Перетаскивайте карточки или используйте стрелки для изменения порядка
                  </p>
                </div>

                {editImages.length < 10 && (
                  <button
                    type="button"
                    className={styles.addPhotosBtn}
                    onClick={() => multiFileInputRef.current?.click()}
                    disabled={uploadingPhotos}
                  >
                    <Plus size={16} />
                    <span>{uploadingPhotos ? 'Загрузка...' : 'Добавить фото'}</span>
                  </button>
                )}
                <input
                  type="file"
                  ref={multiFileInputRef}
                  style={{ display: 'none' }}
                  accept="image/*"
                  multiple
                  onChange={handleMultiFileUpload}
                />
              </div>

              <div className={styles.editablePhotosGrid}>
                {editImages.map((imgUrl, idx) => (
                  <div 
                    key={idx} 
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`${styles.photoThumbCard} ${draggedIdx === idx ? styles.isDragging : ''} ${dragOverIdx === idx ? styles.isDragOver : ''}`}
                    title="Зажмите и перетащите мышкой для смены порядка"
                  >
                    <img src={imgUrl || FALLBACK_JEWELRY_IMAGE} alt={`Миниатюра ${idx + 1}`} className={styles.photoThumbImg} onError={handleImageError()} />
                    
                    <div className={styles.dragHandleIcon}>
                      <GripVertical size={14} />
                    </div>

                    {idx === 0 ? (
                      <span className={styles.primaryBadge}>Главное</span>
                    ) : (
                      <button
                        type="button"
                        className={styles.setPrimaryBtn}
                        onClick={() => handleSetPrimaryPhoto(idx)}
                        title="Сделать главным фото"
                      >
                        <Star size={13} />
                      </button>
                    )}
                    <div className={styles.photoMoveBar}>
                      {idx > 0 && (
                        <button
                          type="button"
                          className={styles.movePhotoBtn}
                          onClick={() => handleMovePhoto(idx, -1)}
                          title="Сдвинуть влево"
                          aria-label="Сдвинуть фото влево"
                        >
                          <ChevronLeft size={12} />
                        </button>
                      )}
                      {idx < editImages.length - 1 && (
                        <button
                          type="button"
                          className={styles.movePhotoBtn}
                          onClick={() => handleMovePhoto(idx, 1)}
                          title="Сдвинуть вправо"
                          aria-label="Сдвинуть фото вправо"
                        >
                          <ChevronRight size={12} />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className={styles.deletePhotoBtn}
                      onClick={() => handleRemovePhoto(idx)}
                      title="Удалить фото"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Информационная колонка (обычный вид или визуальное редактирование) */}
        <div className={styles.infoCol}>
          {/* Требование 2: заметная плашка и кнопка «Изменить» для администратора при заходе на фулл страницу */}
          {isAdmin && !isEditing && (
            <div className={styles.adminBarTop}>
              <div className={styles.adminRoleNotice}>
                <ShieldCheck size={16} />
                <span>Режим администратора</span>
              </div>
              <button
                type="button"
                className={styles.pageEditProductBtn}
                onClick={handleStartEdit}
                title="Редактировать параметры и фотографии этого изделия"
              >
                <Pencil size={15} />
                <span>Изменить товар</span>
              </button>
            </div>
          )}

          {canEdit ? (
            /* ========================================================
               ВИЗУАЛЬНОЕ РЕДАКТИРОВАНИЕ ДЛЯ АДМИНИСТРАТОРА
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
                  {[
                    ...defaultCategories.filter(c => c !== 'Все'),
                    ...(editCategory && !defaultCategories.includes(editCategory) ? [editCategory] : []),
                  ].map(cat => (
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
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditPrice(val);
                      const p = Number(val);
                      const oldP = Number(editOldPrice);
                      if (editOldPrice !== '' && Number.isFinite(p) && p > 0) {
                        if (oldP <= p) {
                          setEditOldPrice('');
                          setEditDiscountPercent('');
                        } else {
                          setEditDiscountPercent(
                            String(Math.max(1, Math.min(99, Math.round(((oldP - p) / oldP) * 100))))
                          );
                        }
                      }
                    }}
                    className={styles.inlinePriceInput}
                    placeholder="15000"
                    min="1"
                    required
                  />
                  <span className={styles.tengeSign}>₸</span>
                </div>
              </div>

              {/* Скидка на товар (необязательно) */}
              <div className={styles.adminSectionCard}>
                <div className={styles.adminSectionHeader}>
                  <span className={styles.adminSectionTitle}>Скидка на товар (необязательно)</span>
                </div>
                <div className={styles.editRowGrid}>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Старая цена до скидки (₸):</label>
                    <input
                      type="number"
                      value={editOldPrice}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditOldPrice(val);
                        if (val === '') {
                          setEditDiscountPercent('');
                        } else if (editPrice && Number(val) > Number(editPrice)) {
                          setEditDiscountPercent(
                            String(Math.max(1, Math.min(99, Math.round(((Number(val) - Number(editPrice)) / Number(val)) * 100))))
                          );
                        } else if (editPrice && Number(val) <= Number(editPrice)) {
                          setEditDiscountPercent('');
                        }
                      }}
                      className={styles.inlinePriceInput}
                      placeholder="Напр.: 35000"
                      min="1"
                    />
                  </div>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Процент скидки (%):</label>
                    <input
                      type="number"
                      value={editDiscountPercent}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditDiscountPercent(val);
                        if (val === '' || Number(val) <= 0) {
                          setEditOldPrice('');
                        } else if (editPrice && Number(val) > 0 && Number(val) < 100) {
                          setEditOldPrice(String(Math.round(Number(editPrice) / (1 - Number(val) / 100))));
                        }
                      }}
                      className={styles.inlinePriceInput}
                      placeholder="Напр.: 20"
                      min="0"
                      max="99"
                    />
                  </div>
                </div>
                <span className={styles.helperNoticeText}>
                  Если указать старую цену выше текущей, на карточке и странице товара появится скидочный бейдж и перечеркнутая цена.
                </span>
              </div>

              {/* Характеристики украшения (необязательно) */}
              <div className={styles.adminSectionCard}>
                <div className={styles.adminSectionHeader}>
                  <span className={styles.adminSectionTitle}>Характеристики изделия (необязательно)</span>
                </div>
                <div className={styles.editRowGrid}>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Материал:</label>
                    <input
                      type="text"
                      value={editMaterial}
                      onChange={(e) => setEditMaterial(e.target.value)}
                      className={styles.inlineTextInput}
                      placeholder="Напр.: Малахит, позолота 18K"
                    />
                  </div>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Вес:</label>
                    <input
                      type="text"
                      value={editWeight}
                      onChange={(e) => setEditWeight(e.target.value)}
                      className={styles.inlineTextInput}
                      placeholder="Напр.: 14.5 г"
                    />
                  </div>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Длина:</label>
                    <input
                      type="text"
                      value={editLength}
                      onChange={(e) => setEditLength(e.target.value)}
                      className={styles.inlineTextInput}
                      placeholder="Напр.: 45 см (+5 см)"
                    />
                  </div>
                  <div className={styles.editSubGroup}>
                    <label className={styles.editLabelSmall}>Размер:</label>
                    <input
                      type="text"
                      value={editSize}
                      onChange={(e) => setEditSize(e.target.value)}
                      className={styles.inlineTextInput}
                      placeholder="Напр.: 17.5 или Универсальный"
                    />
                  </div>
                </div>
                <div className={styles.editSubGroupFull}>
                  <label className={styles.editLabelSmall}>Другое / Дополнительно:</label>
                  <input
                    type="text"
                    value={editExtraDetails}
                    onChange={(e) => setEditExtraDetails(e.target.value)}
                    className={styles.inlineTextInput}
                    placeholder="Напр.: Замок: карабин с фирменной гравировкой"
                  />
                </div>
              </div>

              {/* Наличие и дата появления (Требование 2) */}
              <div className={styles.stockConfigCard}>
                <label className={styles.checkboxWrapper}>
                  <input
                    type="checkbox"
                    checked={editInStock}
                    onChange={(e) => setEditInStock(e.target.checked)}
                  />
                  <span className={styles.checkboxTitle}>Товар в наличии</span>
                </label>

                {!editInStock && (
                  <div className={styles.expectedDateEditBlock}>
                    <label className={styles.expectedDateLabel}>
                      <Clock size={15} />
                      <span>Когда товар появится в наличии:</span>
                    </label>
                    <input
                      type="date"
                      value={editExpectedDate}
                      onChange={(e) => setEditExpectedDate(e.target.value)}
                      className={styles.expectedDateInput}
                    />
                    <span className={styles.dateHelperText}>
                      Покупатели увидят аккуратный лейбл с датой поступления на карточке и странице товара
                    </span>
                  </div>
                )}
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

              {/* Кнопки сохранения, отмены и УДАЛЕНИЯ товара (Требование 4) */}
              <div className={styles.editActionsBar}>
                <div className={styles.leftEditActions}>
                  <button 
                    type="submit" 
                    className={styles.saveProductBtn} 
                    disabled={saving || deleting}
                  >
                    <Save size={18} />
                    <span>{saving ? 'Сохранение...' : 'Сохранить изменения'}</span>
                  </button>
                  <button 
                    type="button" 
                    className={styles.cancelProductBtn} 
                    onClick={handleCancelEdit}
                    disabled={saving || deleting}
                  >
                    <X size={18} />
                    <span>Отмена</span>
                  </button>
                </div>

                {/* Кнопка удаления товара прямо на странице редактирования */}
                <button
                  type="button"
                  className={styles.deleteProductBtn}
                  onClick={() => setShowDeleteModal(true)}
                  disabled={saving || deleting}
                  title="Удалить товар из магазина"
                >
                  <Trash2 size={16} />
                  <span>Удалить товар</span>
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
              
              {/* Блок цены с поддержкой скидок */}
              <div className={styles.priceContainer}>
                <span className={`${styles.price} ${hasProductDiscount ? styles.priceWithDiscount : ''}`}>
                  {formatPrice(product.price)}
                </span>
                {hasProductDiscount && product.old_price && (
                  <div className={styles.discountMetaInline}>
                    <span className={styles.oldPrice}>{formatPrice(product.old_price)}</span>
                    <span className={styles.discountBadge}>-{productDiscountPercent}%</span>
                  </div>
                )}
              </div>
              {hasProductDiscount && product.old_price && (
                <div className={styles.savingsNotice}>
                  Экономия: <strong>{formatPrice(product.old_price - product.price)}</strong>
                </div>
              )}

              {/* Лейбл об отсутствии товара и дате поступления */}
              {isOutOfStock && (
                <div className={styles.outOfStockNoticeCard}>
                  <div className={styles.outOfStockCardHeader}>
                    <Clock size={18} className={styles.clockIconLarge} />
                    <span className={styles.outOfStockStatusTitle}>ВРЕМЕННО НЕТ В НАЛИЧИИ</span>
                  </div>
                  {product.expected_date ? (
                    <p className={styles.expectedDateInfoText}>
                      Ожидаемая дата поступления в продажу: <strong>{formatExpectedDate(product.expected_date)}</strong>
                    </p>
                  ) : (
                    <p className={styles.expectedDateInfoText}>
                      Изделие находится в мастерской. Скоро будет доступно к заказу.
                    </p>
                  )}
                </div>
              )}
              
              <div className={styles.description}>
                {product.description || 'Изысканное дизайнерское украшение ручной работы из натуральных полудрагоценных камней.'}
              </div>

              {/* Характеристики изделия (Материал, Вес, Длина, Размер, Другое) */}
              {hasSpecifications && (
                <div className={styles.specificationsCard}>
                  <h3 className={styles.specificationsHeading}>Характеристики изделия</h3>
                  <div className={styles.specificationsList}>
                    {product.material && (
                      <div className={styles.specRow}>
                        <span className={styles.specKey}>Материал</span>
                        <span className={styles.specDots}></span>
                        <span className={styles.specVal}>{product.material}</span>
                      </div>
                    )}
                    {product.weight && (
                      <div className={styles.specRow}>
                        <span className={styles.specKey}>Вес</span>
                        <span className={styles.specDots}></span>
                        <span className={styles.specVal}>{product.weight}</span>
                      </div>
                    )}
                    {product.length && (
                      <div className={styles.specRow}>
                        <span className={styles.specKey}>Длина</span>
                        <span className={styles.specDots}></span>
                        <span className={styles.specVal}>{product.length}</span>
                      </div>
                    )}
                    {product.size && (
                      <div className={styles.specRow}>
                        <span className={styles.specKey}>Размер</span>
                        <span className={styles.specDots}></span>
                        <span className={styles.specVal}>{product.size}</span>
                      </div>
                    )}
                    {product.extra_details && (
                      <div className={styles.specRow}>
                        <span className={styles.specKey}>Дополнительно</span>
                        <span className={styles.specDots}></span>
                        <span className={styles.specVal}>{product.extra_details}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className={styles.features}>
                <div className={styles.featureItem}>
                  <Sparkles size={18} className={styles.featureIcon} />
                  <span>100% ручная авторская работа</span>
                </div>
                <div className={styles.featureItem}>
                  <Truck size={18} className={styles.featureIcon} />
                  <span>Бесплатная доставка при заказе от 50 000 ₸</span>
                </div>
                <div className={styles.featureItem}>
                  <ShieldCheck size={18} className={styles.featureIcon} />
                  <span>Фирменная подарочная упаковка в комплекте</span>
                </div>
              </div>
              
              <div className={styles.actions}>
                {!isOutOfStock && (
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
                )}

                {!isOutOfStock ? (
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
                ) : (
                  <div className={styles.outOfStockActionBtn}>
                    <Clock size={18} />
                    <span>Ожидается поступление {product.expected_date ? `(${formatExpectedDate(product.expected_date)})` : ''}</span>
                  </div>
                )}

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

      {/* Модальное окно подтверждения удаления товара (Требование 4) */}
      {isAdmin && showDeleteModal && (
        <div className={styles.modalOverlay} onClick={() => !deleting && setShowDeleteModal(false)}>
          <div className={styles.deleteModalCard} onClick={(e) => e.stopPropagation()}>
            <AlertCircle size={44} className={styles.deleteModalIcon} />
            <h3 className={styles.deleteModalTitle}>Удалить товар из магазина?</h3>
            <p className={styles.deleteModalText}>
              Вы собираетесь безвозвратно удалить украшение <strong>«{product.name}»</strong>. 
              Товар будет стёрт из каталога и базы данных.
            </p>
            <div className={styles.deleteModalButtons}>
              <button
                type="button"
                className={styles.cancelModalBtn}
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Отмена
              </button>
              <button
                type="button"
                className={styles.confirmDeleteBtn}
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                <Trash2 size={16} />
                <span>{deleting ? 'Удаление...' : 'Да, удалить'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Иконка изменения товара внизу справа для администратора */}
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
