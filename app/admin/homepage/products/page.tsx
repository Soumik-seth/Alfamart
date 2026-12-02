
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Star,
  Package,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";
import styles from "./FeaturedProducts.module.css";

type Product = {
  id: string;
  name: string;
  slug: string;
  price: string | number;
  originalPrice: string | number | null;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  images: { imageUrl: string }[];
  category: { name: string };
};

export default function FeaturedProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "/api/admin/homepage/featured-products",
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load products.");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const toggleFeatured = async (product: Product) => {
    try {
      setUpdatingId(product.id);
      setError("");
      setMessage("");

      const response = await fetch(
        "/api/admin/homepage/featured-products",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            productId: product.id,
            isFeatured: !product.isFeatured,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update product.");
      }

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, isFeatured: !product.isFeatured }
            : item
        )
      );

      setMessage(
        `${product.name} ${
          !product.isFeatured ? "added to" : "removed from"
        } Homepage successfully.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Update failed."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim();

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.category.name.toLowerCase().includes(query)
    );
  }, [products, search]);

  const featuredCount = products.filter(
    (product) => product.isFeatured && product.isActive
  ).length;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/admin/homepage" className={styles.backLink}>
          <ArrowLeft size={18} />
          Back to Homepage Management
        </Link>

        <div className={styles.header}>
          <div>
            <div className={styles.headingIcon}>
              <Star size={22} />
            </div>
            <h1>Featured Products</h1>
            <p>
              Select which products should appear on your Homepage.
            </p>
          </div>

          <button
            className={styles.refreshButton}
            onClick={fetchProducts}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className={styles.stats}>
          <div className={styles.statCard}>
            <Package size={22} />
            <div>
              <span>Total Products</span>
              <strong>{products.length}</strong>
            </div>
          </div>

          <div className={styles.statCard}>
            <Eye size={22} />
            <div>
              <span>Showing on Homepage</span>
              <strong>{featuredCount}</strong>
            </div>
          </div>

          <div className={styles.statCard}>
            <EyeOff size={22} />
            <div>
              <span>Hidden from Homepage</span>
              <strong>{products.length - featuredCount}</strong>
            </div>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={18} />
            <input
              type="text"
              placeholder="Search product or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span className={styles.resultCount}>
            {filteredProducts.length} Products
          </span>
        </div>

        {error && <div className={styles.error}>{error}</div>}
        {message && <div className={styles.success}>{message}</div>}

        {loading ? (
          <div className={styles.loading}>Loading products...</div>
        ) : filteredProducts.length === 0 ? (
          <div className={styles.empty}>
            <Package size={36} />
            <h3>No products found</h3>
            <p>Try another search or add products from Product Management.</p>
          </div>
        ) : (
          <div className={styles.productList}>
            {filteredProducts.map((product) => (
              <div className={styles.productCard} key={product.id}>
                <div className={styles.productImage}>
                  {product.images[0]?.imageUrl ? (
                    <Image
                      src={product.images[0].imageUrl}
                      alt={product.name}
                      fill
                      sizes="100px"
                      className={styles.image}
                    />
                  ) : (
                    <Package size={30} />
                  )}
                </div>

                <div className={styles.productInfo}>
                  <span className={styles.category}>
                    {product.category.name}
                  </span>

                  <h3>{product.name}</h3>

                  <div className={styles.price}>
                    ₹{Number(product.price).toFixed(2)}
                    {product.originalPrice && (
                      <del>
                        ₹{Number(product.originalPrice).toFixed(2)}
                      </del>
                    )}
                  </div>

                  <div className={styles.meta}>
                    <span>Stock: {product.stock}</span>
                    <span
                      className={
                        product.isActive
                          ? styles.active
                          : styles.inactive
                      }
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className={styles.action}>
                  <span
                    className={
                      product.isFeatured
                        ? styles.visible
                        : styles.hidden
                    }
                  >
                    {product.isFeatured
                      ? "On Homepage"
                      : "Hidden"}
                  </span>

                  <button
                    onClick={() => toggleFeatured(product)}
                    disabled={
                      updatingId === product.id || !product.isActive
                    }
                    className={
                      product.isFeatured
                        ? styles.hideButton
                        : styles.showButton
                    }
                  >
                    {updatingId === product.id ? (
                      "Updating..."
                    ) : product.isFeatured ? (
                      <>
                        <EyeOff size={16} />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye size={16} />
                        Show
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
