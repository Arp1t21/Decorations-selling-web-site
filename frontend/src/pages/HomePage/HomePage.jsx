import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts } from '../../services/api';
import ProductCard from '../../components/ProductCard/ProductCard';
import { Sparkles, Gem, Award, ArrowRight } from 'lucide-react';
import { handleImageError } from '../../utils/imageFallback';
import styles from './HomePage.module.css';

const HomePage = () => {
  const [productsList, setProductsList] = useState([]);

  useEffect(() => {
    let active = true;
    fetchProducts({}, { fallbackOnError: true, storefront: true })
      .then((data) => {
        if (active && Array.isArray(data)) {
          setProductsList(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // На главной показываем только украшения: сертификаты живут в своём разделе каталога
  const featuredProducts = productsList
    .filter((p) => p.category !== 'СЕРТИФИКАТЫ')
    .slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <p className={styles.heroPretitle}>ЮВЕЛИРНАЯ МАСТЕРСКАЯ РУЧНОЙ РАБОТЫ</p>
          <h1 className={styles.heroTitle}>Aru Stone</h1>
          <p className={styles.heroSubtitle}>
            Энергия и природная красота натуральных камней в изысканных дизайнерских украшениях для женщин
          </p>
          <div className={styles.heroButtons}>
            <Link to="/catalog" className={styles.heroBtn}>
              Перейти в каталог <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionBadge}>ИЗБРАННОЕ</span>
          <h2 className={styles.sectionTitle}>Популярные украшения</h2>
          <p className={styles.sectionSubtitle}>Изделия, завоевавшие сердца наших покупательниц</p>
        </div>
        <div className={styles.productsGrid}>
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        <div className={styles.moreWrap}>
          <Link to="/catalog" className={styles.viewAllBtn}>
            Смотреть всю коллекцию
          </Link>
        </div>
      </section>

      {/* Categories Grid */}
      <section className={styles.sectionLight}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionBadge}>КАТЕГОРИИ</span>
          <h2 className={styles.sectionTitle}>Каталог по разделам</h2>
        </div>
        <div className={styles.categoriesGrid}>
          <Link to="/catalog?category=СЕРЬГИ" className={styles.categoryCard}>
            <img
              loading="lazy"
              decoding="async" 
              src="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=400&fit=crop" 
              alt="Серьги" 
              className={styles.categoryImage} 
              onError={handleImageError()}
            />
            <div className={styles.categoryOverlay}>
              <span className={styles.categoryName}>Серьги</span>
              <span className={styles.categorySub}>Малахит, аметист, жемчуг</span>
            </div>
          </Link>
          <Link to="/catalog?category=БРАСЛЕТЫ" className={styles.categoryCard}>
            <img
              loading="lazy"
              decoding="async" 
              src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=400&fit=crop" 
              alt="Браслеты" 
              className={styles.categoryImage} 
              onError={handleImageError()}
            />
            <div className={styles.categoryOverlay}>
              <span className={styles.categoryName}>Браслеты</span>
              <span className={styles.categorySub}>Лунный камень, бирюза, оникс</span>
            </div>
          </Link>
          <Link to="/catalog?category=КОЛЬЦА" className={styles.categoryCard}>
            <img
              loading="lazy"
              decoding="async" 
              src="https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=400&fit=crop" 
              alt="Кольца" 
              className={styles.categoryImage} 
              onError={handleImageError()}
            />
            <div className={styles.categoryOverlay}>
              <span className={styles.categoryName}>Кольца</span>
              <span className={styles.categorySub}>Кварц, сердолик, турмалин</span>
            </div>
          </Link>
        </div>
      </section>

      {/* Values Banner */}
      <section className={styles.valuesSection}>
        <div className={styles.valuesGrid}>
          <div className={styles.valueItem}>
            <Gem size={32} className={styles.valueIcon} />
            <h3 className={styles.valueTitle}>Натуральные камни</h3>
            <p className={styles.valueText}>
              Малахит, лунный камень, раухтопаз, сердолик и жемчуг высшего сорта.
            </p>
          </div>
          <div className={styles.valueItem}>
            <Sparkles size={32} className={styles.valueIcon} />
            <h3 className={styles.valueTitle}>Ручная работа</h3>
            <p className={styles.valueText}>
              Каждое изделие уникально и собирается вручную опытными ювелирными мастерами.
            </p>
          </div>
          <div className={styles.valueItem}>
            <Award size={32} className={styles.valueIcon} />
            <h3 className={styles.valueTitle}>Гарантия качества</h3>
            <p className={styles.valueText}>
              Используем стойкое гальваническое золочение и проверенную гипоаллергенную фурнитуру.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
