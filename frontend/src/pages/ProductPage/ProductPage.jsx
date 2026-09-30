import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { fetchProducts } from '../../services/api';
import { ShoppingBag, ArrowLeft, Check, Sparkles, Truck, ShieldCheck, Heart } from 'lucide-react';
import ProductCard from '../../components/ProductCard/ProductCard';
import styles from './ProductPage.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const ProductPage = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [productsList, setProductsList] = useState([]);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchProducts().then(setProductsList);
  }, []);

  const product = productsList.find(p => p.id === parseInt(id));
  const fav = product ? isFavorite(product.id) : false;

  if (!product && productsList.length > 0) {
    return (
      <div className={styles.notFound}>
        <h2>Товар не найден</h2>
        <Link to="/catalog" className={styles.backLink}>← Вернуться в каталог</Link>
      </div>
    );
  }

  if (!product) {
    return <div className={styles.loading}>Загрузка данных...</div>;
  }

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const relatedProducts = productsList
    .filter(p => p.id !== product.id && (p.category === product.category || p.collection === product.collection))
    .slice(0, 3);

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/catalog" className={styles.backLink}>
          <ArrowLeft size={16} /> Назад в каталог
        </Link>
        <span className={styles.divider}>/</span>
        <span className={styles.currentCategory}>{product.category}</span>
      </div>
      
      <div className={styles.productLayout}>
        <div className={styles.imageContainer}>
          <img src={product.image} alt={product.name} className={styles.productImage} />
        </div>
        
        <div className={styles.infoCol}>
          <div className={styles.collection}>Коллекция: {product.collection}</div>
          <h1 className={styles.productName}>{product.name}</h1>
          <div className={styles.price}>{formatPrice(product.price)}</div>
          
          <div className={styles.description}>
            {product.description || 'Изысканное дизайнерское украшение ручной работы из натуральных полудрагоценных камней.'}
          </div>

          <div className={styles.features}>
            <div className={styles.featureItem}>
              <Sparkles size={18} className={styles.featureIcon} />
              <span>100% ручная авторская работа</span>
            </div>
            <div className={styles.featureItem}>
              <Truck size={18} className={styles.featureIcon} />
              <span>Бесплатная доставка при заказе от 20 000 ₸</span>
            </div>
            <div className={styles.featureItem}>
              <ShieldCheck size={18} className={styles.featureIcon} />
              <span>Фирменная подарочная упаковка в комплекте</span>
            </div>
          </div>
          
          <div className={styles.actions}>
            <div className={styles.qtySelector}>
              <button 
                type="button" 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className={styles.qtyBtn}
              >
                -
              </button>
              <span className={styles.qtyNum}>{quantity}</span>
              <button 
                type="button" 
                onClick={() => setQuantity(quantity + 1)}
                className={styles.qtyBtn}
              >
                +
              </button>
            </div>

            <button 
              className={`${styles.addToCartBtn} ${added ? styles.addToCartBtnSuccess : ''}`} 
              onClick={handleAddToCart}
            >
              {added ? (
                <>
                  <Check size={18} /> Добавлено в корзину!
                </>
              ) : (
                <>
                  <ShoppingBag size={18} /> Добавить в корзину
                </>
              )}
            </button>

            <button
              type="button"
              className={styles.favBtn}
              onClick={() => toggleFavorite(product)}
              title={fav ? 'Удалить из избранного' : 'Добавить в избранное'}
            >
              <Heart size={20} fill={fav ? '#e53935' : 'none'} color={fav ? '#e53935' : '#222'} />
            </button>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className={styles.relatedSection}>
          <h2 className={styles.relatedTitle}>Вам также может понравиться</h2>
          <div className={styles.relatedGrid}>
            {relatedProducts.map(relProduct => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductPage;
