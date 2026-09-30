import React from 'react';
import { Gem, Hand, Sparkles } from 'lucide-react';
import styles from './AboutPage.module.css';

const AboutPage = () => {
  return (
    <div>
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>О бренде ARU STONE</h1>
        <p className={styles.heroSubtitle}>Создано с любовью, вдохновлено природой</p>
      </section>

      <section className={styles.story}>
        <p className={styles.storyText}>
          Aru Stone — это бренд украшений ручной работы, созданных с любовью и вниманием к каждой детали. Каждое изделие уникально и изготовлено из натуральных камней. Мы верим, что украшения — это не просто аксессуары, а способ выразить свою индивидуальность. Наши мастера тщательно подбирают каждый камень, создавая украшения, которые подчеркнут вашу природную красоту.
        </p>
      </section>

      <section className={styles.values}>
        <div>
          <Hand size={40} className={styles.valueIcon} />
          <h3 className={styles.valueTitle}>Ручная работа</h3>
          <p className={styles.valueDesc}>Каждое украшение создается вручную нашими мастерами</p>
        </div>
        <div>
          <Gem size={40} className={styles.valueIcon} />
          <h3 className={styles.valueTitle}>Натуральные камни</h3>
          <p className={styles.valueDesc}>Мы используем только качественные натуральные минералы</p>
        </div>
        <div>
          <Sparkles size={40} className={styles.valueIcon} />
          <h3 className={styles.valueTitle}>Уникальный дизайн</h3>
          <p className={styles.valueDesc}>Эксклюзивные решения, подчеркивающие вашу индивидуальность</p>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
