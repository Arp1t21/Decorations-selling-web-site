import styles from './CategorySidebar.module.css';

function CategorySidebar({
  categories,
  collections,
  selectedCategory,
  selectedCollections,
  onCategoryChange,
  onCollectionChange,
}) {
  return (
    <aside className={styles.sidebar}>
      <ul className={styles.categoryList}>
        <li
          className={`${styles.categoryItem} ${selectedCategory === 'Все' ? styles.categoryItemActive : ''}`}
          onClick={() => onCategoryChange('Все')}
        >
          Все
        </li>
        {categories.map((cat) => (
          <li
            key={cat}
            className={`${styles.categoryItem} ${selectedCategory === cat ? styles.categoryItemActive : ''}`}
            onClick={() => onCategoryChange(cat)}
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
