import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, List, ChevronDown, Search, X, ArrowUp } from 'lucide-react';
import { fetchProducts } from '../../services/api';
import { categories, collections } from '../../data/products';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import FilterDrawer from './FilterDrawer';
import styles from './CatalogPage.module.css';

const SORTS = [
  { value: 'default', label: 'Сначала новые' },
  { value: 'price_asc', label: 'Сначала недорогие' },
  { value: 'price_desc', label: 'Сначала дорогие' },
];

const CATEGORY_OPTIONS = ['Все', ...categories];

const categoryLabel = (cat) =>
  cat === 'Все' ? 'Все украшения' : cat.charAt(0) + cat.slice(1).toLowerCase();

const pluralGoods = (n) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} товар`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} товара`;
  return `${n} товаров`;
};

// Высота липкой шапки сайта: панель каталога прилипает сразу под ней
function useSiteHeaderHeight() {
  useLayoutEffect(() => {
    const header = document.querySelector('header');
    if (!header) return undefined;
    const set = () =>
      document.documentElement.style.setProperty('--site-header-h', `${header.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
}

// Закрытие всплывающего меню по клику снаружи и по Escape
function useDismiss(open, ref, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, ref, onClose]);
}

const CatalogPage = () => {
  useSiteHeaderHeight();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryQuery = searchParams.get('category') || 'Все';
  const searchQuery = searchParams.get('q') || '';
  const sortOrder = searchParams.get('sort') || 'default';
  const collectionParam = searchParams.get('collection') || '';
  const priceMin = Number(searchParams.get('price_min')) || null;
  const priceMax = Number(searchParams.get('price_max')) || null;
  const inStockOnly = searchParams.get('in_stock') === '1';

  const selectedCollections = useMemo(
    () => (collectionParam ? collectionParam.split(',').filter(Boolean) : []),
    [collectionParam]
  );

  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [menu, setMenu] = useState(null); // 'category' | 'sort' | null
  const [searchOpen, setSearchOpen] = useState(Boolean(searchQuery));
  const [showTop, setShowTop] = useState(false);
  // Текст поиска живёт в поле, а в адрес страницы попадает с задержкой 200 мс
  const [searchText, setSearchText] = useState(searchQuery);

  const categoryRef = useRef(null);
  const sortRef = useRef(null);
  const searchInputRef = useRef(null);

  useDismiss(menu === 'category', categoryRef, () => setMenu(null));
  useDismiss(menu === 'sort', sortRef, () => setMenu(null));

  useEffect(() => {
    let active = true;
    fetchProducts({}, { fallbackOnError: true, storefront: true })
      .then((data) => {
        if (active) setProductsList(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.title = `${categoryQuery === 'Все' ? 'Каталог украшений' : categoryLabel(categoryQuery)} — Aru Stone`;
    return () => {
      document.title = 'Aru Stone — Украшения ручной работы';
    };
  }, [categoryQuery]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 1200);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus({ preventScroll: true });
  }, [searchOpen]);

  useEffect(() => {
    if (searchText === searchQuery) return undefined;
    const t = setTimeout(() => setParams({ q: searchText.trim() ? searchText : null }), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Функциональное обновление: при быстром наборе в поиске не теряются буквы
  const setParams = (changes) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === null || value === undefined || value === '' || value === false) next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      },
      { replace: true }
    );
  };

  const availableCollections = useMemo(() => {
    const custom = productsList.map((p) => p.collection).filter(Boolean);
    return Array.from(new Set([...collections, ...custom]));
  }, [productsList]);

  // Товары текущего раздела и поиска — от них считаются границы цены в фильтре
  const scopedProducts = useMemo(() => {
    let result = productsList;
    const q = searchQuery.trim().toLowerCase();

    if (categoryQuery === 'Все') {
      // Сертификаты показываются только в своём разделе (и находятся через поиск)
      if (!q) result = result.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
    } else {
      result = result.filter((p) => p.category === categoryQuery);
    }

    if (q) {
      result = result.filter((p) =>
        [p.name, p.material, p.description, p.collection, p.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }
    return result;
  }, [productsList, categoryQuery, searchQuery]);

  const priceBounds = useMemo(() => {
    if (scopedProducts.length === 0) return [0, 0];
    const prices = scopedProducts.map((p) => Number(p.price) || 0);
    return [Math.floor(Math.min(...prices) / 1000) * 1000, Math.ceil(Math.max(...prices) / 1000) * 1000];
  }, [scopedProducts]);

  const filteredProducts = useMemo(() => {
    let result = scopedProducts;

    if (selectedCollections.length > 0) {
      result = result.filter((p) => selectedCollections.includes(p.collection));
    }
    if (priceMin !== null) result = result.filter((p) => p.price >= priceMin);
    if (priceMax !== null) result = result.filter((p) => p.price <= priceMax);
    if (inStockOnly) result = result.filter((p) => p.in_stock !== false);

    if (sortOrder === 'price_asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'price_desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sortOrder === 'name') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    } else if (categoryQuery === 'СЕРТИФИКАТЫ') {
      // Сертификаты по умолчанию идут по возрастанию номинала: 25 000 → 200 000
      result = [...result].sort((a, b) => a.price - b.price);
    }
    return result;
  }, [scopedProducts, selectedCollections, priceMin, priceMax, inStockOnly, sortOrder, categoryQuery]);

  const activeFilterCount =
    selectedCollections.length + (priceMin !== null || priceMax !== null ? 1 : 0) + (inStockOnly ? 1 : 0);

  const resetFilters = () =>
    setParams({ collection: null, price_min: null, price_max: null, in_stock: null });

  const pickCategory = (cat) => {
    setMenu(null);
    // Новый раздел — новые границы цены, поэтому ценовой фильтр сбрасываем
    setParams({ category: cat === 'Все' ? null : cat, price_min: null, price_max: null });
    window.scrollTo({ top: 0 });
  };

  const pickSort = (value) => {
    setMenu(null);
    setParams({ sort: value === 'default' ? null : value });
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchText('');
    setParams({ q: null });
  };

  const title = categoryQuery === 'Все' ? 'Каталог' : categoryLabel(categoryQuery);
  const currentSort = SORTS.find((s) => s.value === sortOrder) || SORTS[0];

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>
          {title}
          {!loading && <span className={styles.count}>{pluralGoods(filteredProducts.length)}</span>}
        </h1>
      </div>

      <div className={styles.toolbarWrap}>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={`${styles.tool} ${styles.toolDivider}`}
            onClick={() => setFilterOpen(true)}
            aria-label="Фильтр"
          >
            <SlidersHorizontal size={18} strokeWidth={1.5} />
            <span className={styles.toolLabelDesktop}>Фильтр</span>
            {activeFilterCount > 0 && <span className={styles.badge}>{activeFilterCount}</span>}
          </button>

          <div className={styles.menuAnchor} ref={categoryRef}>
            <button
              type="button"
              className={styles.tool}
              onClick={() => setMenu(menu === 'category' ? null : 'category')}
              aria-expanded={menu === 'category'}
              aria-haspopup="listbox"
            >
              <List size={18} strokeWidth={1.5} className={styles.toolIconNarrowHide} />
              <span>Категория</span>
            </button>
            <ul
              className={`${styles.menu} ${styles.menuLeft} ${menu === 'category' ? styles.menuOpen : ''}`}
              role="listbox"
              aria-label="Категория"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={cat === categoryQuery}
                    className={`${styles.menuItem} ${cat === categoryQuery ? styles.menuItemActive : ''}`}
                    onClick={() => pickCategory(cat)}
                    tabIndex={menu === 'category' ? 0 : -1}
                  >
                    {categoryLabel(cat)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.spacer} />

          <button
            type="button"
            className={`${styles.tool} ${searchOpen ? styles.toolActive : ''}`}
            onClick={() => (searchOpen && !searchText ? setSearchOpen(false) : setSearchOpen(true))}
            aria-label="Поиск по каталогу"
            aria-expanded={searchOpen}
          >
            <Search size={18} strokeWidth={1.5} />
            <span className={styles.toolLabelDesktop}>Поиск</span>
          </button>

          <div className={styles.menuAnchor} ref={sortRef}>
            <button
              type="button"
              className={styles.tool}
              onClick={() => setMenu(menu === 'sort' ? null : 'sort')}
              aria-expanded={menu === 'sort'}
              aria-haspopup="listbox"
            >
              <span className={styles.sortLabel}>
                <span className={styles.toolLabelDesktop}>{currentSort.label}</span>
                <span className={styles.toolLabelMobile}>Сортировка</span>
              </span>
              <ChevronDown
                size={16}
                strokeWidth={1.5}
                className={`${styles.chevron} ${menu === 'sort' ? styles.chevronUp : ''}`}
              />
            </button>
            <ul
              className={`${styles.menu} ${styles.menuRight} ${menu === 'sort' ? styles.menuOpen : ''}`}
              role="listbox"
              aria-label="Сортировка"
            >
              {SORTS.map((s) => (
                <li key={s.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={s.value === currentSort.value}
                    className={`${styles.menuItem} ${s.value === currentSort.value ? styles.menuItemActive : ''}`}
                    onClick={() => pickSort(s.value)}
                    tabIndex={menu === 'sort' ? 0 : -1}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {searchOpen && (
          <div className={styles.searchRow}>
            <Search size={16} strokeWidth={1.5} className={styles.searchIcon} />
            <input
              ref={searchInputRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              className={styles.searchInput}
              placeholder="Найти украшение, камень или коллекцию"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeSearch();
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
            />
            <button type="button" className={styles.searchClose} onClick={closeSearch} aria-label="Закрыть поиск">
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className={styles.grid} aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={styles.skeleton}>
              <div className={styles.skeletonImg} />
              <div className={styles.skeletonLine} />
              <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
            </div>
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className={styles.grid}>
          {filteredProducts.map((product) => (
            <CatalogCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Ничего не нашлось</p>
          <p className={styles.emptyText}>Попробуйте изменить фильтры или поисковый запрос.</p>
          <button
            type="button"
            className={styles.emptyBtn}
            onClick={() => {
              resetFilters();
              closeSearch();
            }}
          >
            Сбросить всё
          </button>
        </div>
      )}

      <button
        type="button"
        className={`${styles.toTop} ${showTop ? styles.toTopVisible : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
      >
        <ArrowUp size={16} strokeWidth={1.5} />
        <span>Наверх</span>
      </button>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        resultCount={filteredProducts.length}
        bounds={priceBounds}
        priceMin={priceMin}
        priceMax={priceMax}
        onPriceChange={(min, max) =>
          setParams({
            price_min: min !== null && min > priceBounds[0] ? min : null,
            price_max: max !== null && max < priceBounds[1] ? max : null,
          })
        }
        collections={availableCollections}
        selectedCollections={selectedCollections}
        onCollectionToggle={(col) => {
          const next = selectedCollections.includes(col)
            ? selectedCollections.filter((c) => c !== col)
            : [...selectedCollections, col];
          setParams({ collection: next.join(',') });
        }}
        inStockOnly={inStockOnly}
        onInStockChange={(v) => setParams({ in_stock: v ? '1' : null })}
        onReset={resetFilters}
        canReset={activeFilterCount > 0}
      />
    </div>
  );
};

export default CatalogPage;
