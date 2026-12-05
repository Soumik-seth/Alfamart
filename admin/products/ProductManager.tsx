
"use client";

import { useCallback, useEffect, useState } from "react";
import ProductForm from "./ProductForm";
import styles from "@/admin/styles/Products.module.css";

type Category = {
  id: string;
  name: string;
};

type ProductImage = {
  id: string;
  imageUrl: string;
  publicId: string;
  sortOrder: number;
};

type ProductDocument = {
  id: string;
  fileUrl: string;
  publicId: string;
  fileName: string;
  fileType: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  description: string;
  shortDescription: string | null;
  price: number | string;
  originalPrice: number | string | null;
  stock: number;
  weight: number | string | null;
  weightUnit: string | null;
  isActive: boolean;
  isFeatured: boolean;
  category: Category;
  categoryId?: string;
  images: ProductImage[];
  documents?: ProductDocument[];
  createdAt: string;
};

export default function ProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<Product | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/products", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Failed to load products"
        );
      }

      const productList = Array.isArray(data)
        ? data
        : data.products || [];

      setProducts(productList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function handleAdd() {
    setEditingProduct(null);
    setShowForm(true);
  }

  function handleEdit(product: Product) {
    setEditingProduct(product);
    setShowForm(true);
  }

  function handleClose() {
    setShowForm(false);
    setEditingProduct(null);
  }

  async function handleDelete(id: string, name: string) {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      const response = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Failed to delete product"
        );
      }

      setProducts((previous) =>
        previous.filter((product) => product.id !== id)
      );

      alert(data.message || "Product removed successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete product."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function formatPrice(price: number | string) {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  }

  function formatWeight(
    weight: number | string | null,
    unit: string | null
  ) {
    if (weight === null || !unit) return "—";

    return `${Number(weight).toLocaleString("en-IN", {
      maximumFractionDigits: 3,
    })} ${unit}`;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1>Products</h1>
          <p>Manage all your AlfaMart products here.</p>
        </div>

        <button
          type="button"
          className={styles.addButton}
          onClick={handleAdd}
        >
          <span>+</span> Add Product
        </button>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <p style={{ color: "#718071", fontSize: "14px" }}>
          Total Products: <strong>{products.length}</strong>
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 16px",
            marginBottom: "20px",
            background: "#fce9e7",
            color: "#b42318",
            borderRadius: "8px",
            fontSize: "14px",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.message}>Loading products...</div>
      ) : products.length === 0 ? (
        <div className={styles.tableWrapper}>
          <div className={styles.emptyState}>
            <h3>No Products Found</h3>
            <p>
              You have not added any products yet.
              Click Add Product to get started.
            </p>
          </div>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Weight</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        minWidth: "180px",
                      }}
                    >
                      {product.images?.[0]?.imageUrl ? (
                        <img
                          src={product.images[0].imageUrl}
                          alt={product.name}
                          style={{
                            width: "48px",
                            height: "48px",
                            objectFit: "cover",
                            borderRadius: "7px",
                            border: "1px solid #e7e1d2",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "7px",
                            background: "#edf3e9",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#246b3b",
                            fontSize: "20px",
                          }}
                        >
                          🌿
                        </div>
                      )}

                      <div>
                        <div className={styles.productName}>
                          {product.name}
                        </div>

                        {product.sku && (
                          <small style={{ color: "#718071" }}>
                            SKU: {product.sku}
                          </small>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>{product.category?.name || "Uncategorized"}</td>

                  <td>
                    <span className={styles.price}>
                      {formatPrice(product.price)}
                    </span>
                  </td>

                  <td>
                    <strong>
                      {formatWeight(
                        product.weight,
                        product.weightUnit
                      )}
                    </strong>
                  </td>

                  <td>{product.stock}</td>

                  <td>
                    <span
                      className={
                        product.isActive
                          ? styles.activeStatus
                          : styles.inactiveStatus
                      }
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>{product.isFeatured ? "Yes" : "No"}</td>

                  <td>
                    <div
                      className={styles.actionButtons}
                      style={{ gap: "8px" }}
                    >
                      <button
                        type="button"
                        className={styles.editButton}
                        onClick={() => handleEdit(product)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className={styles.deleteButton}
                        disabled={deletingId === product.id}
                        onClick={() =>
                          handleDelete(product.id, product.name)
                        }
                      >
                        {deletingId === product.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <ProductForm
          product={editingProduct}
          onClose={handleClose}
          onCreated={fetchProducts}
        />
      )}
    </div>
  );
}
