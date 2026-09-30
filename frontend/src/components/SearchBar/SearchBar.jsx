import { Search } from 'lucide-react';
import styles from './SearchBar.module.css';

function SearchBar({ searchQuery, onSearchChange, sortOrder, onSortChange }) {
  return (
    <div className={styles.searchBar}>
      <div className={styles.controlsGroup}>
        <div className={styles.searchInputWrapper}>
          <input
            type="text"
            placeholder="Поиск"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className={styles.searchInput}
          />
          <Search size={14} className={styles.searchIcon} />
        </div>

        <select
          value={sortOrder}
          onChange={(e) => onSortChange(e.target.value)}
          className={styles.sortSelect}
        >
          <option value="default">Порядок: по умолчанию</option>
          <option value="price_asc">По возрастанию цены</option>
          <option value="price_desc">По убыванию цены</option>
          <option value="name">По названию (А-Я)</option>
        </select>
      </div>
    </div>
  );
}

export default SearchBar;
