import type { CSSProperties } from "react";
import styles from "../componentscss/StoryElixir.module.css";

const stats = [
  { number: "100%", label: "Natural" },
  { number: "0", label: "Preservatives" },
  { number: "Pure", label: "Small Batch" },
];

const features = [
  "Pure, natural ingredients",
  "No artificial colors or preservatives",
  "Carefully sourced and quality tested",
];

export default function StoryElixir() {
  return (
    <section className={styles.section}>
      {/* background decoration */}
      <div className={`${styles.blob} ${styles.blobOne}`} aria-hidden="true" />
      <div className={`${styles.blob} ${styles.blobTwo}`} aria-hidden="true" />
      <span className={`${styles.leaf} ${styles.leaf1}`} aria-hidden="true" />
      <span className={`${styles.leaf} ${styles.leaf2}`} aria-hidden="true" />
      <span className={`${styles.leaf} ${styles.leaf3}`} aria-hidden="true" />
      <span className={`${styles.leaf} ${styles.leaf4}`} aria-hidden="true" />

      <div className={styles.container}>
        {/* Our Story */}
        <div className={styles.story}>
          <span className={styles.badge}>
            <span className={styles.dot} />
            Our Story
          </span>

          <h2 className={styles.heading}>
            Born from nature,{" "}
            <span className={styles.green}>made with care</span>
          </h2>

          <p className={styles.text}>
            It all started with a simple question: what is really inside the
            things we use every day? Too many products on the shelf were full
            of additives, artificial colors and preservatives, and we knew
            there had to be a better way.
          </p>
          <p className={styles.text}>
            So we went back to the source. We choose pure ingredients, prepare
            them in small batches and test every one before it reaches you.
            Our promise is simple: honest, natural goodness you can trust.
          </p>

          <div className={styles.stats}>
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={styles.stat}
                style={{ "--i": i } as CSSProperties}
              >
                <span className={styles.statNumber}>{s.number}</span>
                <span className={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Nature's Golden Elixir */}
        <div className={styles.card}>
          <p className={styles.cardLabel}>Nature&apos;s Golden Elixir</p>
          <h3 className={styles.subheading}>Pure, natural, green goodness</h3>
          <p className={styles.cardText}>
            Nature&apos;s Golden Elixir is crafted from the finest natural
            ingredients, with no artificial additives. Every drop carries the
            purity of nature and the care of our hands.
          </p>

          <ul className={styles.list}>
            {features.map((f, i) => (
              <li key={f} style={{ "--i": i } as CSSProperties}>
                <span className={styles.tick}>&#10003;</span>
                {f}
              </li>
            ))}
          </ul>

          <a href="#products" className={styles.button}>
            Explore Our Products
          </a>
        </div>
      </div>
    </section>
  );
}