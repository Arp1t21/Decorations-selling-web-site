import { Link } from 'react-router-dom';
import CatalogCard from '../../components/CatalogCard/CatalogCard';
import ProductFigure from '../../components/ProductFigure/ProductFigure';
import { pluralGoods } from '../../utils/format';
import StonePicker from '../../components/StonePicker/StonePicker';
import { stonesWithCounts } from '../../utils/stones';
import { useStorefrontProducts, newArrivals, withSetItems, categoryTitle } from '../../utils/useStorefront';
import aruStoneLogo from '../../assets/aru-stone-logo.svg';
import styles from './HomePage.module.css';

// Снимки собственных украшений магазина (папка public/products)
const CRAFT_IMAGE = '/products/amethyst-necklace-2.jpg';
const CRAFT_IMAGE_SMALL = '/products/emerald-necklace-2.jpg';
const GIFT_IMAGE = '/certificates/certificate-100000.jpg';

// Разделы магазина на главной: фото — собственные изделия из этих разделов
const SECTIONS = [
  { category: 'КОМПЛЕКТЫ', image: '/products/emerald-amethyst-set-1-card.jpg', focus: '50% 40%' },
  { category: 'КОЛЬЕ', image: '/products/amethyst-heart-necklace-1-card.jpg', focus: '50% 85%' },
  { category: 'СОТУАРЫ', image: '/products/tourmaline-sautoir-1-card.jpg', focus: '50% 70%' },
  { category: 'СЕРЬГИ', image: '/products/turquoise-tassel-earrings-1-card.jpg', focus: '50% 55%' },
  { category: 'БРАСЛЕТЫ', image: '/products/garnet-star-bracelet-1-card.jpg', focus: '50% 45%' },
  { category: 'КОЛЬЦА', image: '/products/amethyst-sapphire-ring-1-card.jpg', focus: '50% 50%' },
  { category: 'ПОДВЕСКИ', image: '/products/prehnite-heart-set-3-card.jpg', focus: '50% 90%' },
  { category: 'СЕРТИФИКАТЫ', image: '/certificates/certificate-100000.jpg', focus: '50% 50%', contain: true },
];

