import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ChevronDown, ArrowUp } from 'lucide-react';
import { SlidersHorizontal, Search, X } from '../../components/Icons/Icons';
import { fetchProducts } from '../../services/api';
import { categories, collections } from '../../data/products';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import FilterDrawer from './FilterDrawer';
import { pluralGoods } from '../../utils/format';
import StonePicker from '../../components/StonePicker/StonePicker';
import { STONES, hasStone, mentionsStone, normalizeText, stoneFromQuery, stonesWithCounts } from '../../utils/stones';
import { inHarmony } from '../../utils/order';
import ProductFigure from '../../components/ProductFigure/ProductFigure';
import { withSetItems, newArrivals, onSale } from '../../utils/useStorefront';
import styles from './CatalogPage.module.css';

const SORTS = [
  { value: 'default', label: 'По стилю' },
  { value: 'new', label: 'Сначала новые' },
  { value: 'price_asc', label: 'Сначала недорогие' },
  { value: 'price_desc', label: 'Сначала дорогие' },
];

// «Новинки» и «Аутлет» — подборки, а не категории товаров
const CATEGORY_OPTIONS = ['Все', ...categories.flatMap((c) => (c === 'НОВИНКИ' ? [c, 'АУТЛЕТ'] : [c]))];

const categoryLabel = (cat) =>
  cat === 'Все' ? 'Все украшения' : cat.charAt(0) + cat.slice(1).toLowerCase();

// Заголовок и подзаголовок раздела
const HEADINGS = {
  Все: ['Коллекция', 'Украшения ручной работы. Каждое изделие собрано вручную в Астане.'],
  СЕРТИФИКАТЫ: ['Подарочные сертификаты', 'Номиналом от 25 000 до 200 000 ₸, в фирменном конверте.'],
  АУТЛЕТ: ['Аутлет', 'Украшения из коллекции по сниженной цене.'],
  НОВИНКИ: ['Новинки', 'Последние украшения из мастерской — то, что появилось совсем недавно.'],
  КОМПЛЕКТЫ: ['Комплекты', 'Готовые комплекты ручной работы — целиком или любые изделия из них на выбор.'],
  'КОЛЬЕ-СЕРДЦА': ['Колье-сердца', 'Один крупный камень в форме сердца на тонкой цепочке.'],
  СОТУАРЫ: ['Сотуары', 'Длинные колье: носите одной нитью, в несколько оборотов или вместе друг с другом.'],
};

// Крупный план для вставки между изделиями (собственное фото магазина)
const INTERLUDE_IMAGE = '/products/garnet-crystal-necklace-3.jpg';

