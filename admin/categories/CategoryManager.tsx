
"use client";

import { useEffect, useState } from "react";
import styles from "@/admin/styles/Categories.module.css";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
};

const emptyForm = {
  name: "",
  description: "",
  sortOrder: "0",
  isActive: true,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadCategories() {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/categories");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load categories.");
      }

      setCategories(data.categories);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  // Generate image preview
  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(selectedImage);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  function updateField(
    field: keyof typeof emptyForm,
    value: string | boolean
  ) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setSelectedImage(null);
    setExistingImageUrl("");
    setPreviewUrl("");
    setFileInputKey((previous) => previous + 1);
  }

  function editCategory(category: Category) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      description: category.description || "",
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });

    setExistingImageUrl(category.imageUrl || "");
    setSelectedImage(null);
    setFileInputKey((previous) => previous + 1);

    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setMessage("Only JPG, JPEG, PNG and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setMessage("Image size must be below 5 MB.");
      event.target.value = "";
      return;
    }

    setMessage("");
    setSelectedImage(file);
  }

  // Upload image to Cloudinary
  async function uploadCategoryImage(): Promise<string> {
    if (!selectedImage) {
      return existingImageUrl;
    }

    const uploadData = new FormData();
    uploadData.append("file", selectedImage);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: uploadData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Image upload failed.");
    }

    if (!data.file?.url) {
      throw new Error("Image URL was not returned by the server.");
    }

    return data.file.url;
  }

  async function saveCategory(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      // 1. Upload image if a new image is selected
      const imageUrl = await uploadCategoryImage();

      // 2. Save category details
      const response = await fetch(
        editingId
          ? `/api/admin/categories/${editingId}`
          : "/api/admin/categories",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name,
            description: form.description,
            imageUrl,
            sortOrder: Number(form.sortOrder),
            isActive: form.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save category.");
      }

      setMessage(data.message);

      resetForm();
      await loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category: Category) {
    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isActive: !category.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status.");
      }

      await loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete category.");
      }

      setMessage(data.message);
      await loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>STORE MANAGEMENT</p>
          <h1>Categories</h1>
          <p>Organize and manage your AlfaMart product categories.</p>
        </div>

        <span className={styles.totalCount}>
          {categories.length} Categories
        </span>
      </div>

      {message && (
        <div className={styles.message} role="status">
          {message}
        </div>
      )}

      <section className={styles.formCard}>
        <div className={styles.cardHeading}>
          <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>
          <p>Enter the category information below.</p>
        </div>

        <form onSubmit={saveCategory} className={styles.form}>
          <label>
            Category Name
            <input
              value={form.name}
              onChange={(event) =>
                updateField("name", event.target.value)
              }
              placeholder="e.g. A2 Gir Cow Ghee"
              maxLength={80}
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Write a short category description..."
              rows={4}
            />
          </label>

          {/* CATEGORY IMAGE UPLOAD */}
          <div>
            <label htmlFor="categoryImage">
              Category Picture
            </label>

            <input
              key={fileInputKey}
              id="categoryImage"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={saving}
            />

            <small>
              Supported formats: JPG, JPEG, PNG, WebP. Maximum size: 5 MB.
            </small>

            {(previewUrl || existingImageUrl) && (
              <div style={{ marginTop: "12px" }}>
                <p>
                  {selectedImage ? "New Image Preview" : "Current Image"}
                </p>

                <img
                  src={previewUrl || existingImageUrl}
                  alt="Category preview"
                  style={{
                    width: "160px",
                    height: "130px",
                    objectFit: "cover",
                    borderRadius: "10px",
                    border: "1px solid #ddd",
                  }}
                />
              </div>
            )}
          </div>

          <div className={styles.formRow}>
            <label>
              Display Order
              <input
                type="number"
                min="0"
                step="1"
                value={form.sortOrder}
                onChange={(event) =>
                  updateField("sortOrder", event.target.value)
                }
              />
            </label>

            <label className={styles.statusLabel}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  updateField("isActive", event.target.checked)
                }
              />
              Active category
            </label>
          </div>

          <div className={styles.formActions}>
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Category"
                  : "Add Category"}
            </button>

            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className={styles.listCard}>
        <div className={styles.cardHeading}>
          <h2>All Categories</h2>
          <p>Manage your existing categories.</p>
        </div>

        {loading ? (
          <p className={styles.empty}>Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className={styles.empty}>
            No categories found. Add your first category.
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Slug</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <strong>{category.name}</strong>
                      <small>
                        {category.description || "No description"}
                      </small>
                    </td>

                    <td>{category.slug}</td>
                    <td>{category.sortOrder}</td>

                    <td>
                      <button
                        type="button"
                        className={
                          category.isActive
                            ? styles.activeStatus
                            : styles.inactiveStatus
                        }
                        onClick={() => toggleStatus(category)}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          onClick={() => editCategory(category)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => deleteCategory(category)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
