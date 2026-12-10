import { Link } from 'react-router-dom';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import { useStorefrontProducts, productSrcSet } from '../../utils/useStorefront';
import { handleImageError } from '../../utils/imageFallback';
import styles from './HomePage.module.css';

// Снимки собственных украшений магазина (папка public/products)
const HERO_IMAGE = '/products/garnet-crystal-necklace-3.jpg';
const CRAFT_IMAGE = '/products/amethyst-necklace-2.jpg';
const CRAFT_IMAGE_SMALL = '/products/emerald-necklace-2.jpg';
const GIFT_IMAGE = '/certificates/certificate-100000.jpg';

function Photo({ src, alt, sizes, eager = false, className = '', reveal = true }) {
  return (
    <img
      src={src.replace(/\.jpg$/, '-lg.jpg')}
      srcSet={productSrcSet(src)}
      sizes={sizes}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      data-reveal={reveal ? 'image' : undefined}
      onError={handleImageError()}
    />
  );
}

const HomePage = () => {
  const { products, loaded } = useStorefrontProducts();
  const jewelry = products.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
  const firstRow = jewelry.slice(0, 4);
  const secondRow = jewelry.slice(4, 8);

  return (
    <div className={styles.page}>
      {/* ── Первый экран ── */}
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className={`eyebrow ${styles.heroEyebrow}`}>Ручная работа · Астана</span>
          <h1 className={styles.heroTitle}>
            <span className={styles.heroLine}>Камни,</span>
            <span className={styles.heroLine}>
              собранные <em>вручную</em>
            </span>
          </h1>
          <p className={styles.heroLead}>
            Колье из граната, изумруда, аметиста и коралла с позолоченными деталями. Каждое изделие
            собирается вручную, бусина за бусиной.
          </p>
          <div className={styles.heroActions}>
            <Link to="/catalog" className="btn">
              Смотреть коллекцию
            </Link>
            <Link to="/catalog?category=СЕРТИФИКАТЫ" className="link-line">
              Подарочные сертификаты
            </Link>
          </div>
        </div>

        <div className={styles.heroMedia}>
          <Photo
            src={HERO_IMAGE}
            alt="Колье из граната с подвеской из горного хрусталя"
            sizes="(max-width: 900px) 100vw, 58vw"
            eager
            reveal={false}
            className={styles.heroImg}
          />
        </div>
      </section>

      {/* ── Манифест ── */}
      <section className={styles.manifesto}>
        <span className="eyebrow" data-reveal>Aru Stone</span>
        <p className={styles.manifestoText} data-reveal style={{ '--reveal-delay': '120ms' }}>
          Мы не делаем украшения сериями. Каждое колье начинается с камня — его цвета, огранки, игры
          света — и собирается вручную, <em>пока не станет единственным в своём роде.</em>
        </p>
      </section>

      {/* ── Коллекция ── */}
      <section className={styles.collection}>
        <header className={styles.sectionHead}>
          <div>
            <span className="eyebrow">Новая коллекция</span>
            <h2 className={styles.sectionTitle}>Колье</h2>
          </div>
          <Link to="/catalog" className="link-line">
            Вся коллекция
          </Link>
        </header>

        <div className={styles.grid}>
          {!loaded
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className={styles.skeleton} />)
            : firstRow.map((p, i) => (
                <div key={p.id} data-reveal style={{ '--reveal-delay': `${i * 90}ms` }}>
                  <CatalogCard product={p} />
                </div>
              ))}
        </div>
      </section>

      {/* ── Мастерство ── */}
      <section className={styles.craft}>
        <div className={styles.craftMedia}>
          <div className={styles.craftMain}>
            <Photo src={CRAFT_IMAGE} alt="Колье из аметиста с подвеской" sizes="(max-width: 900px) 100vw, 50vw" />
          </div>
          <div className={styles.craftSmall}>
            <Photo src={CRAFT_IMAGE_SMALL} alt="Колье из изумруда" sizes="(max-width: 900px) 45vw, 22vw" />
          </div>
        </div>

        <div className={styles.craftText}>
          <span className="eyebrow" data-reveal>Мастерство</span>
          <h2 className={styles.craftTitle} data-reveal>
            Каждая бусина —<br />
            на своём месте
          </h2>
          <p className={styles.craftLead} data-reveal>
            Мы подбираем камни по оттенку и огранке, чередуем их с позолоченными бусинами и собираем
            нить вручную. Поэтому двух одинаковых украшений у нас не бывает.
          </p>
          <ul className={styles.craftList}>
            <li data-reveal>
              <span className={styles.craftNum}>01</span>
              <span>
                <strong>Камни с характером</strong>
                Гранат, изумруд, аметист, шпинель, коралл, бирюза и горный хрусталь.
              </span>
            </li>
            <li data-reveal>
              <span className={styles.craftNum}>02</span>
              <span>
                <strong>Ручная сборка</strong>
                Каждое изделие собирается вручную в нашей мастерской в Астане.
              </span>
            </li>
            <li data-reveal>
              <span className={styles.craftNum}>03</span>
              <span>
                <strong>Готово к подарку</strong>
                Украшение приходит в фирменной подарочной упаковке.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* ── Продолжение коллекции ── */}
      {secondRow.length > 0 && (
        <section className={styles.collection}>
          <header className={styles.sectionHead}>
            <div>
              <span className="eyebrow">Коллекция</span>
              <h2 className={styles.sectionTitle}>Ещё из мастерской</h2>
            </div>
            <Link to="/catalog" className="link-line">
              Смотреть все
            </Link>
          </header>
          <div className={styles.grid}>
            {secondRow.map((p, i) => (
              <div key={p.id} data-reveal style={{ '--reveal-delay': `${i * 90}ms` }}>
                <CatalogCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Подарок ── */}
      <section className={styles.gift}>
        <div className={styles.giftMedia} data-reveal>
          <img src={GIFT_IMAGE} alt="Подарочный сертификат Aru Stone" loading="lazy" decoding="async" />
        </div>
        <div className={styles.giftText}>
          <span className="eyebrow" data-reveal>Подарок</span>
          <h2 className={styles.giftTitle} data-reveal>
            Подарочный
            <br />
            сертификат
          </h2>
          <p className={styles.giftLead} data-reveal>
            Когда хочется подарить украшение, но выбор лучше оставить за ней. Номиналом от 25 000 до
            200 000 ₸, в фирменном конверте.
          </p>
          <div data-reveal>
            <Link to="/catalog?category=СЕРТИФИКАТЫ" className="btn btn-outline">
              Выбрать сертификат
            </Link>
          </div>
        </div>
      </section>

      {/* ── Сервис ── */}
      <section className={styles.service} aria-label="Доставка и сервис">
        <div className={styles.serviceItem} data-reveal>
          <span className="eyebrow">Астана</span>
          <p>Бесплатная курьерская доставка при заказе от 50 000 ₸</p>
        </div>
        <div className={styles.serviceItem} data-reveal style={{ '--reveal-delay': '90ms' }}>
          <span className="eyebrow">Казахстан</span>
          <p>СДЭК и Рика — до двери или в пункт выдачи за 2–5 дней</p>
        </div>
        <div className={styles.serviceItem} data-reveal style={{ '--reveal-delay': '180ms' }}>
          <span className="eyebrow">Консультация</span>
          <p>
            Поможем выбрать украшение в{' '}
            <a href="https://www.instagram.com/aru_stone/" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>{' '}
            и по телефону <a href="tel:+77759999152">+7 (775) 999-91-52</a>
          </p>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
