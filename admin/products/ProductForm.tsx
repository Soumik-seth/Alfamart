
"use client";

import { useEffect, useState, FormEvent } from "react";
import styles from "@/admin/styles/ProductForm.module.css";
import type { Product } from "./ProductManager";

type Category = {
  id: string;
  name: string;
  isActive: boolean;
};

type UploadedFile = {
  url: string;
  publicId: string;
  fileName: string;
  fileType: string;
};

type ExistingImage = {
  id: string;
  imageUrl: string;
  publicId: string;
};

type ExistingDocument = {
  id: string;
  fileUrl: string;
  publicId: string;
  fileName: string;
  fileType: string;
};

type Props = {
  onClose: () => void;
  onCreated: () => void;
  product?: Product | null;
};

export default function ProductForm({
  onClose,
  onCreated,
  product,
}: Props) {
  const isEditing = Boolean(product);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("0");

  const [weight, setWeight] = useState("");
  const [weightUnit, setWeightUnit] = useState("g");

  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [existingImages, setExistingImages] = useState<ExistingImage[]>([]);
  const [existingDocuments, setExistingDocuments] = useState<ExistingDocument[]>([]);

  // Load categories and product details
  useEffect(() => {
    let cancelled = false;

    async function initializeForm() {
      try {
        setLoadingCategories(true);
        setError("");

        const categoryResponse = await fetch("/api/admin/categories");
        const categoryData = await categoryResponse.json();

        if (!categoryResponse.ok) {
          throw new Error(
            categoryData.message || "Could not load categories"
          );
        }

        const categoryList: Category[] = Array.isArray(categoryData)
          ? categoryData
          : categoryData.categories || [];

        if (!cancelled) {
          // Include the current category even if it is inactive.
          setCategories(
            categoryList.filter(
              (category) =>
                category.isActive ||
                category.id === product?.categoryId ||
                category.id === product?.category?.id
            )
          );
        }

        if (product) {
          setLoadingProduct(true);

          const response = await fetch(
            `/api/admin/products/${product.id}`,
            { cache: "no-store" }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              data.message || "Could not load product details"
            );
          }

          const current = data.product;

          if (cancelled) return;

          setName(current.name || "");
          setSku(current.sku || "");
          setCategoryId(current.categoryId || current.category?.id || "");
          setShortDescription(current.shortDescription || "");
          setDescription(current.description || "");
          setPrice(String(current.price ?? ""));
          setOriginalPrice(
            current.originalPrice == null
              ? ""
              : String(current.originalPrice)
          );
          setStock(String(current.stock ?? 0));
          setWeight(
            current.weight == null ? "" : String(current.weight)
          );
          setWeightUnit(current.weightUnit || "g");
          setIsActive(Boolean(current.isActive));
          setIsFeatured(Boolean(current.isFeatured));

          setExistingImages(
            (current.images || []).map((image: ExistingImage) => ({
              id: image.id,
              imageUrl: image.imageUrl,
              publicId: image.publicId,
            }))
          );

          setExistingDocuments(
            (current.documents || []).map(
              (document: ExistingDocument) => ({
                id: document.id,
                fileUrl: document.fileUrl,
                publicId: document.publicId,
                fileName: document.fileName,
                fileType: document.fileType,
              })
            )
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to initialize product form."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
          setLoadingProduct(false);
        }
      }
    }

    initializeForm();

    return () => {
      cancelled = true;
    };
  }, [product]);

  function handleImages(files: FileList | null) {
    if (!files) return;

    const selected = Array.from(files);
    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (selected.some((file) => !allowed.includes(file.type))) {
      setError("Only JPG, JPEG, PNG and WebP images are allowed.");
      return;
    }

    if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be smaller than 5MB.");
      return;
    }

    setError("");

    setImageFiles((previous) => [...previous, ...selected]);

    selected.forEach((file) => {
      const reader = new FileReader();

      reader.onload = () => {
        setImagePreviews((previous) => [
          ...previous,
          String(reader.result),
        ]);
      };

      reader.readAsDataURL(file);
    });
  }

  function removeNewImage(index: number) {
    setImageFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );

    setImagePreviews((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function removeExistingImage(id: string) {
    setExistingImages((previous) =>
      previous.filter((image) => image.id !== id)
    );
  }

  function handlePdfs(files: FileList | null) {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.some((file) => file.type !== "application/pdf")) {
      setError("Only PDF documents are allowed.");
      return;
    }

    if (selected.some((file) => file.size > 10 * 1024 * 1024)) {
      setError("Each PDF must be smaller than 10MB.");
      return;
    }

    setError("");
    setPdfFiles((previous) => [...previous, ...selected]);
  }

  function removePdf(index: number) {
    setPdfFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function removeExistingDocument(id: string) {
    setExistingDocuments((previous) =>
      previous.filter((document) => document.id !== id)
    );
  }

  async function uploadFile(file: File): Promise<UploadedFile> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || data.error || `Upload failed: ${file.name}`
      );
    }

    const uploaded = data.file || data;

    if (!uploaded.url || !uploaded.publicId) {
      throw new Error(`Invalid upload response for ${file.name}`);
    }

    return {
      url: uploaded.url,
      publicId: uploaded.publicId,
      fileName: uploaded.fileName || file.name,
      fileType: uploaded.fileType || file.type,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!description.trim()) {
      setError("Description is required.");
      return;
    }

    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
      setError("Enter a valid selling price.");
      return;
    }

    if (
      originalPrice &&
      (!Number.isFinite(Number(originalPrice)) ||
        Number(originalPrice) < Number(price))
    ) {
      setError(
        "Original price must be greater than or equal to selling price."
      );
      return;
    }

    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setError("Enter a valid stock quantity.");
      return;
    }

    if (
      !weight ||
      !Number.isFinite(Number(weight)) ||
      Number(weight) <= 0
    ) {
      setError("Enter a valid product weight.");
      return;
    }

    setSaving(true);

    try {
      const uploadedImages: UploadedFile[] = [];

      for (const file of imageFiles) {
        uploadedImages.push(await uploadFile(file));
      }

      const uploadedDocuments: UploadedFile[] = [];

      for (const file of pdfFiles) {
        uploadedDocuments.push(await uploadFile(file));
      }

      const images = [
        ...existingImages.map((image) => ({
          url: image.imageUrl,
          publicId: image.publicId,
        })),
        ...uploadedImages.map((image) => ({
          url: image.url,
          publicId: image.publicId,
        })),
      ];

      const documents = [
        ...existingDocuments.map((document) => ({
          url: document.fileUrl,
          publicId: document.publicId,
          fileName: document.fileName,
          fileType: document.fileType,
        })),
        ...uploadedDocuments.map((document) => ({
          url: document.url,
          publicId: document.publicId,
          fileName: document.fileName,
          fileType: document.fileType,
        })),
      ];

      const payload = {
        name: name.trim(),
        sku: sku.trim() || null,
        categoryId,
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        price: Number(price),
        originalPrice: originalPrice
          ? Number(originalPrice)
          : null,
        stock: Number(stock),
        weight: Number(weight),
        weightUnit,
        isActive,
        isFeatured,
        images,
        documents,
      };

      const response = await fetch(
        isEditing
          ? `/api/admin/products/${product!.id}`
          : "/api/admin/products",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Product could not be saved."
        );
      }

      alert(
        isEditing
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h2>{isEditing ? "Edit Product" : "Add New Product"}</h2>
            <p>
              {isEditing
                ? "Update product details for AlfaMart"
                : "Enter product details for AlfaMart"}
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={saving}
          >
            ✕
          </button>
        </div>

        {loadingProduct ? (
          <p style={{ padding: "24px" }}>Loading product details...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label>Product Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. A2 Gir Cow Ghee"
                />
              </div>

              <div className={styles.field}>
                <label>SKU</label>
                <input
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. ALFA-GHEE-001"
                />
              </div>

              <div className={styles.field}>
                <label>Category *</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={loadingCategories}
                >
                  <option value="">
                    {loadingCategories
                      ? "Loading..."
                      : "Select category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {!loadingCategories && categories.length === 0 && (
                  <small>No active categories found. Add a category first.</small>
                )}
              </div>

              <div className={styles.field}>
                <label>Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label>Product Weight *</label>

                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    required
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="500"
                  />

                  <select
                    value={weightUnit}
                    onChange={(e) => setWeightUnit(e.target.value)}
                    required
                  >
                    <option value="g">Gram (g)</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="ml">Millilitre (ml)</option>
                    <option value="L">Litre (L)</option>
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label>Selling Price (₹) *</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label>Original Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                />
              </div>

              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label>Short Description</label>
                <input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="A short introduction to the product"
                />
              </div>

              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label>Full Description *</label>
                <textarea
                  required
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write complete product details..."
                />
              </div>

              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label>Product Images</label>

                {existingImages.length > 0 && (
                  <>
                    <p style={{ fontSize: "13px", marginBottom: "8px" }}>
                      Existing images
                    </p>

                    <div className={styles.previewGrid}>
                      {existingImages.map((image) => (
                        <div
                          className={styles.previewItem}
                          key={image.id}
                        >
                          <img src={image.imageUrl} alt="Product" />

                          <button
                            type="button"
                            onClick={() =>
                              removeExistingImage(image.id)
                            }
                            disabled={saving}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  multiple
                  onChange={(e) => handleImages(e.target.files)}
                />

                <div className={styles.previewGrid}>
                  {imagePreviews.map((preview, index) => (
                    <div
                      className={styles.previewItem}
                      key={`${preview}-${index}`}
                    >
                      <img
                        src={preview}
                        alt={`New product preview ${index + 1}`}
                      />

                      <button
                        type="button"
                        onClick={() => removeNewImage(index)}
                        disabled={saving}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label>Product PDF Documents</label>

                {existingDocuments.map((document) => (
                  <div className={styles.fileItem} key={document.id}>
                    <a
                      href={document.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {document.fileName}
                    </a>

                    <button
                      type="button"
                      onClick={() =>
                        removeExistingDocument(document.id)
                      }
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={(e) => handlePdfs(e.target.files)}
                />

                {pdfFiles.map((file, index) => (
                  <div
                    className={styles.fileItem}
                    key={`${file.name}-${index}`}
                  >
                    <span>{file.name}</span>

                    <button
                      type="button"
                      onClick={() => removePdf(index)}
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active Product
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Featured Product
              </label>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.footer}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving || loadingCategories || loadingProduct}
              >
                {saving
                  ? "Uploading & Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Save Product"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
