
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./HeroSliderManager.module.css";

type HeroSlide = {
  id: string;
  title: string | null;
  subtitle: string | null;
  imageUrl: string;
  publicId: string;
  buttonText: string | null;
  buttonLink: string | null;
  sortOrder: number;
  isActive: boolean;
};

type SlideForm = {
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  sortOrder: number;
  isActive: boolean;
};

const EMPTY_FORM: SlideForm = {
  title: "",
  subtitle: "",
  buttonText: "Shop Now",
  buttonLink: "/shop",
  sortOrder: 0,
  isActive: true,
};

export default function HeroSliderManager() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [form, setForm] = useState<SlideForm>(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSlides = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/hero-slides", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load slides.");
      }

      setSlides(data.slides || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load slides."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSlides();
  }, [loadSlides]);

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function handleInputChange(
    field: keyof SlideForm,
    value: string | boolean | number
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleFileChange(file: File | null) {
    setError("");
    setMessage("");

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
      setError("Image size must be below 5 MB.");
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPreview("");
    setEditingId(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function startEditing(slide: HeroSlide) {
    setEditingId(slide.id);

    setForm({
      title: slide.title || "",
      subtitle: slide.subtitle || "",
      buttonText: slide.buttonText || "",
      buttonLink: slide.buttonLink || "",
      sortOrder: slide.sortOrder,
      isActive: slide.isActive,
    });

    setSelectedFile(null);
    setPreview(slide.imageUrl);
    setMessage("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function uploadImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/hero-upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Image upload failed.");
    }

    return data.image as {
      url: string;
      publicId: string;
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      let imageUrl = "";
      let publicId = "";

      // Upload a new image when selected
      if (selectedFile) {
        const uploadedImage = await uploadImage(selectedFile);
        imageUrl = uploadedImage.url;
        publicId = uploadedImage.publicId;
      }

      if (!editingId && !selectedFile) {
        throw new Error("Please select a hero image.");
      }

      const payload: Record<string, unknown> = {
        title: form.title,
        subtitle: form.subtitle,
        buttonText: form.buttonText,
        buttonLink: form.buttonLink,
        sortOrder: form.sortOrder,
        isActive: form.isActive,
      };

      if (imageUrl && publicId) {
        payload.imageUrl = imageUrl;
        payload.publicId = publicId;
      }

      const response = await fetch(
        editingId
          ? `/api/admin/hero-slides/${editingId}`
          : "/api/admin/hero-slides",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save slide.");
      }

      setMessage(
        editingId
          ? "Hero slide updated successfully."
          : "Hero slide created successfully."
      );

      resetForm();
      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(slide: HeroSlide) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/hero-slides/${slide.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isActive: !slide.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update status.");
      }

      setMessage("Slide status updated.");
      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Status update failed."
      );
    }
  }

  async function deleteSlide(slide: HeroSlide) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this hero slide?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/hero-slides/${slide.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete slide.");
      }

      if (editingId === slide.id) {
        resetForm();
      }

      setMessage("Hero slide deleted successfully.");
      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed."
      );
    }
  }

  async function changeOrder(slide: HeroSlide, direction: -1 | 1) {
    const sortedSlides = [...slides].sort(
      (a, b) => a.sortOrder - b.sortOrder
    );

    const index = sortedSlides.findIndex(
      (item) => item.id === slide.id
    );

    const target = sortedSlides[index + direction];

    if (!target) return;

    setError("");
    setMessage("");

    try {
      const firstResponse = await fetch(
        `/api/admin/hero-slides/${slide.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: target.sortOrder }),
        }
      );

      if (!firstResponse.ok) {
        const data = await firstResponse.json();
        throw new Error(data.message || "Failed to change order.");
      }

      const secondResponse = await fetch(
        `/api/admin/hero-slides/${target.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: slide.sortOrder }),
        }
      );

      if (!secondResponse.ok) {
        const data = await secondResponse.json();
        throw new Error(data.message || "Failed to change order.");
      }

      setMessage("Slide order updated.");
      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Order update failed."
      );
      await loadSlides();
    }
  }

  const sortedSlides = [...slides].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Hero Slider Management</h1>
          <p>Manage homepage banners and slider images.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={loadSlides}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {message && (
        <div className={styles.successMessage}>{message}</div>
      )}

      {error && (
        <div className={styles.errorMessage}>{error}</div>
      )}

      <section className={styles.formCard}>
        <h2>{editingId ? "Edit Hero Slide" : "Add New Hero Slide"}</h2>

        <form onSubmit={handleSubmit}>
          <div className={styles.uploadArea}>
            <label className={styles.fieldLabel}>
              Hero Image *
            </label>

            {preview ? (
              <div className={styles.previewBox}>
                <img src={preview} alt="Hero preview" />
              </div>
            ) : (
              <div className={styles.uploadPlaceholder}>
                <span className={styles.uploadIcon}>＋</span>
                <strong>Upload Hero Image</strong>
                <span>JPG, PNG or WebP · Maximum 5 MB</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                handleFileChange(event.target.files?.[0] || null)
              }
              className={styles.fileInput}
            />

            <button
              type="button"
              className={styles.chooseButton}
              onClick={() => fileInputRef.current?.click()}
            >
              {preview ? "Change Image" : "Choose Image"}
            </button>
          </div>

          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label htmlFor="hero-title">Title</label>
              <input
                id="hero-title"
                type="text"
                value={form.title}
                onChange={(event) =>
                  handleInputChange("title", event.target.value)
                }
                placeholder="Enter hero title"
                maxLength={150}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="hero-subtitle">Subtitle</label>
              <textarea
                id="hero-subtitle"
                value={form.subtitle}
                onChange={(event) =>
                  handleInputChange("subtitle", event.target.value)
                }
                placeholder="Enter hero subtitle"
                rows={3}
                maxLength={1000}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="hero-button-text">Button Text</label>
              <input
                id="hero-button-text"
                type="text"
                value={form.buttonText}
                onChange={(event) =>
                  handleInputChange("buttonText", event.target.value)
                }
                placeholder="Shop Now"
                maxLength={50}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="hero-button-link">Button Link</label>
              <input
                id="hero-button-link"
                type="text"
                value={form.buttonLink}
                onChange={(event) =>
                  handleInputChange("buttonLink", event.target.value)
                }
                placeholder="/shop"
                maxLength={500}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="hero-sort-order">Display Order</label>
              <input
                id="hero-sort-order"
                type="number"
                min={0}
                step={1}
                value={form.sortOrder}
                onChange={(event) =>
                  handleInputChange(
                    "sortOrder",
                    Math.max(0, Number(event.target.value) || 0)
                  )
                }
              />
            </div>

            <label className={styles.activeCheckbox}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  handleInputChange("isActive", event.target.checked)
                }
              />
              <span>Show this slide on homepage</span>
            </label>
          </div>

          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.saveButton}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Slide"
                  : "Add Hero Slide"}
            </button>

            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
                disabled={saving}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className={styles.listSection}>
        <div className={styles.listHeader}>
          <div>
            <h2>All Hero Slides</h2>
            <p>{slides.length} slide(s) available</p>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading slides...</div>
        ) : sortedSlides.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No hero slides found.</strong>
            <span>Upload your first hero image above.</span>
          </div>
        ) : (
          <div className={styles.slideList}>
            {sortedSlides.map((slide, index) => (
              <article key={slide.id} className={styles.slideCard}>
                <div className={styles.slideImage}>
                  <img src={slide.imageUrl} alt={slide.title || "Hero slide"} />
                  <span className={styles.orderBadge}>
                    #{index + 1}
                  </span>
                </div>

                <div className={styles.slideDetails}>
                  <h3>{slide.title || "Untitled Slide"}</h3>
                  <p>
                    {slide.subtitle || "No subtitle added."}
                  </p>

                  <div className={styles.slideMeta}>
                    <span
                      className={
                        slide.isActive
                          ? styles.activeBadge
                          : styles.inactiveBadge
                      }
                    >
                      {slide.isActive ? "Active" : "Inactive"}
                    </span>
                    <span>Order: {slide.sortOrder}</span>
                  </div>
                </div>

                <div className={styles.slideActions}>
                  <div className={styles.orderButtons}>
                    <button
                      type="button"
                      title="Move up"
                      disabled={index === 0}
                      onClick={() => changeOrder(slide, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={index === sortedSlides.length - 1}
                      onClick={() => changeOrder(slide, 1)}
                    >
                      ↓
                    </button>
                  </div>

                  <button
                    type="button"
                    className={styles.editButton}
                    onClick={() => startEditing(slide)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className={styles.statusButton}
                    onClick={() => toggleActive(slide)}
                  >
                    {slide.isActive ? "Hide" : "Show"}
                  </button>

                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => deleteSlide(slide)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
