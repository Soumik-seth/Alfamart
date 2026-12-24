
import Link from "next/link";
import styles from "./HomepageManagement.module.css";

export default function HomepageManagementPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        Homepage Management
      </h1>

      <p className={styles.subtitle}>
        Manage your homepage banners, categories and products.
      </p>

      <div className={styles.grid}>
        {/* HERO SLIDER MANAGEMENT */}
        <Link
          href="/admin/homepage/hero"
          className={styles.card}
        >
          <h2 className={styles.cardTitle}>
            Hero Slider Management
          </h2>

          <p className={styles.cardDescription}>
            Upload, edit, delete and manage homepage hero banners.
            Control slider images, text, buttons and display order.
          </p>
        </Link>

        {/* CATEGORIES MANAGEMENT */}
        <Link
          href="/admin/homepage/categories"
          className={styles.card}
        >
          <h2 className={styles.cardTitle}>
            Categories Management
          </h2>

          <p className={styles.cardDescription}>
            Manage category names, images, visibility and order.
          </p>
        </Link>

        {/* PRODUCTS MANAGEMENT */}
        <Link
          href="/admin/homepage/products"
          className={styles.card}
        >
          <h2 className={styles.cardTitle}>
            Products Management
          </h2>

          <p className={styles.cardDescription}>
            Manage homepage products and their visibility.
          </p>
        </Link>
      </div>
    </div>
  );
}
