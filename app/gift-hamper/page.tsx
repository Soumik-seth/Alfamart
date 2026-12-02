
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/app/shop/page";
import "./GiftHamper.css";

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
};

export default function GiftHamperPage() {
  const [hampers, setHampers] = useState<GiftHamper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  const { addToCart } = useCart();

  // FETCH GIFT HAMPERS
  useEffect(() => {
    let cancelled = false;

    const fetchHampers = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/gift-hampers");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load gift hampers"
          );
        }

        if (!cancelled) {
          setHampers(data.hampers || []);
        }
      } catch (err) {
        console.error("Gift Hamper Error:", err);

        if (!cancelled) {
          setError(
            "Unable to load gift hampers. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchHampers();

    return () => {
      cancelled = true;
    };
  }, []);

  // ADD TO CART
  const handleAddToCart = (hamper: GiftHamper) => {
    if (hamper.stock <= 0) return;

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

    addToCart(cartProduct);

    setCartMessage(
      `${hamper.name} added to cart successfully!`
    );

    window.setTimeout(() => {
      setCartMessage("");
    }, 2500);
  };

  return (
    <>
      <Navbar />

      <main className="gift-hamper-page">

        {/* SUCCESS TOAST NOTIFICATION */}
        {cartMessage && (
          <div className="cart-toast" role="status">
            <span className="cart-toast-icon">✓</span>

            <div className="cart-toast-content">
              <strong>Added to Cart!</strong>
              <span>{cartMessage}</span>
            </div>
          </div>
        )}

        {/* HERO SECTION */}
        <section className="gift-hero">
          <div className="gift-hero-content">
            <span className="gift-eyebrow">
              MAKE EVERY MOMENT SPECIAL
            </span>

            <h1>
              Thoughtful Gifts,
              <br />
              Naturally Beautiful
            </h1>

            <p>
              Share happiness with our carefully curated gift
              hampers, filled with natural and wholesome goodness.
            </p>

            <a
              href="#gift-collection"
              className="gift-hero-btn"
            >
              Explore Gift Hampers
            </a>
          </div>
        </section>

        {/* INTRO SECTION */}
        <section className="gift-intro">
          <span className="gift-eyebrow">
            GIFT WITH LOVE
          </span>

          <h2>Gifting Made More Meaningful</h2>

          <p>
            Celebrate birthdays, festivals and special occasions
            with thoughtfully packed hampers made to bring joy
            to your loved ones.
          </p>
        </section>

        {/* GIFT COLLECTION */}
        <section
          className="gift-collection"
          id="gift-collection"
        >
          <div className="gift-section-heading">
            <span className="gift-eyebrow">
              OUR COLLECTION
            </span>

            <h2>Explore Our Gift Hampers</h2>

            <p>
              Discover something special for every occasion.
            </p>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="gift-message">
              <p>Loading gift hampers...</p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="gift-message gift-error">
              <p>{error}</p>

              <button
                onClick={() => window.location.reload()}
                className="gift-retry-btn"
              >
                Try Again
              </button>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !error && hampers.length === 0 && (
            <div className="gift-message">
              <h3>Coming Soon!</h3>

              <p>
                Our gift hampers are being prepared.
                Please check back soon.
              </p>
            </div>
          )}

          {/* HAMPER PRODUCTS */}
          {!loading && !error && hampers.length > 0 && (
            <div className="gift-grid">
              {hampers.map((hamper) => (
                <article
                  className="gift-card"
                  key={hamper.id}
                >
                  {/* IMAGE - CLICK TO DETAILS */}
                  <div className="gift-card-image">
                    {hamper.discount > 0 && (
                      <span className="gift-discount">
                        {hamper.discount}% OFF
                      </span>
                    )}

                    {hamper.isFeatured && (
                      <span className="gift-featured">
                        Featured
                      </span>
                    )}

                    <Link
                      href={`/gift-hamper/${hamper.slug}`}
                      className="gift-details-link"
                      aria-label={`View ${hamper.name} details`}
                    >
                      {hamper.imageUrl ? (
                        <Image
                          src={hamper.imageUrl}
                          alt={hamper.name}
                          fill
                          sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
                          className="gift-product-image"
                        />
                      ) : (
                        <div className="gift-no-image">
                          Gift Hamper
                        </div>
                      )}
                    </Link>
                  </div>

                  {/* DETAILS */}
                  <div className="gift-card-content">

                    {/* NAME - CLICK TO DETAILS */}
                    <Link
                      href={`/gift-hamper/${hamper.slug}`}
                      className="gift-name-link"
                    >
                      <h3>{hamper.name}</h3>
                    </Link>

                    <p className="gift-description">
                      {hamper.description}
                    </p>

                    {/* PRICE */}
                    <div className="gift-price">
                      <span className="gift-current-price">
                        ₹
                        {hamper.price.toLocaleString("en-IN")}
                      </span>

                      {hamper.compareAtPrice !== null &&
                        hamper.compareAtPrice > hamper.price && (
                          <span className="gift-old-price">
                            ₹
                            {hamper.compareAtPrice.toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        )}
                    </div>

                    {/* STOCK */}
                    <p
                      className={
                        hamper.stock > 0
                          ? "gift-stock"
                          : "gift-out-stock"
                      }
                    >
                      {hamper.stock > 0
                        ? "In Stock"
                        : "Out of Stock"}
                    </p>

                    {/* ADD TO CART */}
                    <button
                      type="button"
                      className="gift-cart-btn"
                      onClick={() => handleAddToCart(hamper)}
                      disabled={hamper.stock <= 0}
                    >
                      Add to Cart
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* BOTTOM BANNER */}
        <section className="gift-bottom-banner">
          <h2>
            A Little Gift, A Lot of Happiness
          </h2>

          <p>
            Make your celebrations more special with AlfaMart.
          </p>

          <Link href="/shop">
            Explore Our Products
          </Link>
        </section>

      </main>

      <Footer />
    </>
  );
}
