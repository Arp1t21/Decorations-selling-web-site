import { Link } from 'react-router-dom';
import { productSrcSet } from '../../utils/useStorefront';
import styles from './AboutPage.module.css';

const IMG_HERO = '/products/spinel-necklace-1.jpg';
const IMG_A = '/products/turquoise-necklace-2.jpg';
const IMG_B = '/products/coral-long-necklace-1.jpg';

function Photo({ src, alt, sizes, eager = false }) {
  return (
    <img
      src={src.replace(/\.jpg$/, '-lg.jpg')}
      srcSet={productSrcSet(src)}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      data-reveal={eager ? undefined : 'image'}
    />
  );
}

const AboutPage = () => {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className="eyebrow">О бренде</span>
          <h1 className={styles.heroTitle}>
            Создано вручную,
            <br />
            <em>вдохновлено природой</em>
          </h1>
        </div>
        <div className={styles.heroMedia}>
          <Photo src={IMG_HERO} alt="Колье из чёрной шпинели" sizes="(max-width: 900px) 100vw, 50vw" eager />
        </div>
      </section>

      <section className={styles.story}>
        <p className={styles.storyLead} data-reveal>
          Aru Stone — бренд украшений ручной работы из Астаны. Мы верим, что украшение — не просто
          аксессуар, а способ рассказать о себе.
        </p>
        <div className={styles.storyCols}>
          <p data-reveal>
            Каждое изделие начинается с камня. Мы подбираем бусины по оттенку, огранке и игре света — гранат,
            изумруд, аметист, чёрную шпинель, коралл, бирюзу — и сочетаем их с позолоченной фурнитурой.
          </p>
          <p data-reveal style={{ '--reveal-delay': '100ms' }}>
            Нить собирается вручную, поэтому двух одинаковых украшений не бывает. Мы не гонимся за сериями:
            нам важно, чтобы колье подчёркивало природную красоту той, кто его носит.
          </p>
        </div>
      </section>

      <section className={styles.duo}>
        <div className={styles.duoTall}>
          <Photo src={IMG_A} alt="Колье с бирюзой" sizes="(max-width: 900px) 100vw, 55vw" />
        </div>
        <div className={styles.duoSmall}>
          <Photo src={IMG_B} alt="Длинное колье из коралла" sizes="(max-width: 900px) 100vw, 35vw" />
        </div>
      </section>

      <section className={styles.values}>
        {[
          ['01', 'Ручная работа', 'Каждое украшение собирается вручную в нашей мастерской в Астане.'],
          ['02', 'Камни', 'Подбираем камни по цвету и огранке — так, чтобы они раскрывались в свете.'],
          ['03', 'Уникальный дизайн', 'Небольшие тиражи и единичные изделия вместо серийного производства.'],
        ].map(([n, title, text], i) => (
          <div key={n} className={styles.value} data-reveal style={{ '--reveal-delay': `${i * 90}ms` }}>
            <span className={styles.valueNum}>{n}</span>
            <h3 className={styles.valueTitle}>{title}</h3>
            <p className={styles.valueDesc}>{text}</p>
          </div>
        ))}
      </section>

      <section className={styles.cta}>
        <h2 className={styles.ctaTitle} data-reveal>
          Найдите своё украшение
        </h2>
        <div data-reveal>
          <Link to="/catalog" className="btn">
            Смотреть коллекцию
          </Link>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
