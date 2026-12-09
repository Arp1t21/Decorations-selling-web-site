import styles from './CategorySidebar.module.css';

function CategorySidebar({
  categories,
  collections,
  selectedCategory,
  selectedCollections,
  onCategoryChange,
  onCollectionChange,
}) {
  const handleKeyActivate = (e, category) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCategoryChange(category);
    }
  };

  return (
    <aside className={styles.sidebar}>
      <ul className={styles.categoryList}>
        <li
          role="button"
          tabIndex={0}
          className={`${styles.categoryItem} ${selectedCategory === 'Все' ? styles.categoryItemActive : ''}`}
          onClick={() => onCategoryChange('Все')}
          onKeyDown={(e) => handleKeyActivate(e, 'Все')}
        >
          Все
        </li>
        {categories.map((cat) => (
          <li
            key={cat}
            role="button"
            tabIndex={0}
            className={`${styles.categoryItem} ${selectedCategory === cat ? styles.categoryItemActive : ''}`}
            onClick={() => onCategoryChange(cat)}
            onKeyDown={(e) => handleKeyActivate(e, cat)}
          >
            {cat}
          </li>
        ))}
      </ul>

      <h4 className={styles.collectionsTitle}>Все коллекции</h4>
      {collections.map((col) => (
        <label key={col} className={styles.collectionItem}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={selectedCollections.includes(col)}
            onChange={() => onCollectionChange(col)}
          />
          {col}
        </label>
      ))}
    </aside>
  );
}

export default CategorySidebar;
