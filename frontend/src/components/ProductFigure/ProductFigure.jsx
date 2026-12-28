import { Link } from 'react-router-dom';
import { useStorefrontProducts, productSrcSet } from '../../utils/useStorefront';
import { formatProductPrice } from '../../utils/format';
import styles from './ProductFigure.module.css';

// Редакционное фото изделия. Снимок всегда представляет именно своё изделие:
// подпись — его название и цена, нажатие ведёт на его страницу.
// Если изделия больше нет в каталоге, фото не показывается.
function ProductFigure({ image, sizes = '50vw', ratio = '3 / 4', eager = false, caption = true, className = '', parallax = false }) {
  const { products, loaded } = useStorefrontProducts();
  const product = products.find(
    (p) => p.image === image || (Array.isArray(p.images) && p.images.includes(image))
  );

  if (!product) {
    // Пока список грузится — пустая рамка той же формы, чтобы вёрстка не прыгала
    return loaded ? null : (
      <div className={`${styles.figure} ${className}`}>
        <div className={styles.frame} style={{ aspectRatio: ratio }} />
      </div>
    );
  }

  return (
    <figure className={`${styles.figure} ${className}`}>
      <Link to={`/product/${product.id}`} className={styles.link} aria-label={product.name}>
        <div className={styles.frame} style={{ aspectRatio: ratio }}>
          <div className={styles.parallax} data-parallax={parallax ? '' : undefined}>
          <img
            src={/^\/products\/[^/]+\.jpg$/.test(image) ? image.replace(/\.jpg$/, '-lg.jpg') : image}
            srcSet={productSrcSet(image)}
            sizes={sizes}
            alt={product.name}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            data-reveal={eager ? undefined : 'image'}
          />
          </div>
        </div>
        {caption && (
          <figcaption className={styles.caption}>
            <span className={styles.name}>{product.name}</span>
            <span className={styles.price}>{formatProductPrice(product)}</span>
          </figcaption>
        )}
      </Link>
    </figure>
  );
}

export default ProductFigure;
