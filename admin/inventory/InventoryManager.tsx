
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Warehouse,
  Package,
  AlertTriangle,
  XCircle,
  Search,
  Edit3,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  RefreshCw,
} from "lucide-react";

import styles from "@/admin/styles/Inventory.module.css";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  price: string | number;
  isActive: boolean;
  category: {
    id: string;
    name: string;
  };
  images: {
    imageUrl: string;
  }[];
};

type Category = {
  id: string;
  name: string;
};

type Stats = {
  totalProducts: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
};

export default function InventoryManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
  });

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newStock, setNewStock] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        categoryId,
        page: String(page),
      });

      const response = await fetch(
        `/api/admin/inventory?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load inventory");
      }

      setProducts(data.products);
      setCategories(data.categories);
      setStats(data.stats);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInventory();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchInventory]);

  function getStockStatus(stock: number) {
    if (stock === 0) {
      return { label: "Out of Stock", className: styles.outStatus };
    }

    if (stock <= 10) {
      return { label: "Low Stock", className: styles.lowStatus };
    }

    return { label: "In Stock", className: styles.inStatus };
  }

  function openStockEditor(product: Product) {
    setSelectedProduct(product);
    setNewStock(String(product.stock));
    setMessage("");
  }

  async function updateStock() {
    if (!selectedProduct) return;

    const stock = Number(newStock);

    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError("Enter a valid non-negative whole number.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          stock,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Stock update failed");
      }

      setMessage("Stock updated successfully.");
      setSelectedProduct(null);
      await fetchInventory();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update stock"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>STORE MANAGEMENT</span>
          <h1>Inventory Management</h1>
          <p>Monitor product stock and manage inventory levels.</p>
        </div>

        <button
          className={styles.refreshButton}
          onClick={fetchInventory}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {message && <div className={styles.successMessage}>{message}</div>}
      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Package size={21} />
          </div>
          <div>
            <span>Total Products</span>
            <h2>{stats.totalProducts}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.greenIcon}`}>
            <Warehouse size={21} />
          </div>
          <div>
            <span>In Stock</span>
            <h2>{stats.inStock}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
            <AlertTriangle size={21} />
          </div>
          <div>
            <span>Low Stock</span>
            <h2>{stats.lowStock}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.redIcon}`}>
            <XCircle size={21} />
          </div>
          <div>
            <span>Out of Stock</span>
            <h2>{stats.outOfStock}</h2>
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h2>Product Inventory</h2>
            <p>Check available stock and update quantities.</p>
          </div>

          <div className={styles.filters}>
            <div className={styles.searchBox}>
              <Search size={17} />
              <input
                type="search"
                placeholder="Search product or SKU..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.inventoryTable}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Available Stock</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className={styles.emptyState}>
                    Loading inventory...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className={styles.emptyState}>
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const status = getStockStatus(product.stock);

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className={styles.productInfo}>
                          {product.images[0]?.imageUrl ? (
                            <img
                              src={product.images[0].imageUrl}
                              alt={product.name}
                            />
                          ) : (
                            <div className={styles.imagePlaceholder}>
                              <Package size={20} />
                            </div>
                          )}

                          <div>
                            <strong>{product.name}</strong>
                            <span>
                              {product.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>{product.category.name}</td>
                      <td>{product.sku || "—"}</td>

                      <td>
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </td>

                      <td>
                        <strong className={styles.stockNumber}>
                          {product.stock}
                        </strong>
                      </td>

                      <td>
                        <span className={`${styles.status} ${status.className}`}>
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <button
                          className={styles.editButton}
                          onClick={() => openStockEditor(product)}
                        >
                          <Edit3 size={15} />
                          Update
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.pagination}>
          <span>
            Page {page} of {totalPages}
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedProduct && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2>Update Stock</h2>
                <p>{selectedProduct.name}</p>
              </div>

              <button
                onClick={() => setSelectedProduct(null)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <label htmlFor="newStock">Available Quantity</label>
            <input
              id="newStock"
              type="number"
              min="0"
              step="1"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              autoFocus
            />

            <p className={styles.stockHint}>
              Current stock: {selectedProduct.stock}
            </p>

            <div className={styles.modalActions}>
              <button
                className={styles.cancelButton}
                onClick={() => setSelectedProduct(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className={styles.saveButton}
                onClick={updateStock}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Stock"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
