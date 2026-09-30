import React, { useState, useEffect, useMemo } from 'react';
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
  
  const [productsList, setProductsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('default');
  const [selectedCollections, setSelectedCollections] = useState([]);

  useEffect(() => {
    fetchProducts().then(setProductsList);
  }, []);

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
      result = result.filter(p => p.category === categoryQuery);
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
