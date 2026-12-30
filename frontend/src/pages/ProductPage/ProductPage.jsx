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
import { Check, Pencil, Save, AlertCircle, ChevronLeft, ChevronRight, Clock, Trash2, Plus, Star, GripVertical } from 'lucide-react';
import { ShieldCheck, Heart, X } from '../../components/Icons/Icons';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import ProductGallery from './ProductGallery';
import { wearWith } from '../../utils/useStorefront';
import { categoryTitle } from '../../utils/useStorefront';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, formatExpectedDate, descriptionParagraphs, isOneOfAKind } from '../../utils/format';
import styles from './ProductPage.module.css';

// Варианты покупки в форме редактирования: «Комплект — 110000» по строке
const optionsToText = (options) =>
  (Array.isArray(options) ? options : []).map((o) => `${o.label} — ${o.price}`).join('\n');
const textToOptions = (text) =>
  String(text || '')
    .split('\n')
    .map((line) => {
      const m = line.trim().match(/^(.+?)\s*[—–:-]\s*([\d\s.,]+)\s*(₸|тг)?$/i);
      if (!m) return null;
      const price = Number(m[2].replace(/[^\d]/g, ''));
      return m[1].trim() && price > 0 ? { label: m[1].trim().slice(0, 80), price } : null;
    })
    .filter(Boolean)
    .slice(0, 8);

const ProductPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToCart, openCart } = useCart();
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
  const [editOptions, setEditOptions] = useState('');
  // Выбранные изделия комплекта: можно взять несколько (например, сотуар и серьги без браслета)
  const [picked, setPicked] = useState([]);
  const [focusLabel, setFocusLabel] = useState(null);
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
  const buyRef = useRef(null);
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const [openSection, setOpenSection] = useState('details');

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

  // Нижняя панель покупки на телефоне: появляется, когда основная кнопка ушла с экрана
  useEffect(() => {
    const el = buyRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setShowStickyBuy(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadingProduct, isEditing, id]);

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
      setEditOptions(optionsToText(product.options));
      setEditOldPrice(product.old_price ? String(product.old_price) : '');
      setEditDiscountPercent(product.discount_percent ? String(product.discount_percent) : '');
    }
  }, [product]);

  // Заголовок вкладки и описание для поисковиков — у каждого изделия своё
  useEffect(() => {
    if (!product) return undefined;
    const meta = document.querySelector('meta[name="description"]');
    const prevDesc = meta?.getAttribute('content');
    document.title = `${product.name} — купить в Астане | Aru Stone`;
    if (meta && product.description) meta.setAttribute('content', product.description.slice(0, 160));
    return () => {
      document.title = 'Украшения ручной работы в Астане — Aru Stone';
      if (meta && prevDesc) meta.setAttribute('content', prevDesc);
    };
  }, [product]);

  // Другой товар — снова первый вариант (обычно «Комплект»); из раздела каталога
  // можно прийти сразу к изделию комплекта: /product/25?option=Колье
  const optionFromUrl = searchParams.get('option');
  useEffect(() => {
    const all = Array.isArray(product?.options) ? product.options : [];
    const opts = all.filter((o) => !o.set_only);
    const fromUrl = optionFromUrl && opts.some((o) => o.label === optionFromUrl) ? optionFromUrl : null;
    setPicked(fromUrl ? [fromUrl] : opts.length ? [opts[0].label] : []);
    // изделие «только в комплекте»: показываем его фото, а выбран весь комплект
    const setOnlyFromUrl = optionFromUrl && all.some((o) => o.label === optionFromUrl && o.set_only);
    setFocusLabel(fromUrl || (setOnlyFromUrl ? optionFromUrl : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  // Синхронизация флага edit из URL строго при наличии прав администратора
  useEffect(() => {
    setIsEditing(Boolean(isEditFromUrl && isAdmin));
    if (!isAdmin) {
      setShowDeleteModal(false);
    }
  }, [isEditFromUrl, isAdmin]);

  const fav = product ? isFavorite(product.id) : false;
  const isOutOfStock = product ? (product.in_stock === false) : false;
  const allOptions = Array.isArray(product?.options) ? product.options : [];
  const productOptions = allOptions.filter((o) => !o.set_only);
  const SET_LABEL = 'Комплект';
  const selectedOptions = productOptions.filter((o) => picked.includes(o.label));
  const hasOptions = productOptions.length > 0;
  const displayPrice = hasOptions
    ? selectedOptions.reduce((sum, o) => sum + o.price, 0)
    : product?.price;
  const priceFrom = selectedOptions.some((o) => o.price_from);
  const singleTitled =
    selectedOptions.length === 1 && selectedOptions[0].title && selectedOptions[0].label !== 'Комплект' ? selectedOptions[0] : null;
  const focusOption = allOptions.find((o) => o.label === focusLabel) || null;
  const focusSetOnly = focusOption && focusOption.set_only ? focusOption : null;

  // Нажатие на изделие добавляет или убирает его; «Комплект» — сразу всё по цене комплекта.
  // Если выбраны все изделия по отдельности, выгоднее комплект — переключаемся на него.
  const toggleOption = (label) => {
    const setOpt = productOptions.find((o) => o.label === SET_LABEL);
    if (label === SET_LABEL) {
      setPicked([SET_LABEL]);
      setFocusLabel(SET_LABEL);
      return;
    }
    const without = picked.filter((l) => l !== SET_LABEL);
    let next = without.includes(label) ? without.filter((l) => l !== label) : [...without, label];
    if (next.length === 0) return; // хотя бы одно изделие остаётся выбранным
    const parts = productOptions.filter((o) => o.label !== SET_LABEL && !o.price_from).map((o) => o.label);
    if (setOpt && parts.length > 1 && parts.every((l) => next.includes(l))) next = [SET_LABEL];
    setPicked(next);
    setFocusLabel(next.includes(label) ? label : next[next.length - 1]);
  };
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
    const ok = hasOptions
      ? selectedOptions.map((opt) => addToCart(product, quantity, opt)).some(Boolean)
      : addToCart(product, quantity, null);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
      openCart();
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
      setEditOptions(optionsToText(product.options));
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
        options: textToOptions(editOptions).map((o) => {
          const prev = (product.options || []).find((p) => p.label === o.label);
          // фото, раздел и название изделия сохраняются — меняются только название варианта и цена
          return prev ? { ...prev, ...o } : o;
        }),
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

  const pairedProducts = wearWith(product, productsList);
  const pairedIds = new Set(pairedProducts.map((p) => p.id));
  const relatedProducts = productsList
    .filter(p => p.id !== product.id && !pairedIds.has(p.id) && (p.category === product.category || p.collection === product.collection))
    // Сертификаты не подмешиваем к украшениям, только к другим сертификатам
    .filter(p => (p.category === 'СЕРТИФИКАТЫ') === (product.category === 'СЕРТИФИКАТЫ'))
    .sort((a, b) => (product.category === 'СЕРТИФИКАТЫ' ? a.price - b.price : 0))
    .slice(0, 4);

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Навигация">
        <Link to="/catalog" className={styles.backLink}>
          Каталог
        </Link>
        <span className={styles.divider}>/</span>
        {canEdit ? (
          <span className={styles.editingTag}>[Режим редактирования товара]</span>
        ) : (
          <Link
            to={`/catalog?category=${encodeURIComponent(product.category)}`}
            className={styles.currentCategory}
          >
            {categoryTitle(product.category)}
          </Link>
        )}
      </nav>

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
          {!canEdit ? (
            <ProductGallery
              images={productImages}
              name={product.name}
              outOfStock={isOutOfStock}
              contain={product.category === 'СЕРТИФИКАТЫ'}
              focusSrc={focusOption?.image || null}
            />
          ) : (
          <>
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
          </>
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
                      placeholder="Напр.: Малахит, гематит"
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
                <div className={styles.editSubGroupFull}>
                  <label className={styles.editLabelSmall}>
                    Варианты покупки — по одному в строке «Название — цена» (пусто — без вариантов):
                  </label>
                  <textarea
                    value={editOptions}
                    onChange={(e) => setEditOptions(e.target.value)}
                    className={styles.inlineTextInput}
                    rows={4}
                    placeholder={'Комплект — 110000\nЧокер — 55000\nСерьги — 40000'}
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
              <h1 className={styles.productName}>
                {singleTitled ? singleTitled.title : product.name}
              </h1>
              {singleTitled && (
                <button
                  type="button"
                  className={styles.fromSetLink}
                  onClick={() => toggleOption(productOptions.some((o) => o.label === SET_LABEL) ? SET_LABEL : productOptions[0].label)}
                >
                  Из комплекта «{product.name}»
                </button>
              )}

              {/* Цена (со скидкой, если она есть) */}
              <div className={styles.priceContainer}>
                <span className={`${styles.price} ${hasProductDiscount && !hasOptions ? styles.priceWithDiscount : ''}`}>
                  {priceFrom ? 'от ' : ''}
                  {formatPrice(displayPrice)}
                </span>
                {hasProductDiscount && !hasOptions && product.old_price && (
                  <span className={styles.discountMetaInline}>
                    <span className={styles.oldPrice}>{formatPrice(product.old_price)}</span>
                    <span className={styles.discountBadge}>−{productDiscountPercent}%</span>
                  </span>
                )}
              </div>

              {product.material && <p className={styles.materialLine}>{product.material}</p>}

              {focusSetOnly && (
                <p className={styles.optionsHint}>
                  {focusSetOnly.title || focusSetOnly.label} — продаётся только в составе комплекта
                </p>
              )}

              {productOptions.length > 1 && !isOutOfStock && (
                <>
                <p className={styles.optionsHint}>
                  {productOptions.some((o) => o.label === SET_LABEL)
                    ? 'Комплект целиком или любые изделия на выбор — можно несколько'
                    : 'Можно выбрать несколько'}
                </p>
                <div
                  className={`${styles.options} ${
                    productOptions.length > 4 || productOptions.some((o) => o.label.length > 12) ? styles.optionsWide : ''
                  }`}
                  role="group"
                  aria-label="Что купить"
                >
                  {productOptions.map((opt) => {
                    const active = picked.includes(opt.label);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="checkbox"
                        aria-checked={active}
                        className={`${styles.option} ${active ? styles.optionActive : ''}`}
                        onClick={() => toggleOption(opt.label)}
                      >
                        <span className={styles.optionCheck} aria-hidden="true" />
                        <span className={styles.optionLabel}>{opt.label}</span>
                        <span className={styles.optionPrice}>
                          {opt.price_from ? 'от ' : ''}
                          {formatPrice(opt.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                </>
              )}

              <div className={styles.description}>
                {descriptionParagraphs(product.description || 'Украшение ручной работы из натуральных камней.').map(
                  (para, i) => (
                    <p key={i} className={para.bullet ? styles.descBullet : undefined}>
                      {para.text}
                    </p>
                  )
                )}
              </div>

              {/* Нет в наличии — дата поступления */}
              {isOutOfStock && (
                <div className={styles.outOfStockNoticeCard}>
                  <Clock size={16} strokeWidth={1.25} />
                  <p>
                    {product.expected_date ? (
                      <>
                        Временно нет в наличии. Ожидается{' '}
                        <strong>{formatExpectedDate(product.expected_date)}</strong>.
                      </>
                    ) : (
                      'Временно нет в наличии — изделие в мастерской и скоро вернётся.'
                    )}
                  </p>
                </div>
              )}

              <div className={styles.actions} ref={buyRef}>
                {!isOutOfStock && !isOneOfAKind(product) && (
                  <div className={styles.qtySelector} aria-label="Количество">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className={styles.qtyBtn}
                      aria-label="Уменьшить количество"
                    >
                      −
                    </button>
                    <span className={styles.qtyNum}>{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(100, quantity + 1))}
                      className={styles.qtyBtn}
                      aria-label="Увеличить количество"
                    >
                      +
                    </button>
                  </div>
                )}

                {!isOutOfStock ? (
                  <button
                    type="button"
                    className={`btn ${styles.addToCartBtn} ${added ? styles.addToCartBtnSuccess : ''}`}
                    onClick={handleAddToCart}
                  >
                    {added ? (
                      <>
                        <Check size={16} strokeWidth={1.5} /> Добавлено
                      </>
                    ) : (
                      'Добавить в корзину'
                    )}
                  </button>
                ) : (
                  <div className={styles.outOfStockActionBtn}>
                    Ожидается поступление
                    {product.expected_date ? ` · ${formatExpectedDate(product.expected_date)}` : ''}
                  </div>
                )}

                <button
                  type="button"
                  className={`${styles.favBtn} ${fav ? styles.favBtnOn : ''}`}
                  onClick={() => toggleFavorite(product)}
                  aria-pressed={fav}
                  aria-label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
                  title={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
                >
                  <Heart size={18} strokeWidth={1.25} fill={fav ? 'currentColor' : 'none'} />
                </button>
              </div>

              <ul className={styles.assurance}>
                <li>Ручная работа</li>
                <li>Доставка по Астане бесплатно от 50 000 ₸</li>
                <li>Подарочная упаковка</li>
              </ul>


              {/* Подробности — раскрывающиеся разделы */}
              <div className={styles.accordion}>
                {[
                  {
                    id: 'details',
                    title: 'Материалы и характеристики',
                    body: hasSpecifications ? (
                      <dl className={styles.specList}>
                        {product.material && (
                          <div className={styles.specRow}>
                            <dt>Материал</dt>
                            <dd>{product.material}</dd>
                          </div>
                        )}
                        {product.length && (
                          <div className={styles.specRow}>
                            <dt>Длина</dt>
                            <dd>{product.length}</dd>
                          </div>
                        )}
                        {product.size && (
                          <div className={styles.specRow}>
                            <dt>Размер</dt>
                            <dd>{product.size}</dd>
                          </div>
                        )}
                        {product.weight && (
                          <div className={styles.specRow}>
                            <dt>Вес</dt>
                            <dd>{product.weight}</dd>
                          </div>
                        )}
                        {product.extra_details && (
                          <div className={styles.specRow}>
                            <dt>Дополнительно</dt>
                            <dd>{product.extra_details}</dd>
                          </div>
                        )}
                        <div className={styles.specRow}>
                          <dt>Раздел</dt>
                          <dd>{categoryTitle(product.category)}</dd>
                        </div>
                      </dl>
                    ) : (
                      <p>Украшение ручной работы. Подробности о камнях и размере уточним в Instagram или по телефону.</p>
                    ),
                  },
                  {
                    id: 'delivery',
                    title: 'Доставка и упаковка',
                    body: (
                      <>
                        <p>
                          Курьером по Астане — бесплатно при заказе от 50 000 ₸, иначе по тарифу. Самовывоз из шоурума на Сарыарке, 4 — бесплатно. По Казахстану — СДЭК
                          и Рика, до двери или в пункт выдачи за 2–5 рабочих дней.
                        </p>
                        <p>Каждое украшение упаковываем в фирменную подарочную упаковку.</p>
                        <p>
                          <Link to="/delivery" className={styles.inlineLink}>
                            Подробнее о доставке и возврате
                          </Link>
                        </p>
                      </>
                    ),
                  },
                  {
                    id: 'care',
                    title: 'Уход за украшением',
                    body: (
                      <>
                        <p>
                          Надевайте украшение после духов и крема, снимайте перед душем, бассейном и спортом. Вода и
                          косметика тускнят камни и фурнитуру.
                        </p>
                        <p>
                          Храните отдельно от других украшений, в мешочке или футляре, и протирайте мягкой сухой
                          тканью.
                        </p>
                      </>
                    ),
                  },
                ].map((sec) => {
                  const open = openSection === sec.id;
                  return (
                    <div key={sec.id} className={`${styles.accItem} ${open ? styles.accOpen : ''}`}>
                      <button
                        type="button"
                        className={styles.accHead}
                        onClick={() => setOpenSection(open ? null : sec.id)}
                        aria-expanded={open}
                      >
                        <span>{sec.title}</span>
                        <span className={styles.accIcon} aria-hidden="true" />
                      </button>
                      <div className={styles.accBody}>
                        <div className={styles.accInner}>{sec.body}</div>
                      </div>
                    </div>
                  );
                })}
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

      {pairedProducts.length > 0 && (
        <section className={styles.relatedSection} aria-labelledby="wear-with">
          <div className={styles.relatedHead}>
            <span className="eyebrow">Образ целиком</span>
            <h2 id="wear-with" className={styles.relatedTitle}>С этим носят</h2>
          </div>
          <div className={styles.relatedGrid}>
            {pairedProducts.map((p, i) => (
              <div key={p.listKey || p.id} data-reveal style={{ '--reveal-delay': `${i * 80}ms` }}>
                <CatalogCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {relatedProducts.length > 0 && (
        <section className={styles.relatedSection}>
          <div className={styles.relatedHead}>
            <span className="eyebrow">Коллекция</span>
            <h2 className={styles.relatedTitle}>Вам может понравиться</h2>
          </div>
          <div className={styles.relatedGrid}>
            {relatedProducts.map((relProduct, i) => (
              <div key={relProduct.id} data-reveal style={{ '--reveal-delay': `${i * 80}ms` }}>
                <CatalogCard product={relProduct} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Панель покупки внизу экрана на телефоне */}
      {!canEdit && !isOutOfStock && (
        <div className={`${styles.stickyBuy} ${showStickyBuy ? styles.stickyBuyVisible : ''}`} aria-hidden={!showStickyBuy}>
          <div className={styles.stickyInfo}>
            <span className={styles.stickyName}>
              {product.name}
              {selectedOptions.length ? ` · ${selectedOptions.map((o) => o.label).join(', ')}` : ''}
            </span>
            <span className={styles.stickyPrice}>
              {priceFrom ? 'от ' : ''}
              {formatPrice(displayPrice)}
            </span>
          </div>
          <button
            type="button"
            className="btn"
            onClick={handleAddToCart}
            tabIndex={showStickyBuy ? 0 : -1}
          >
            {added ? 'Добавлено' : 'В корзину'}
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductPage;
