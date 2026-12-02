
"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/app/shop/page";
import {
  ShoppingBag,
  Minus,
  Plus,
  Check,
  ArrowLeft,
  Package,
  Truck,
  ShieldCheck,
} from "lucide-react";
import "./GiftHamperDetails.css";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

type HamperItem = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    stock: number;
    image: string;
  };
};

type GiftHamper = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string;
  stock: number;
  isFeatured: boolean;
  discount: number;
  items: HamperItem[];
};

export default function GiftHamperDetailsPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="ghd-loading">
          <div className="ghd-spinner" />
          <p>Loading gift hamper...</p>
        </div>
      }
    >
      <GiftHamperContent params={params} />
    </Suspense>
  );
}

function GiftHamperContent({ params }: PageProps) {
  const { slug } = use(params);
  const { addToCart } = useCart();

  const [hamper, setHamper] = useState<GiftHamper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchHamper = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/gift-hampers/${slug}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Gift hamper not found");
        }

        if (!cancelled) {
          setHamper(data.hamper);
          setQuantity(1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchHamper();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const increaseQuantity = () => {
    if (!hamper) return;

    setQuantity((prev) => Math.min(prev + 1, hamper.stock));
  };

  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleAddToCart = () => {
    if (!hamper || hamper.stock <= 0) return;

    const cartProduct: Product = {
      id: `gift-hamper-${hamper.id}`,
      name: hamper.name,
      slug: hamper.slug,
      description: hamper.description,
      image: hamper.imageUrl,
      category: "Gift Hamper",
      categorySlug: "gift-hamper",
      categoryId: "gift-hamper",
      weight: "1 Hamper",
      price: hamper.price,
      originalPrice: hamper.compareAtPrice,
      discount: hamper.discount,
      stock: hamper.stock,
    };

    for (let i = 0; i < quantity; i++) {
      addToCart(cartProduct);
    }

    setCartMessage(`${quantity} x ${hamper.name} added to your cart!`);

    window.setTimeout(() => {
      setCartMessage("");
    }, 2500);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="ghd-loading">
          <div className="ghd-spinner" />
          <p>Loading gift hamper...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !hamper) {
    return (
      <>
        <Navbar />
        <div className="ghd-error">
          <h2>Gift Hamper Not Found</h2>
          <p>{error || "This gift hamper is not available."}</p>

          <Link href="/gift-hamper" className="ghd-back-btn">
            <ArrowLeft size={18} />
            Back to Gift Hampers
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      {cartMessage && (
        <div className="ghd-toast" role="status">
          <span className="ghd-toast-icon">
            <Check size={20} />
          </span>

          <div>
            <strong>Added to Cart!</strong>
            <p>{cartMessage}</p>
          </div>
        </div>
      )}

      <main className="ghd-page">
        <div className="ghd-container">
          {/* Breadcrumb */}
          <div className="ghd-breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/gift-hamper">Gift Hampers</Link>
            <span>/</span>
            <span>{hamper.name}</span>
          </div>

          {/* Main Details */}
          <section className="ghd-details">
            <div className="ghd-image-section">
              <div className="ghd-main-image">
                {hamper.discount > 0 && (
                  <span className="ghd-discount">
                    {hamper.discount}% OFF
                  </span>
                )}

                <Image
                  src={hamper.imageUrl}
                  alt={hamper.name}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="ghd-product-image"
                />
              </div>
            </div>

            <div className="ghd-info">
              <span className="ghd-category-label">
                ALFAMART GIFT COLLECTION
              </span>

              <h1>{hamper.name}</h1>

              <p className="ghd-description">
                {hamper.description}
              </p>

              <div className="ghd-price-row">
                <span className="ghd-price">
                  ₹{hamper.price.toLocaleString("en-IN")}
                </span>

                {hamper.compareAtPrice !== null &&
                  hamper.compareAtPrice > hamper.price && (
                    <span className="ghd-old-price">
                      ₹{hamper.compareAtPrice.toLocaleString("en-IN")}
                    </span>
                  )}

                {hamper.discount > 0 && (
                  <span className="ghd-save">
                    Save {hamper.discount}%
                  </span>
                )}
              </div>

              <div className="ghd-stock">
                <span
                  className={
                    hamper.stock > 0
                      ? "ghd-stock-dot"
                      : "ghd-stock-dot out"
                  }
                />

                {hamper.stock > 0
                  ? `${hamper.stock} hampers available`
                  : "Currently out of stock"}
              </div>

              {/* Quantity */}
              <div className="ghd-quantity-section">
                <span>Quantity</span>

                <div className="ghd-quantity-control">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>

                  <span>{quantity}</span>

                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= hamper.stock}
                    aria-label="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* Add to Cart */}
              <button
                type="button"
                className="ghd-add-cart"
                onClick={handleAddToCart}
                disabled={hamper.stock <= 0}
              >
                <ShoppingBag size={19} />
                {hamper.stock > 0 ? "Add to Cart" : "Out of Stock"}
              </button>

              {/* Benefits */}
              <div className="ghd-benefits">
                <div>
                  <Package size={21} />
                  <span>Carefully Packed</span>
                </div>

                <div>
                  <Truck size={21} />
                  <span>Pan India Shipping</span>
                </div>

                <div>
                  <ShieldCheck size={21} />
                  <span>Quality Assured</span>
                </div>
              </div>
            </div>
          </section>

          {/* Included Products */}
          <section className="ghd-included">
            <div className="ghd-section-heading">
              <span>INSIDE THE HAMPER</span>
              <h2>What&apos;s Included?</h2>
              <p>
                Discover the carefully selected products included in this
                gift hamper.
              </p>
            </div>

            {hamper.items.length > 0 ? (
              <div className="ghd-items-grid">
                {hamper.items.map((item) => (
                  <div className="ghd-item-card" key={item.id}>
                    <div className="ghd-item-image">
                      {item.product.image ? (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          sizes="(max-width: 600px) 50vw, 220px"
                        />
                      ) : (
                        <Package size={35} />
                      )}
                    </div>

                    <div className="ghd-item-info">
                      <h3>{item.product.name}</h3>
                      <p>Quantity: {item.quantity}</p>
                      <span>
                        ₹{item.product.price.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="ghd-no-items">
                Product details will be updated soon.
              </p>
            )}
          </section>

          {/* Continue Shopping */}
          <div className="ghd-continue">
            <Link href="/gift-hamper">
              <ArrowLeft size={17} />
              Explore More Gift Hampers
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
