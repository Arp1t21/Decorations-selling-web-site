import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts } from '../../services/api';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import { handleImageError } from '../../utils/imageFallback';
import aruStoneLogo from '../../assets/AruStone.png';
import { heroBanner, featureBanner, categoryTiles, closingBanner } from '../../data/homeBanners';
import styles from './HomePage.module.css';

// Фото баннера: вертикальный кадр на телефоне, широкий — на компьютере
function BannerImage({ banner, eager = false }) {
  return (
    <picture>
      {banner.imageMobile && <source media="(max-width: 767px)" srcSet={banner.imageMobile} />}
      <img
        src={banner.image}
        alt={banner.alt}
        className={styles.bannerImg}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        onError={handleImageError()}
      />
    </picture>
  );
}

const HomePage = () => {
  const [productsList, setProductsList] = useState([]);

  useEffect(() => {
    let active = true;
    fetchProducts({}, { fallbackOnError: true, storefront: true })
      .then((data) => {
        if (active && Array.isArray(data)) setProductsList(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Новые поступления: только украшения, сертификаты живут в своём разделе
  const newArrivals = productsList.filter((p) => p.category !== 'СЕРТИФИКАТЫ').slice(0, 4);

  return (
    <div className={styles.page}>
      {/* Первый экран: фото на всю высоту, белый логотип, шапка прозрачная поверх */}
      <section className={styles.hero}>
        <BannerImage banner={heroBanner} eager />
        <div className={styles.heroShade} aria-hidden="true" />
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            <img src={aruStoneLogo} alt="Aru Stone" className={styles.heroLogo} />
          </h1>
          <p className={styles.heroLine}>Украшения ручной работы из натуральных камней</p>
        </div>
        <Link to={heroBanner.to} className={styles.heroCta}>
          {heroBanner.cta}
        </Link>
      </section>

      <Link to={featureBanner.to} className={`${styles.banner} ${styles.bannerWide}`}>
        <BannerImage banner={featureBanner} />
        <span className={styles.labelShade} aria-hidden="true" />
        <span className={styles.label}>{featureBanner.title}</span>
      </Link>

      <nav className={styles.tiles} aria-label="Разделы каталога">
        {categoryTiles.map((tile) => (
          <Link key={tile.to} to={tile.to} className={`${styles.banner} ${styles.tile}`}>
            <BannerImage banner={tile} />
            <span className={styles.labelShade} aria-hidden="true" />
            <span className={styles.label}>{tile.title}</span>
          </Link>
        ))}
      </nav>

      {newArrivals.length > 0 && (
        <section className={styles.arrivals}>
          <div className={styles.arrivalsHead}>
            <h2 className={styles.arrivalsTitle}>Новые поступления</h2>
            <Link to="/catalog" className={styles.arrivalsLink}>
              Смотреть все
            </Link>
          </div>
          <div className={styles.arrivalsGrid}>
            {newArrivals.map((product) => (
              <CatalogCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <Link to={closingBanner.to} className={`${styles.banner} ${styles.bannerWide}`}>
        <BannerImage banner={closingBanner} />
        <span className={`${styles.labelShade} ${styles.labelShadeTop}`} aria-hidden="true" />
        <span className={`${styles.label} ${styles.labelTop}`}>{closingBanner.title}</span>
      </Link>
    </div>
  );
};

export default HomePage;