// Сколько колонок у ряда после вставки: чтобы ряд не оставался с дырой
const restCols = (n) => (n >= 4 ? 4 : Math.max(2, n));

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
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryQuery = searchParams.get('category') || 'Все';
  const searchQuery = searchParams.get('q') || '';
  const sortOrder = searchParams.get('sort') || 'default';
  const collectionParam = searchParams.get('collection') || '';
  const priceMin = Number(searchParams.get('price_min')) || null;
  const priceMax = Number(searchParams.get('price_max')) || null;
  const inStockOnly = searchParams.get('in_stock') === '1';
  const stoneParam = searchParams.get('stone') || '';

  const selectedStones = useMemo(() => (stoneParam ? stoneParam.split(',').filter(Boolean) : []), [stoneParam]);

  const selectedCollections = useMemo(
    () => (collectionParam ? collectionParam.split(',').filter(Boolean) : []),
    [collectionParam]
  );

  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [menu, setMenu] = useState(null); // 'sort' | null
  const [searchOpen, setSearchOpen] = useState(Boolean(searchQuery));
  const [showTop, setShowTop] = useState(false);
  // Текст поиска живёт в поле, а в адрес страницы попадает с задержкой 200 мс
  const [searchText, setSearchText] = useState(searchQuery);

  const sortRef = useRef(null);
  const searchInputRef = useRef(null);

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

  // Выбран ровно один камень — страница становится его разделом: свой заголовок и описание
  const activeStone = selectedStones.length === 1 ? STONES.find((s) => s.key === selectedStones[0]) : null;

  useEffect(() => {
    if (activeStone) {
      document.title = `${activeStone.title}${categoryQuery === 'Все' ? '' : `, ${categoryLabel(categoryQuery).toLowerCase()}`} — украшения ручной работы в Астане | Aru Stone`;
      return () => {
        document.title = 'Украшения ручной работы в Астане — Aru Stone';
      };
    }
    document.title =
      categoryQuery === 'СЕРТИФИКАТЫ'
        ? 'Подарочные сертификаты на украшения в Астане | Aru Stone'
        : `${categoryQuery === 'Все' ? 'Каталог украшений ручной работы' : categoryLabel(categoryQuery) + ' ручной работы'} — купить в Астане | Aru Stone`;
    return () => {
      document.title = 'Украшения ручной работы в Астане — Aru Stone';
    };
  }, [categoryQuery, activeStone]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 1200);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Иконка поиска в шапке ведёт сюда с ?search=1: открываем поле, ставим курсор и показываем его
  const searchRequested = searchParams.get('search') === '1';
  useEffect(() => {
    if (!searchRequested) return;
    setSearchOpen(true);
    setParams({ search: null });
    requestAnimationFrame(() => {
      const input = searchInputRef.current;
      if (!input) return;
      input.focus({ preventScroll: true });
      const top = input.getBoundingClientRect().top + window.scrollY - 160;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchRequested]);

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

  // Со всеми изделиями из комплектов: на странице камня серьги из комплекта стоят в «Серьгах» и т.д.
  const everyProduct = useMemo(() => withSetItems(productsList), [productsList]);
  // То же для страниц камня, но без повторов: изделие с тем же фото, что и у самого комплекта, не дублируем
  const stoneProducts = useMemo(() => {
    const covers = new Set(productsList.map((p) => p.image));
    return everyProduct.filter((p) => !p.setOption || !covers.has(p.image));
  }, [productsList, everyProduct]);
  const byStone = selectedStones.length > 0;

  // Товары текущего раздела и поиска — от них считаются границы цены в фильтре
  const scopedProducts = useMemo(() => {
    let result = productsList;
    const q = searchQuery.trim().toLowerCase();
    const queryStone = q ? stoneFromQuery(q) : null;

    if (categoryQuery === 'НОВИНКИ') {
      result = newArrivals(result);
    } else if (categoryQuery === 'АУТЛЕТ') {
      result = onSale(result);
    } else if (categoryQuery === 'Все') {
      if (byStone || queryStone) result = stoneProducts;
      // Сертификаты показываются только в своём разделе (и находятся через поиск)
      if (!q) result = result.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
    } else {
      // В разделе — свои изделия и изделия из комплектов (колье из комплекта — в «Колье» и т.д.)
      result = everyProduct.filter((p) => p.category === categoryQuery);
    }

    if (q) {
      // Название камня ищем по всем его формам («бирюза» найдёт «с бирюзой»), остальное — по тексту
      const nq = normalizeText(q);
      result = result.filter((p) =>
        queryStone
          ? mentionsStone(p, queryStone.key)
          : normalizeText([p.name, p.material, p.description, p.collection, p.category].filter(Boolean).join(' ')).includes(nq)
      );
    }
    return result;
  }, [productsList, everyProduct, stoneProducts, byStone, categoryQuery, searchQuery]);

  // Камни, которые есть в текущем разделе — только их предлагаем в фильтре
  // В «Все украшения» считаем вместе с изделиями из комплектов — столько и покажет страница камня
  const availableStones = useMemo(
    () => stonesWithCounts(categoryQuery === 'Все' && !searchQuery ? stoneProducts : scopedProducts),
    [stoneProducts, scopedProducts, categoryQuery, searchQuery]
  );
  const toggleStone = (key) => {
    const next = selectedStones.includes(key) ? selectedStones.filter((k) => k !== key) : [...selectedStones, key];
    setParams({ stone: next.join(',') });
  };
  // Кружки выбирают один камень; повторное нажатие или «Все камни» снимает выбор.
  // Цена сбрасывается: у каждого камня свои границы.
  const pickStone = (key) =>
    setParams({
      stone: key && !(selectedStones.length === 1 && selectedStones[0] === key) ? key : null,
      price_min: null,
      price_max: null,
    });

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
    if (selectedStones.length > 0) {
      result = result.filter((p) => selectedStones.some((k) => hasStone(p, k)));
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
    } else if (sortOrder === 'default') {
      result = inHarmony(result);
    } else if (sortOrder === 'new') {
      result = [...result].sort((a, b) => b.id - a.id);
    }
    return result;
  }, [scopedProducts, selectedCollections, selectedStones, priceMin, priceMax, inStockOnly, sortOrder, categoryQuery]);

  const activeFilterCount =
    selectedCollections.length + selectedStones.length + (priceMin !== null || priceMax !== null ? 1 : 0) + (inStockOnly ? 1 : 0);

  const resetFilters = () =>
    setParams({ collection: null, stone: null, price_min: null, price_max: null, in_stock: null });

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

  const [title, lead] = activeStone
    ? [
        activeStone.title,
        `${categoryQuery === 'Все' ? 'Все украшения' : categoryLabel(categoryQuery)} с этим камнем, собранные вручную в Астане.`,
      ]
    : HEADINGS[categoryQuery] || [
        categoryLabel(categoryQuery),
        'Украшения ручной работы. Каждое изделие собрано вручную в Астане.',
      ];

  // Разделы, в которых есть изделия — только они попадают в навигацию.
  // Если выбран камень — только те разделы, где он есть (плюс открытый сейчас).
  const withStone = (list) =>
    selectedStones.length > 0 ? list.filter((p) => selectedStones.some((k) => hasStone(p, k))) : list;
  const everyItem = withStone(everyProduct);
  const presentCategories = CATEGORY_OPTIONS.filter(
    (c) =>
      c === 'Все' ||
      (c === categoryQuery && productsList.length > 0) ||
      (c === 'НОВИНКИ'
        ? withStone(newArrivals(productsList)).length > 0
        : c === 'АУТЛЕТ'
          ? withStone(onSale(productsList)).length > 0
          : everyItem.some((p) => p.category === c))
  );

  // Там, где изделия разных видов идут вместе («Все», «Новинки», страница камня), они разложены
  // по видам: колье отдельно, сотуары отдельно и т.д. При сортировке по цене и в поиске — общий список.
  const grouped =
    !loading && !searchQuery && sortOrder === 'default' && ['Все', 'НОВИНКИ', 'АУТЛЕТ'].includes(categoryQuery);
  const groups = grouped
    ? [...categories, ...new Set(filteredProducts.map((p) => p.category).filter((c) => !categories.includes(c)))]
        .map((cat) => ({ cat, items: filteredProducts.filter((p) => p.category === cat) }))
        .filter((g) => g.items.length > 0)
    : [];

  // Журнальная раскладка: крупное изделие + четыре рядом, вставка, остальные
  const editorial =
    !loading && !grouped && !searchQuery && categoryQuery !== 'СЕРТИФИКАТЫ' && filteredProducts.length >= 5;
  const spread = editorial ? filteredProducts.slice(0, 5) : [];
  // Фото во вставке «Мастерство» — из этого же раздела: в «Серьгах» не должно оказаться колье.
  // Берём второй снимок изделия (первый уже стоит в карточке); изделия из комплектов пропускаем.
  const interludeImage = (() => {
    if (categoryQuery === 'Все' && selectedStones.length === 0) return INTERLUDE_IMAGE;
    const pick = filteredProducts.find((p) => !p.setOption && Array.isArray(p.images) && p.images.length > 1);
    return pick ? pick.images[1] : null;
  })();
  const rest = editorial ? filteredProducts.slice(5) : filteredProducts;
  const currentSort = SORTS.find((s) => s.value === sortOrder) || SORTS[0];

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={`eyebrow ${styles.headEyebrow}`}>Aru Stone</span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lead}>{lead}</p>
        {presentCategories.length > 1 && (
          <nav className={styles.cats} aria-label="Разделы каталога">
            {presentCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.cat} ${cat === categoryQuery ? styles.catActive : ''}`}
                onClick={() => pickCategory(cat)}
                aria-current={cat === categoryQuery ? 'page' : undefined}
              >
                {cat === 'Все' ? 'Все украшения' : categoryLabel(cat)}
              </button>
            ))}
          </nav>
        )}
      </header>

      {categoryQuery !== 'СЕРТИФИКАТЫ' && (
        <section className={styles.stones} aria-labelledby="stone-picker-title">
          <div className={styles.stonesHead}>
            <h2 id="stone-picker-title" className={styles.stonesTitle}>
              Выберите камень
            </h2>
            {selectedStones.length > 0 && (
              <button type="button" className={styles.groupLink} onClick={() => pickStone(null)}>
                Сбросить
              </button>
            )}
          </div>
          <StonePicker stones={availableStones} loading={loading} selected={selectedStones} onPick={pickStone} />
        </section>
      )}

      <div className={styles.toolbarWrap}>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={`${styles.tool} ${styles.toolDivider}`}
            onClick={() => setFilterOpen(true)}
            aria-label="Фильтр"
          >
            <SlidersHorizontal size={20} strokeWidth={1.2} />
            <span className={styles.toolLabelDesktop}>Фильтр</span>
            {activeFilterCount > 0 && <span className={styles.badge}>{activeFilterCount}</span>}
          </button>

          <span className={styles.resultCount} aria-live="polite">
            {loading ? '' : pluralGoods(filteredProducts.length)}
          </span>

          <div className={styles.spacer} />

          <button
            type="button"
            className={`${styles.tool} ${searchOpen ? styles.toolActive : ''}`}
            onClick={() => (searchOpen && !searchText ? setSearchOpen(false) : setSearchOpen(true))}
            aria-label="Поиск по каталогу"
            aria-expanded={searchOpen}
          >
            <Search size={20} strokeWidth={1.2} />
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
              <X size={20} strokeWidth={1.2} />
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
      ) : grouped && groups.length > 0 ? (
        groups.map(({ cat, items }) => (
          <section key={cat} className={styles.group} aria-labelledby={`group-${cat}`}>
            <header className={styles.groupHead}>
              <h2 id={`group-${cat}`} className={styles.groupTitle}>
                {categoryLabel(cat)}
              </h2>
              {categoryQuery === 'Все' && (
                <button type="button" className={styles.groupLink} onClick={() => pickCategory(cat)}>
                  Весь раздел
                </button>
              )}
            </header>
            <div className={`${styles.grid} ${styles.groupGrid}`}>
              {items.map((product, i) => (
                <div key={product.listKey || product.id} data-reveal style={{ '--reveal-delay': `${(i % 4) * 70}ms` }}>
                  <CatalogCard product={product} />
                </div>
              ))}
            </div>
          </section>
        ))
      ) : filteredProducts.length > 0 ? (
        <>
          {editorial && (
            <div className={styles.spread}>
              {spread.map((product, i) => (
                <div
                  key={product.listKey || product.id}
                  className={i === 0 ? styles.feature : undefined}
                  data-reveal
                  style={{ '--reveal-delay': `${i * 80}ms` }}
                >
                  <CatalogCard product={product} variant={i === 0 ? 'feature' : undefined} />
                </div>
              ))}
            </div>
          )}

          {editorial && rest.length > 0 && interludeImage && (
            <section className={styles.interlude} aria-label="Мастерство">
              <ProductFigure
                image={interludeImage}
                ratio="4 / 5"
                sizes="(max-width: 767px) 100vw, 50vw"
              />
              <div className={styles.interludeText}>
                <span className="eyebrow" data-reveal>Мастерство</span>
                <p className={styles.interludeQuote} data-reveal>
                  Каждое украшение собирается вручную — <em>бусина за бусиной</em>, пока камни не займут свои места.
                </p>
                <div data-reveal>
                  <Link to="/about" className="link-line">О бренде</Link>
                </div>
              </div>
            </section>
          )}

          {rest.length > 0 && (
            <div
              className={styles.grid}
              style={(() => {
                const cols = categoryQuery === 'СЕРТИФИКАТЫ' ? 3 : editorial ? restCols(rest.length) : 4;
                return { '--cols': cols, '--cols-md': Math.min(cols, 3) };
              })()}
            >
              {rest.map((product, i) => (
                <div key={product.listKey || product.id} data-reveal style={{ '--reveal-delay': `${(i % 4) * 70}ms` }}>
                  <CatalogCard product={product} />
                </div>
              ))}
            </div>
          )}
        </>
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
        stones={availableStones}
        selectedStones={selectedStones}
        onStoneToggle={toggleStone}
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
