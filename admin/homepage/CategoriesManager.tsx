
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/admin/styles/HomepageCategories.module.css";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  showOnHomepage: boolean;
  sortOrder: number;
};

type UploadedFile = {
  url: string;
  publicId: string;
};

export default function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<
    Record<string, File>
  >({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/categories", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load categories.");
      }

      setCategories(data.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  function updateCategory(
    id: string,
    field: keyof Category,
    value: string | number | boolean
  ) {
    setCategories((previous) =>
      previous.map((category) =>
        category.id === id
          ? { ...category, [field]: value }
          : category
      )
    );
  }

  function handleFileChange(id: string, file?: File) {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be smaller than 5MB.");
      return;
    }

    setError("");
    setSelectedFiles((previous) => ({
      ...previous,
      [id]: file,
    }));
  }

  async function uploadImage(file: File): Promise<UploadedFile> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Image upload failed.");
    }

    const uploaded = data.file || data;

    if (!uploaded.url) {
      throw new Error("Invalid image upload response.");
    }

    return {
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }

  async function saveCategory(category: Category) {
    try {
      setSavingId(category.id);
      setError("");
      setSuccess("");

      let imageUrl = category.imageUrl;

      const selectedFile = selectedFiles[category.id];

      // Upload new image if selected
      if (selectedFile) {
        const uploaded = await uploadImage(selectedFile);
        imageUrl = uploaded.url;
      }

      const response = await fetch(
        `/api/admin/categories/${category.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: category.name,
            imageUrl,
            sortOrder: Number(category.sortOrder),
            showOnHomepage: category.showOnHomepage,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Category update failed.");
      }

      setCategories((previous) =>
        previous.map((item) =>
          item.id === category.id ? data.category : item
        )
      );

      setSelectedFiles((previous) => {
        const updated = { ...previous };
        delete updated[category.id];
        return updated;
      });

      setSuccess(`${category.name} updated successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSavingId(null);
    }
  }

  async function toggleHomepage(category: Category) {
    const updatedValue = !category.showOnHomepage;

    // Update UI only after the API confirms the change
    try {
      setSavingId(category.id);
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/admin/categories/${category.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            showOnHomepage: updatedValue,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Visibility update failed.");
      }

      setCategories((previous) =>
        previous.map((item) =>
          item.id === category.id ? data.category : item
        )
      );

      setSuccess(
        `${category.name} ${
          updatedValue ? "shown on" : "hidden from"
        } Homepage.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Homepage Categories</h1>
          <p>
            Manage category images, names, visibility and display order.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={fetchCategories}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className={styles.info}>
        Changes to category names and images also apply to the Shop Page.
        Hiding a category here does not deactivate it in the Shop.
      </div>

      {error && <div className={styles.error}>{error}</div>}
      {success && <div className={styles.success}>{success}</div>}

      {loading ? (
        <div className={styles.message}>Loading categories...</div>
      ) : categories.length === 0 ? (
        <div className={styles.empty}>
          No categories found. Add categories from Category Management.
        </div>
      ) : (
        <div className={styles.list}>
          {categories.map((category) => (
            <div className={styles.categoryCard} key={category.id}>
              <div className={styles.imageSection}>
                {category.imageUrl ? (
                  <img
                    src={category.imageUrl}
                    alt={category.name}
                    className={styles.image}
                  />
                ) : (
                  <div className={styles.imagePlaceholder}>
                    🌿
                  </div>
                )}

                {selectedFiles[category.id] && (
                  <small className={styles.fileName}>
                    New image selected
                  </small>
                )}

                <label className={styles.uploadButton}>
                  Change Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      handleFileChange(
                        category.id,
                        e.target.files?.[0]
                      )
                    }
                    hidden
                  />
                </label>
              </div>

              <div className={styles.details}>
                <div className={styles.field}>
                  <label>Category Name</label>
                  <input
                    value={category.name}
                    onChange={(e) =>
                      updateCategory(
                        category.id,
                        "name",
                        e.target.value
                      )
                    }
                    disabled={savingId === category.id}
                  />
                </div>

                <div className={styles.field}>
                  <label>Display Order</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={category.sortOrder}
                    onChange={(e) =>
                      updateCategory(
                        category.id,
                        "sortOrder",
                        Number(e.target.value)
                      )
                    }
                    disabled={savingId === category.id}
                  />
                </div>

                <div className={styles.statusRow}>
                  <div>
                    <strong>Homepage Visibility</strong>
                    <small>
                      {category.showOnHomepage
                        ? "Visible on Homepage"
                        : "Hidden from Homepage"}
                    </small>
                  </div>

                  <button
                    type="button"
                    className={
                      category.showOnHomepage
                        ? styles.visibleButton
                        : styles.hiddenButton
                    }
                    onClick={() => toggleHomepage(category)}
                    disabled={savingId === category.id}
                  >
                    {category.showOnHomepage ? "Visible" : "Hidden"}
                  </button>
                </div>

                <div className={styles.bottomRow}>
                  <span
                    className={
                      category.isActive
                        ? styles.active
                        : styles.inactive
                    }
                  >
                    Shop: {category.isActive ? "Active" : "Inactive"}
                  </span>

                  <button
                    type="button"
                    className={styles.saveButton}
                    onClick={() => saveCategory(category)}
                    disabled={savingId === category.id}
                  >
                    {savingId === category.id
                      ? "Saving..."
                      : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