const HomePage = () => {
  const { products, loaded } = useStorefrontProducts();
  const jewelry = products.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
  // Новинки — последние добавленные изделия; ниже — остальная коллекция
  const fresh = newArrivals(products, 8);
  const firstRow = fresh.slice(0, 4);
  const freshIds = new Set(fresh.slice(0, 4).map((p) => p.id));
  const stones = stonesWithCounts(withSetItems(jewelry));
  const everyItem = withSetItems(products);
  const countIn = (category) => everyItem.filter((p) => p.category === category).length;
  const secondRow = jewelry.filter((p) => !freshIds.has(p.id)).slice(4, 8);

  return (
    <div className={styles.page}>
      {/* ── Первый экран: знак бренда на шампанском фоне ── */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 className={styles.heroLogo}>
            <img src={aruStoneLogo} alt="Aru Stone — украшения ручной работы в Астане" width="1235" height="209" fetchPriority="high" />
          </h1>
          <span className={styles.heroRule} aria-hidden="true" />
          <p className={styles.heroLead}>Украшения ручной работы из камней и жемчуга</p>
          <div className={styles.heroActions}>
            <Link to="/catalog" className="btn">
              Смотреть коллекцию
            </Link>
            <Link to="/catalog?category=СЕРТИФИКАТЫ" className="link-line">
              Подарочные сертификаты
            </Link>
          </div>
        </div>
        <span className={styles.scrollCue} aria-hidden="true" />
      </section>

      {/* ── Разделы: сразу видно, что есть в магазине ── */}
      <section className={styles.sections} aria-labelledby="sections-title">
        <h2 id="sections-title" className={styles.sectionTitle}>
          Разделы
        </h2>
        <ul className={styles.sectionGrid}>
          {SECTIONS.filter((sec) => !loaded || countIn(sec.category) > 0).map((sec) => (
            <li key={sec.category}>
              <Link to={`/catalog?category=${encodeURIComponent(sec.category)}`} className={styles.sectionCard}>
                <span className={`${styles.sectionPhoto} ${sec.contain ? styles.sectionPhotoContain : ''}`}>
                  <img src={sec.image} alt="" loading="lazy" decoding="async" style={{ objectPosition: sec.focus }} />
                </span>
                <span className={styles.sectionName}>{categoryTitle(sec.category)}</span>
                <span className={styles.sectionHint}>{loaded ? pluralGoods(countIn(sec.category)) : '\u00a0'}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── О нас: коротко, как у ювелирных домов ── */}
      <section className={styles.manifesto} aria-labelledby="about-aru">
        <span className="eyebrow" data-reveal>Aru Stone · десять лет</span>
        <h2 id="about-aru" className={styles.manifestoText} data-reveal style={{ '--reveal-delay': '120ms' }}>
          Украшения, <em>к которым возвращаются.</em>
        </h2>
        <div className={styles.manifestoLines}>
          <p data-reveal style={{ '--reveal-delay': '200ms' }}>
            Каждое изделие рождается в нашей мастерской — вручную, бусина за бусиной.
          </p>
          <p data-reveal style={{ '--reveal-delay': '260ms' }}>
            Мы выбираем камни с безупречным сиянием и благородную фурнитуру, чтобы украшение
            раскрывало вашу красоту — тихо и уверенно.
          </p>
          <p data-reveal style={{ '--reveal-delay': '320ms' }}>
            Тираж всегда мал: повторить изделие можно лишь по вашему личному заказу.
          </p>
        </div>

        <ul className={styles.facts}>
          <li data-reveal>
            <span className={styles.factNum}>10 лет</span>
            <span>ручной работы</span>
          </li>
          <li data-reveal style={{ '--reveal-delay': '90ms' }}>
            <span className={styles.factNum}>Малый тираж</span>
            <span>повтор — только под заказ</span>
          </li>
          <li data-reveal style={{ '--reveal-delay': '180ms' }}>
            <span className={styles.factNum}>Под ваш образ</span>
            <span>комплекты для вечера и сцены</span>
          </li>
        </ul>

        <p className={styles.manifestoSign} data-reveal>
          Носите с удовольствием и наполняйтесь женской энергией.
        </p>
      </section>

      {/* ── Коллекция ── */}
      <section className={styles.collection}>
        <header className={styles.sectionHead}>
          <div>
            <span className="eyebrow">Только что из мастерской</span>
            <h2 className={styles.sectionTitle}>Новинки</h2>
          </div>
          <Link to="/catalog?category=НОВИНКИ" className="link-line">
            Все новинки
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

      {/* ── Выбор по камню ── */}
      <section className={styles.stones} aria-labelledby="stones-title">
        <header className={`${styles.sectionHead} ${styles.stonesHead}`}>
          <h2 id="stones-title" className={styles.sectionTitle}>
            Выберите свой камень
          </h2>
          <Link to="/catalog" className="link-line">
            Весь каталог
          </Link>
        </header>
        <StonePicker stones={stones} loading={!loaded} />
      </section>

      {/* ── Мастерство ── */}
      <section className={styles.craft}>
        <div className={styles.craftMedia}>
          <ProductFigure
            image={CRAFT_IMAGE}
            className={styles.craftMain}
            sizes="(max-width: 900px) 60vw, 32vw"
          />
          <ProductFigure
            image={CRAFT_IMAGE_SMALL}
            className={styles.craftSmall}
            sizes="(max-width: 900px) 40vw, 20vw"
          />
        </div>

        <div className={styles.craftText}>
          <span className="eyebrow" data-reveal>Мастерство</span>
          <h2 className={styles.craftTitle} data-reveal>
            Каждая бусина —<br />
            на своём месте
          </h2>
          <p className={styles.craftLead} data-reveal>
            Мы подбираем камни по оттенку и огранке, чередуем их с бусинами-разделителями и собираем
            нить вручную. Поэтому каждое украшение немного неповторимо — как сам камень.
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

      {/* ── О магазине: текст для покупателей и поисковиков ── */}
      <section className={styles.local} aria-labelledby="local-title">
        <div className={styles.localInner} data-reveal>
          <span className="eyebrow">Aru Stone · Астана</span>
          <h2 id="local-title" className={styles.localTitle}>
            Украшения ручной работы в Астане
          </h2>
          <p>
            Aru Stone — мастерская украшений из камней и жемчуга. Каждое{' '}
            <Link to="/catalog?category=КОЛЬЕ">колье</Link> мы собираем вручную: гранат, изумруд, бирюза,
            аметист, коралл, чёрная шпинель и жемчуг. В коллекции есть и{' '}
            <Link to="/catalog?category=СЕРЬГИ">серьги</Link> в том же стиле.
          </p>
          <p>
            Украшения можно посмотреть и примерить в нашем шоуруме в Астане — проспект Сарыарка, 4. По Астане доставляем курьером —
            бесплатно при заказе от 50 000 ₸, по Казахстану — СДЭК и Рика. Ищете подарок — выберите{' '}
            <Link to="/catalog?category=СЕРТИФИКАТЫ">подарочный сертификат</Link>.
          </p>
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
