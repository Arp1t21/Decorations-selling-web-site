import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { Check } from 'lucide-react';
import { fetchProducts } from '../../services/api';
import { categories, collections } from '../../data/products';
import CategorySidebar from '../../components/CategorySidebar/CategorySidebar';
import SearchBar from '../../components/SearchBar/SearchBar';
import ProductCard from '../../components/ProductCard/ProductCard';
import styles from './CatalogPage.module.css';

const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const categoryQuery = searchParams.get('category') || 'Все';
  
  const [productsList, setProductsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('default');
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [successBanner, setSuccessBanner] = useState(location.state?.bannerMessage || '');

  useEffect(() => {
    fetchProducts().then(setProductsList);
  }, []);

  useEffect(() => {
    if (location.state?.bannerMessage) {
      setSuccessBanner(location.state.bannerMessage);
      const timer = setTimeout(() => setSuccessBanner(''), 4500);
      window.history.replaceState({}, document.title);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  const handleCategoryChange = (cat) => {
    if (cat === 'Все') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  const filteredProducts = useMemo(() => {
    let result = productsList;
    if (categoryQuery !== 'Все') {
      if (categoryQuery === 'СКИДКИ') {
        result = result.filter(p => 
          (p.old_price && p.old_price > p.price) || 
          (p.discount_percent && p.discount_percent > 0) || 
          p.category === 'СКИДКИ'
        );
      } else {
        result = result.filter(p => p.category === categoryQuery);
      }
    }
    if (searchQuery) {
      result = result.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    if (selectedCollections.length > 0) {
      result = result.filter(p => selectedCollections.includes(p.collection));
    }
    
    if (sortOrder === 'price_asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'price_desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sortOrder === 'name') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    }
    
    return result;
  }, [productsList, categoryQuery, searchQuery, selectedCollections, sortOrder]);

  return (
    <div>
      {successBanner && (
        <div style={{
          background: '#e8f5e9',
          color: '#2e7d32',
          border: '1px solid #c8e6c9',
          padding: '0.85rem 1.25rem',
          borderRadius: '6px',
          maxWidth: '1320px',
          margin: '1.5rem auto 0',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontFamily: 'Montserrat, sans-serif',
          fontSize: '0.9rem',
          fontWeight: 500,
          boxShadow: '0 2px 8px rgba(46, 125, 50, 0.1)',
        }}>
          <Check size={18} />
          <span>{successBanner}</span>
        </div>
      )}

      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>ДИЗАЙНЕРСКИЕ ЮВЕЛИРНЫЕ УКРАШЕНИЯ</h1>
      </div>
      <div className={styles.catalogLayout}>
        <CategorySidebar 
          categories={categories}
          collections={collections}
          selectedCategory={categoryQuery}
          onCategoryChange={handleCategoryChange}
          selectedCollections={selectedCollections}
          onCollectionChange={(col) => {
            setSelectedCollections((prev) =>
              prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
            );
          }}
        />
        <div className={styles.productsSection}>
          <SearchBar 
            searchQuery={searchQuery} 
            onSearchChange={setSearchQuery} 
            sortOrder={sortOrder} 
            onSortChange={setSortOrder} 
          />
          {filteredProducts.length > 0 ? (
            <div className={styles.productsGrid}>
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className={styles.noResults}>
              Товары не найдены. Попробуйте изменить параметры поиска.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CatalogPage;
