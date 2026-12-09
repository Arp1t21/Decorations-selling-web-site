import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts } from '../../services/api';
import { categories, collections } from '../../data/products';
import CategorySidebar from '../../components/CategorySidebar/CategorySidebar';
import SearchBar from '../../components/SearchBar/SearchBar';
import ProductCard from '../../components/ProductCard/ProductCard';
import styles from './CatalogPage.module.css';

const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryQuery = searchParams.get('category') || 'Все';
  const searchQuery = searchParams.get('q') || '';
  const sortOrder = searchParams.get('sort') || 'default';
  const collectionParam = searchParams.get('collection') || '';

  const selectedCollections = useMemo(
    () => (collectionParam ? collectionParam.split(',').filter(Boolean) : []),
    [collectionParam]
  );

  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const availableCollections = useMemo(() => {
    const custom = productsList.map((p) => p.collection).filter(Boolean);
    return Array.from(new Set([...collections, ...custom]));
  }, [productsList]);

  useEffect(() => {
    const label =
      categoryQuery === 'Все'
        ? 'Каталог украшений'
        : categoryQuery.charAt(0) + categoryQuery.slice(1).toLowerCase();
    document.title = `${label} — Aru Stone`;
    return () => {
      document.title = 'Aru Stone — Украшения ручной работы';
    };
  }, [categoryQuery]);

  const updateParam = (key, value, defaultValue = '') => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (cat) => {
    updateParam('category', cat, 'Все');
  };

  const handleSearchChange = (q) => {
    updateParam('q', q, '');
  };

  const handleSortChange = (sort) => {
    updateParam('sort', sort, 'default');
  };

  const handleCollectionToggle = (col) => {
    const nextCols = selectedCollections.includes(col)
      ? selectedCollections.filter((c) => c !== col)
      : [...selectedCollections, col];
    updateParam('collection', nextCols.join(','), '');
  };

  const filteredProducts = useMemo(() => {
    let result = productsList;

    const q = searchQuery.trim().toLowerCase();

    if (categoryQuery === 'Все') {
      // Сертификаты показываются только в своём разделе (и находятся через поиск)
      if (!q) result = result.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
    } else {
      if (categoryQuery === 'СКИДКИ') {
        result = result.filter(
          (p) =>
            (p.old_price && p.old_price > p.price) ||
            (p.discount_percent && p.discount_percent > 0) ||
            p.category === 'СКИДКИ'
        );
      } else {
        result = result.filter((p) => p.category === categoryQuery);
      }
    }

    if (q) {
      result = result.filter((p) => {
        const haystack = [p.name, p.material, p.description, p.collection, p.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }

    if (selectedCollections.length > 0) {
      result = result.filter((p) => selectedCollections.includes(p.collection));
    }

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
  }, [productsList, categoryQuery, searchQuery, selectedCollections, sortOrder]);

  const pageHeading =
    categoryQuery === 'Все'
      ? 'ДИЗАЙНЕРСКИЕ ЮВЕЛИРНЫЕ УКРАШЕНИЯ'
      : categoryQuery === 'СКИДКИ'
        ? 'УКРАШЕНИЯ СО СКИДКОЙ'
        : categoryQuery;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{pageHeading}</h1>
      </div>
      <div className={styles.catalogLayout}>
        <CategorySidebar
          categories={categories}
          collections={availableCollections}
          selectedCategory={categoryQuery}
          onCategoryChange={handleCategoryChange}
          selectedCollections={selectedCollections}
          onCollectionChange={handleCollectionToggle}
        />
        <div className={styles.productsSection}>
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
          />
          {loading ? (
            <div className={styles.noResults}>Загрузка украшений...</div>
          ) : filteredProducts.length > 0 ? (
            <div className={styles.productsGrid}>
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className={styles.noResults}>
              Товары не найдены. Попробуйте изменить параметры поиска или фильтра.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CatalogPage;
