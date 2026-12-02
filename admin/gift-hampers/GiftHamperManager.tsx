
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  Package,
  RefreshCw,
  Star,
} from "lucide-react";
import styles from "@/admin/styles/GiftHampers.module.css";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  price: number | string;
  stock: number;
};

type HamperItem = {
  id: string;
  productId: string;
  quantity: number;
  product: Product;
};

type GiftHamper = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number | string;
  compareAtPrice: number | string | null;
  imageUrl: string;
  imagePublicId: string | null;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  items: HamperItem[];
};

type SelectedItem = {
  productId: string;
  quantity: number;
};

type FormState = {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  isActive: boolean;
  isFeatured: boolean;
  items: SelectedItem[];
};

const initialForm: FormState = {
  name: "",
  description: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  isActive: true,
  isFeatured: false,
  items: [],
};

export default function GiftHamperManager() {
  const [hampers, setHampers] = useState<GiftHamper[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHamper, setEditingHamper] = useState<GiftHamper | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const fetchHampers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        page: String(page),
        limit: "10",
      });

      const response = await fetch(
        `/api/admin/gift-hampers?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load gift hampers");
      }

      setHampers(data.hampers || []);
      setProducts(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load gift hampers"
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHampers();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchHampers]);

  function openCreateModal() {
    setEditingHamper(null);
    setForm(initialForm);
    setImageFile(null);
    setImagePreview("");
    setError("");
    setModalOpen(true);
  }

  function openEditModal(hamper: GiftHamper) {
    setEditingHamper(hamper);
    setForm({
      name: hamper.name,
      description: hamper.description,
      price: String(hamper.price),
      compareAtPrice: hamper.compareAtPrice
        ? String(hamper.compareAtPrice)
        : "",
      stock: String(hamper.stock),
      isActive: hamper.isActive,
      isFeatured: hamper.isFeatured,
      items: hamper.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
    });

    setImageFile(null);
    setImagePreview(hamper.imageUrl);
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingHamper(null);
    setForm(initialForm);
    setImageFile(null);
    setImagePreview("");
  }

  function updateForm<K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleImage(file: File | undefined) {
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (!allowed.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5MB.");
      return;
    }

    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function addProduct(productId: string) {
    if (!productId) return;

    if (form.items.some((item) => item.productId === productId)) {
      setError("This product is already added.");
      return;
    }

    setError("");
    updateForm("items", [
      ...form.items,
      { productId, quantity: 1 },
    ]);
  }

  function updateItemQuantity(productId: string, quantity: number) {
    updateForm(
      "items",
      form.items.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.max(1, quantity) }
          : item
      )
    );
  }

  function removeProduct(productId: string) {
    updateForm(
      "items",
      form.items.filter((item) => item.productId !== productId)
    );
  }

  async function uploadImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Image upload failed");
    }

    const uploaded = data.file || data;

    if (!uploaded.url || !uploaded.publicId) {
      throw new Error("Invalid image upload response");
    }

    return {
      imageUrl: uploaded.url as string,
      imagePublicId: uploaded.publicId as string,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.name.trim() || !form.description.trim()) {
      setError("Name and description are required.");
      return;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) {
      setError("Enter a valid selling price.");
      return;
    }

    if (
      form.compareAtPrice &&
      (!Number.isFinite(Number(form.compareAtPrice)) ||
        Number(form.compareAtPrice) <= Number(form.price))
    ) {
      setError("Compare-at price must be greater than selling price.");
      return;
    }

    if (!Number.isSafeInteger(Number(form.stock)) || Number(form.stock) < 0) {
      setError("Enter a valid stock quantity.");
      return;
    }

    if (!editingHamper && !imageFile) {
      setError("Please select a hamper image.");
      return;
    }

    setSaving(true);

    try {
      let imageData: {
        imageUrl: string;
        imagePublicId: string | null;
      } = {
        imageUrl: editingHamper?.imageUrl || "",
        imagePublicId: editingHamper?.imagePublicId || null,
      };

      if (imageFile) {
        imageData = await uploadImage(imageFile);
      }

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice
          ? Number(form.compareAtPrice)
          : null,
        stock: Number(form.stock),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        imageUrl: imageData.imageUrl,
        imagePublicId: imageData.imagePublicId,
        items: form.items,
      };

      const response = await fetch(
        editingHamper
          ? `/api/admin/gift-hampers/${editingHamper.id}`
          : "/api/admin/gift-hampers",
        {
          method: editingHamper ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save gift hamper");
      }

      setMessage(
        editingHamper
          ? "Gift hamper updated successfully."
          : "Gift hamper created successfully."
      );

      setModalOpen(false);
      setEditingHamper(null);
      setForm(initialForm);
      setImageFile(null);
      setImagePreview("");
      await fetchHampers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteHamper(hamper: GiftHamper) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${hamper.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/gift-hampers/${hamper.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete hamper");
      }

      setMessage("Gift hamper deleted successfully.");

      if (hampers.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await fetchHampers();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed"
      );
    }
  }

  const selectedProductIds = form.items.map((item) => item.productId);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>ALFAMART ADMIN</span>
          <h1>Gift Hamper Management</h1>
          <p>Create and manage your gift hamper collections.</p>
        </div>

        <button className={styles.primaryButton} onClick={openCreateModal}>
          <Plus size={18} />
          Add New Hamper
        </button>
      </div>

      {message && (
        <div className={styles.successMessage}>{message}</div>
      )}

      {error && !modalOpen && (
        <div className={styles.errorMessage}>{error}</div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search hampers..."
          />
        </div>

        <button
          className={styles.refreshButton}
          onClick={fetchHampers}
          disabled={loading}
          type="button"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeading}>
          <div>
            <h2>All Gift Hampers</h2>
            <p>Manage your available hamper products</p>
          </div>
          <span className={styles.countBadge}>{hampers.length} shown</span>
        </div>

        {loading ? (
          <div className={styles.loading}>Loading gift hampers...</div>
        ) : hampers.length === 0 ? (
          <div className={styles.emptyState}>
            <Package size={38} />
            <h3>No gift hampers found</h3>
            <p>Add your first gift hamper to get started.</p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Hamper</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {hampers.map((hamper) => (
                  <tr key={hamper.id}>
                    <td>
                      <div className={styles.hamperInfo}>
                        <img src={hamper.imageUrl} alt={hamper.name} />
                        <div>
                          <strong>{hamper.name}</strong>
                          <small>{hamper.slug}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <strong>₹{Number(hamper.price).toFixed(2)}</strong>
                      {hamper.compareAtPrice && (
                        <small className={styles.oldPrice}>
                          ₹{Number(hamper.compareAtPrice).toFixed(2)}
                        </small>
                      )}
                    </td>

                    <td>{hamper.stock}</td>
                    <td>{hamper.items.length} products</td>

                    <td>
                      <span
                        className={
                          hamper.isActive
                            ? styles.activeBadge
                            : styles.inactiveBadge
                        }
                      >
                        {hamper.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      {hamper.isFeatured ? (
                        <span className={styles.featuredBadge}>
                          <Star size={13} fill="currentColor" />
                          Featured
                        </span>
                      ) : (
                        <span className={styles.muted}>—</span>
                      )}
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.editButton}
                          title="Edit hamper"
                          onClick={() => openEditModal(hamper)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className={styles.deleteButton}
                          title="Delete hamper"
                          onClick={() => deleteHamper(hamper)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className={styles.pagination}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.eyebrow}>ALFAMART</span>
                <h2>
                  {editingHamper ? "Edit Gift Hamper" : "Add New Gift Hamper"}
                </h2>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <label className={styles.field}>
                  <span>Hamper Name *</span>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => updateForm("name", e.target.value)}
                    placeholder="e.g. Premium Festive Hamper"
                  />
                </label>

                <label className={styles.field}>
                  <span>Selling Price (₹) *</span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => updateForm("price", e.target.value)}
                    placeholder="999"
                  />
                </label>

                <label className={styles.field}>
                  <span>Compare-at Price (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(e) =>
                      updateForm("compareAtPrice", e.target.value)
                    }
                    placeholder="1299"
                  />
                </label>

                <label className={styles.field}>
                  <span>Stock Quantity *</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) => updateForm("stock", e.target.value)}
                  />
                </label>

                <label className={`${styles.field} ${styles.fullWidth}`}>
                  <span>Description *</span>
                  <textarea
                    required
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      updateForm("description", e.target.value)
                    }
                    placeholder="Describe the gift hamper..."
                  />
                </label>

                <div className={`${styles.field} ${styles.fullWidth}`}>
                  <span>Hamper Image *</span>
                  <label className={styles.uploadBox}>
                    <Upload size={22} />
                    <strong>Choose hamper image</strong>
                    <small>JPG, PNG or WebP · Maximum 5MB</small>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImage(e.target.files?.[0])}
                    />
                  </label>

                  {imagePreview && (
                    <div className={styles.imagePreview}>
                      <img src={imagePreview} alt="Hamper preview" />
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview(editingHamper?.imageUrl || "");
                        }}
                        disabled={saving}
                      >
                        Remove new image
                      </button>
                    </div>
                  )}
                </div>

                <div className={`${styles.field} ${styles.fullWidth}`}>
                  <span>Include Products in this Hamper</span>

                  <select
                    value=""
                    onChange={(e) => addProduct(e.target.value)}
                  >
                    <option value="">Select a product to add</option>
                    {products
                      .filter(
                        (product) =>
                          !selectedProductIds.includes(product.id)
                      )
                      .map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} {product.sku ? `(${product.sku})` : ""}
                        </option>
                      ))}
                  </select>

                  <div className={styles.selectedProducts}>
                    {form.items.map((item) => {
                      const product = products.find(
                        (p) => p.id === item.productId
                      );

                      if (!product) return null;

                      return (
                        <div
                          className={styles.selectedProduct}
                          key={item.productId}
                        >
                          <div>
                            <strong>{product.name}</strong>
                            <small>
                              ₹{Number(product.price).toFixed(2)} · Stock:{" "}
                              {product.stock}
                            </small>
                          </div>

                          <label>
                            Qty
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(e) =>
                                updateItemQuantity(
                                  item.productId,
                                  Number(e.target.value)
                                )
                              }
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => removeProduct(item.productId)}
                            disabled={saving}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      );
                    })}

                    {form.items.length === 0 && (
                      <p className={styles.noProducts}>
                        No products added. You can also create a hamper
                        without linked products.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.checkboxes}>
                <label>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      updateForm("isActive", e.target.checked)
                    }
                  />
                  Active Hamper
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      updateForm("isFeatured", e.target.checked)
                    }
                  />
                  Featured Hamper
                </label>
              </div>

              {error && (
                <div className={styles.errorMessage}>{error}</div>
              )}

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving
                    ? "Uploading & Saving..."
                    : editingHamper
                      ? "Update Hamper"
                      : "Create Hamper"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
