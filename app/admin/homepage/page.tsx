
import Link from "next/link";
import styles from "./HomepageManagement.module.css";

export default function HomepageManagementPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        Homepage Management
      </h1>

      <p className={styles.subtitle}>
        Manage your homepage categories and products.
      </p>

      <div className={styles.grid}>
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
