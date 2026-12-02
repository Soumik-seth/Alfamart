
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";

import "./ProductDetails.css";

type ProductImage = {
  id: string;
  imageUrl: string;
};

type ProductDetails = {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  price: number;
  originalPrice: number | null;
  discount: number;
  weight: string;
  stock: number;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  images: ProductImage[];
};

function ProductDetailsContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const { addToCart } = useCart();

  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [currentImage, setCurrentImage] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/shop/${encodeURIComponent(slug)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Product not found");
        }

        setProduct(data.product);

        if (data.product.images?.length > 0) {
          setCurrentImage(data.product.images[0].imageUrl);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchProduct();
    }
  }, [slug]);

  const increaseQuantity = () => {
    if (product && quantity < product.stock) {
      setQuantity((prev) => prev + 1);
    }
  };

  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleAddToCart = () => {
    if (!product || product.stock <= 0) return;

    const cartProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      image: product.images[0]?.imageUrl || "",
      category: product.category.name,
      categorySlug: product.category.slug,
      categoryId: product.category.id,
      weight: product.weight,
      price: product.price,
      originalPrice: product.originalPrice,
      discount: product.discount,
      stock: product.stock,
    };

    // Add the selected quantity to the cart.
    for (let i = 0; i < quantity; i++) {
      addToCart(cartProduct);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="product-loading">
          <p>Loading product...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Navbar />
        <div className="product-error">
          <h2>Product Not Found</h2>
          <p>{error || "This product is not available."}</p>
          <Link href="/shop">Back to Shop</Link>
        </div>
        <Footer />
      </>
    );
  }

  const hasDiscount =
    product.originalPrice !== null &&
    product.originalPrice > product.price;

  return (
    <>
      <Navbar />

      <main className="product-details-page">
        <div className="product-breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/shop">Shop</Link>
          <span>/</span>
          <Link href={`/shop?category=${product.category.slug}`}>
            {product.category.name}
          </Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>

        <div className="product-details-container">
          {/* Product Images */}
          <div className="product-gallery">
            <div className="product-main-image">
              {currentImage ? (
                <Image
                  src={currentImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{ objectFit: "contain" }}
                />
              ) : (
                <div className="no-product-image">
                  No Image Available
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="product-thumbnails">
                {product.images.map((image) => (
                  <button
                    type="button"
                    key={image.id}
                    className={
                      currentImage === image.imageUrl
                        ? "thumbnail active"
                        : "thumbnail"
                    }
                    onClick={() => setCurrentImage(image.imageUrl)}
                  >
                    <Image
                      src={image.imageUrl}
                      alt={product.name}
                      fill
                      sizes="90px"
                      style={{ objectFit: "contain" }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Information */}
          <div className="product-info">
            <p className="product-category">
              {product.category.name}
            </p>

            <h1>{product.name}</h1>

            {product.shortDescription && (
              <p className="product-short-description">
                {product.shortDescription}
              </p>
            )}

            <div className="product-detail-price">
              <span className="current-price">
                ₹{product.price.toFixed(2)}
              </span>

              {hasDiscount && (
                <>
                  <span className="original-price">
                    ₹{product.originalPrice!.toFixed(2)}
                  </span>
                  <span className="discount-badge">
                    {product.discount}% OFF
                  </span>
                </>
              )}
            </div>

            <p className="product-weight">
              Weight: <strong>{product.weight || "Not specified"}</strong>
            </p>

            <div className="product-stock">
              {product.stock > 0 ? (
                <span className="in-stock">
                  In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="out-of-stock">Out of Stock</span>
              )}
            </div>

            {/* Quantity */}
            {product.stock > 0 && (
              <div className="product-quantity">
                <span>Quantity:</span>

                <div className="quantity-control">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                  >
                    -
                  </button>

                  <span>{quantity}</span>

                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Add to Cart */}
            <button
              type="button"
              className="product-add-cart"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
            >
              {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </button>

            <div className="product-description">
              <h3>Product Description</h3>
              <p>{product.description}</p>
            </div>

            <Link href="/shop" className="continue-shopping">
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="product-loading">
          <p>Loading product...</p>
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
