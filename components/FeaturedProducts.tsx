
"use client";

import "../componentscss/FeaturedProducts.css";

import Link from "next/link";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Product = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  weight: string;
  price: number;
  originalPrice: number | null;
  discount: number;
  category: {
    name: string;
    slug: string;
  };
  stock: number;
};

type CartItem = Product & {
  quantity: number;
};

const CART_KEY = "alfamart-cart";

function waitForImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new window.Image();

    image.onload = () => resolve();
    image.onerror = () => resolve();

    image.src = url;

    if (image.complete) {
      resolve();
    }
  });
}

export default function FeaturedProducts() {
  const sliderRef = useRef<HTMLDivElement>(null);

  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeIndex, setActiveIndex] = useState(0);
  const [lastAddedId, setLastAddedId] = useState<string | null>(
    null
  );

  const COUNT = products.length;

  // Fetch products and preload initially visible images
  const fetchProducts = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "/api/homepage/featured-products",
        {
          method: "GET",
          cache: "no-store",
          signal,
          headers: {
            Accept: "application/json",
          },
        }
      );

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        const responseText = await response.text();

        console.error(
          "Featured Products API returned non-JSON:",
          {
            status: response.status,
            response: responseText.slice(0, 500),
          }
        );

        throw new Error(
          `API returned HTML instead of JSON. Status: ${response.status}. Check app/api/homepage/featured-products/route.ts`
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load featured products."
        );
      }

      if (!Array.isArray(data.products)) {
        throw new Error("Invalid products response from API.");
      }

      const fetchedProducts: Product[] = data.products;

      // Wait for first 4 desktop images or first 2 mobile images
      const visibleCount = window.matchMedia(
        "(max-width: 600px)"
      ).matches
        ? 2
        : 4;

      const visibleProducts = fetchedProducts
        .slice(0, visibleCount)
        .filter((product) => product.image);

      await Promise.all(
        visibleProducts.map((product) =>
          waitForImage(product.image!)
        )
      );

      if (signal?.aborted) return;

      setProducts(fetchedProducts);
      setActiveIndex(0);
    } catch (err) {
      if (
        err instanceof DOMException &&
        err.name === "AbortError"
      ) {
        return;
      }

      console.error("Featured products error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading featured products."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);

        window.dispatchEvent(
          new CustomEvent("homepage-section-ready", {
            detail: "products",
          })
        );
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchProducts(controller.signal);

    return () => controller.abort();
  }, [fetchProducts]);

  // Clear added button timer
  useEffect(() => {
    return () => {
      if (addedTimer.current) {
        clearTimeout(addedTimer.current);
      }
    };
  }, []);

  // Add product to cart
  const handleAddToCart = (product: Product) => {
    if (product.stock <= 0) return;

    let currentCart: CartItem[] = [];

    try {
      const saved = localStorage.getItem(CART_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          currentCart = parsed;
        }
      }
    } catch (err) {
      console.error("Unable to read cart:", err);
    }

    const existingItem = currentCart.find(
      (item) => item.id === product.id
    );

    const updatedCart: CartItem[] = existingItem
      ? currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      : [...currentCart, { ...product, quantity: 1 }];

    try {
      localStorage.setItem(
        CART_KEY,
        JSON.stringify(updatedCart)
      );

      window.dispatchEvent(new Event("cartUpdated"));
    } catch (err) {
      console.error("Unable to save cart:", err);
    }

    setLastAddedId(product.id);

    if (addedTimer.current) {
      clearTimeout(addedTimer.current);
    }

    addedTimer.current = setTimeout(() => {
      setLastAddedId((current) =>
        current === product.id ? null : current
      );
    }, 1500);
  };

  // Three copies for mobile infinite slider
  const loopProducts = useMemo(() => {
    return [0, 1, 2].flatMap((setIndex) =>
      products.map((product) => ({
        product,
        setIndex,
        isClone: setIndex !== 1,
      }))
    );
  }, [products]);

  // Slider helpers
  const getCards = () => {
    const slider = sliderRef.current;

    if (!slider) return [] as HTMLElement[];

    return Array.from(
      slider.querySelectorAll<HTMLElement>(".featured-card")
    );
  };

  const scrollByCard = (direction: 1 | -1) => {
    const slider = sliderRef.current;
    const cards = getCards();

    if (!slider || cards.length < 2) return;

    const step = cards[1].offsetLeft - cards[0].offsetLeft;

    slider.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  };

  const handleNext = () => scrollByCard(1);
  const handlePrev = () => scrollByCard(-1);

  // Dot navigation
  const scrollToProduct = (index: number) => {
    const slider = sliderRef.current;
    const cards = getCards();

    if (!slider || cards.length < COUNT * 3) return;

    const base = cards[0].offsetLeft;

    let target = 0;
    let bestDistance = Infinity;

    for (let set = 0; set < 3; set++) {
      const left =
        cards[set * COUNT + index].offsetLeft - base;

      const distance = Math.abs(left - slider.scrollLeft);

      if (distance < bestDistance) {
        bestDistance = distance;
        target = left;
      }
    }

    slider.scrollTo({
      left: target,
      behavior: "smooth",
    });
  };

  // Infinite loop and active dot tracking
  useEffect(() => {
    const slider = sliderRef.current;

    if (!slider || COUNT === 0 || loading) return;

    const mq = window.matchMedia("(max-width: 600px)");

    let endTimer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;

    const cardsList = () =>
      Array.from(
        slider.querySelectorAll<HTMLElement>(".featured-card")
      );

    const getSetWidth = () => {
      const cards = cardsList();

      if (cards.length < COUNT * 2) return 0;

      return cards[COUNT].offsetLeft - cards[0].offsetLeft;
    };

    const jumpTo = (left: number) => {
      slider.style.scrollBehavior = "auto";
      slider.scrollLeft = left;
      slider.style.scrollBehavior = "";
    };

    const jumpBySet = (
      direction: 1 | -1,
      setWidth: number
    ) => {
      const cards = cardsList();
      const total = cards.length;

      if (total === 0) return;

      const oldState = cards.map((card) =>
        card.classList.contains("is-visible")
      );

      slider.classList.add("is-jumping");

      jumpTo(slider.scrollLeft + direction * setWidth);

      const shift = direction * COUNT;

      cards.forEach((card, j) => {
        const was =
          oldState[
            (((j - shift) % total) + total) % total
          ];

        card.classList.toggle("is-visible", was);
      });

      void slider.offsetWidth;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          slider.classList.remove("is-jumping");
        });
      });
    };

    const normalize = () => {
      if (!mq.matches) return;

      const setWidth = getSetWidth();

      if (setWidth <= 0) return;

      const left = slider.scrollLeft;

      if (left < setWidth - 2) {
        jumpBySet(1, setWidth);
      } else if (left >= setWidth * 2 + 2) {
        jumpBySet(-1, setWidth);
      }
    };

    const updateActive = () => {
      if (!mq.matches) return;

      const cards = cardsList();

      if (!cards.length) return;

      const sliderLeft = slider.getBoundingClientRect().left;

      let closestIndex = 0;
      let closestDistance = Infinity;

      cards.forEach((card, index) => {
        const distance = Math.abs(
          card.getBoundingClientRect().left - sliderLeft
        );

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      setActiveIndex(closestIndex % COUNT);
    };

    const onScroll = () => {
      if (!mq.matches) return;

      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(updateActive);

      clearTimeout(endTimer);

      endTimer = setTimeout(() => {
        normalize();
        updateActive();
      }, 140);
    };

    const setup = () => {
      if (mq.matches) {
        const setWidth = getSetWidth();

        if (setWidth > 0 && slider.scrollLeft < setWidth - 2) {
          jumpTo(slider.scrollLeft + setWidth);
        } else {
          normalize();
        }

        updateActive();
      } else {
        jumpTo(0);
        setActiveIndex(0);
      }
    };

    setup();

    slider.addEventListener("scroll", onScroll, {
      passive: true,
    });

    window.addEventListener("resize", setup);
    mq.addEventListener("change", setup);

    return () => {
      clearTimeout(endTimer);
      cancelAnimationFrame(frame);

      slider.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", setup);
      mq.removeEventListener("change", setup);
    };
  }, [COUNT, loading]);

  // Card animation
  useEffect(() => {
    const slider = sliderRef.current;

    if (!slider || COUNT === 0 || loading) return;

    const allCards =
      slider.querySelectorAll<HTMLElement>(".featured-card");

    if (typeof IntersectionObserver === "undefined") {
      allCards.forEach((card) =>
        card.classList.add("is-visible")
      );

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const card = entry.target as HTMLElement;

          if (entry.intersectionRatio >= 0.35) {
            card.classList.add("is-visible");
          } else if (entry.intersectionRatio <= 0.05) {
            card.classList.remove("is-visible");
          }
        });
      },
      {
        threshold: [0, 0.05, 0.35],
      }
    );

    allCards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [COUNT, loading]);

  // Safety net for card animations
  useEffect(() => {
    if (loading || COUNT === 0) return;

    const timer = setTimeout(() => {
      const slider = sliderRef.current;

      if (!slider) return;

      const sliderRect = slider.getBoundingClientRect();

      slider
        .querySelectorAll<HTMLElement>(".featured-card")
        .forEach((card) => {
          const rect = card.getBoundingClientRect();

          if (
            rect.width > 0 &&
            rect.right > sliderRect.left &&
            rect.left < sliderRect.right
          ) {
            card.classList.add("is-visible");
          }
        });
    }, 300);

    return () => clearTimeout(timer);
  }, [loading, COUNT]);

  return (
    <section className="featured-section">
      <div className="featured-container">
        <div className="featured-heading">
          <span className="featured-subtitle">
            OUR COLLECTION
          </span>

          <h2>
            Featured <span>Products</span>
          </h2>

          <p>
            Discover our handpicked collection of natural and
            authentic products.
          </p>
        </div>

        {loading ? (
          <div className="featured-loading">
            Loading featured products...
          </div>
        ) : error ? (
          <div className="featured-empty">
            {error}
          </div>
        ) : products.length === 0 ? (
          <div className="featured-empty">
            No featured products available right now.
          </div>
        ) : (
          <>
            <div className="featured-grid" ref={sliderRef}>
              {loopProducts.map(
                ({ product, setIndex, isClone }) => (
                  <div
                    className={
                      isClone
                        ? "featured-card featured-clone"
                        : "featured-card"
                    }
                    data-product={product.id}
                    key={`${product.id}-${setIndex}`}
                  >
                    <div className="featured-image">
                      {product.discount > 0 && (
                        <span className="discount-badge">
                          {product.discount}% OFF
                        </span>
                      )}

                      {product.image ? (
                        <Image
                          className="featured-img"
                          src={product.image}
                          alt={product.name}
                          width={300}
                          height={300}
                          sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw"
                          unoptimized
                        />
                      ) : (
                        <div className="featured-no-image">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="featured-details">
                      <h3>{product.name}</h3>

                      <span className="product-weight">
                        {product.weight}
                      </span>

                      <div className="product-price">
                        <span className="current-price">
                          ₹{product.price}
                        </span>

                        {product.originalPrice !== null &&
                          product.originalPrice > product.price && (
                            <span className="original-price">
                              ₹{product.originalPrice}
                            </span>
                          )}
                      </div>

                      <div className="product-buttons">
                        <Link
                          href={`/shop?category=${encodeURIComponent(
                            product.category.slug
                          )}`}
                          className="buy-now-btn"
                        >
                          Buy Now
                        </Link>

                        <button
                          type="button"
                          className="add-to-cart-btn"
                          onClick={() => handleAddToCart(product)}
                          disabled={product.stock <= 0}
                        >
                          {product.stock <= 0
                            ? "Out of Stock"
                            : lastAddedId === product.id
                              ? "Added ✓"
                              : "Add to Cart"}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Mobile arrows and dots */}
            {COUNT > 1 && (
              <div className="featured-slider-controls">
                <button
                  type="button"
                  className="slider-arrow"
                  onClick={handlePrev}
                  aria-label="Previous products"
                >
                  <ChevronLeft />
                </button>

                <div className="slider-dots">
                  {products.map((product, index) => (
                    <button
                      type="button"
                      key={product.id}
                      className={
                        activeIndex === index
                          ? "slider-dot active"
                          : "slider-dot"
                      }
                      onClick={() => scrollToProduct(index)}
                      aria-label={`Go to product ${index + 1}`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  className="slider-arrow"
                  onClick={handleNext}
                  aria-label="Next products"
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </>
        )}

        <div className="featured-footer">
          <Link href="/shop" className="view-all-btn">
            View All Products
          </Link>
        </div>
      </div>
    </section>
  );
}
