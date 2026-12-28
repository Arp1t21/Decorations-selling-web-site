import { Link } from 'react-router-dom';
import LineReveal from '../../components/LineReveal/LineReveal';
import styles from './AboutPage.module.css';

const AboutPage = () => {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className="eyebrow">О бренде</span>
          <LineReveal
            as="h1"
            className={styles.heroTitle}
            delay={150}
            lines={['Создано вручную,', <em key="e">вдохновлено природой</em>]}
          />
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
            изумруд, аметист, чёрную шпинель, коралл, бирюзу — и сочетаем их с ювелирной фурнитурой.
          </p>
          <p data-reveal style={{ '--reveal-delay': '100ms' }}>
            Нить собирается вручную, а тираж всегда мал — повторить изделие можно только под заказ. Мы не гонимся за сериями:
            нам важно, чтобы колье подчёркивало природную красоту той, кто его носит.
          </p>
        </div>
      </section>

      <section className={styles.values}>
        {[
          ['01', 'Ручная работа', 'Каждое украшение собирается вручную в нашей мастерской в Астане.'],
          ['02', 'Камни', 'Подбираем камни по цвету и огранке — так, чтобы они раскрывались в свете.'],
          ['03', 'Уникальный дизайн', 'Малый тираж вместо серийного производства: повтор — только под ваш заказ.'],
        ].map(([n, title, text], i) => (
          <div key={n} className={styles.value} data-reveal style={{ '--reveal-delay': `${i * 90}ms` }}>
            <span className={styles.valueNum}>{n}</span>
            <h3 className={styles.valueTitle}>{title}</h3>
            <p className={styles.valueDesc}>{text}</p>
          </div>
        ))}
      </section>

      <section className={styles.cta}>
        <LineReveal className={styles.ctaTitle} lines={['Найдите своё украшение']} />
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
