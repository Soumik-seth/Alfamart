
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import "../componentscss/Categories.css";

type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
};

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

export default function ProductCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const gridRef = useRef<HTMLDivElement>(null);

  // Detect mobile screen
  useEffect(() => {
    const media = window.matchMedia("(max-width: 600px)");

    const update = () => setIsMobile(media.matches);

    update();

    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);

  // Fetch categories and preload initially visible images
  useEffect(() => {
    let isMounted = true;

    async function fetchCategories() {
      try {
        const response = await fetch("/api/homepage/categories");

        if (!response.ok) {
          throw new Error("Failed to fetch categories");
        }

        const data = await response.json();

        const fetchedCategories: Category[] =
          data.categories || [];

        const visibleCount = window.matchMedia(
          "(max-width: 600px)"
        ).matches
          ? 2
          : 4;

        const visibleCategories = fetchedCategories
          .slice(0, visibleCount)
          .filter((category) => category.imageUrl);

        await Promise.all(
          visibleCategories.map((category) =>
            waitForImage(category.imageUrl!)
          )
        );

        if (!isMounted) return;

        setCategories(fetchedCategories);
      } catch (error) {
        console.error("Categories fetch error:", error);
      } finally {
        if (isMounted) {
          setLoading(false);

          window.dispatchEvent(
            new CustomEvent("homepage-section-ready", {
              detail: "categories",
            })
          );
        }
      }
    }

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Mobile infinite slider
  const loop = isMobile && categories.length > 2;

  const copies = loop ? [0, 1, 2] : [1];

  // Card animation
  useEffect(() => {
    const container = gridRef.current;

    if (!container || loading) return;

    const cards = container.querySelectorAll<HTMLElement>(
      ".category-card"
    );

    if (typeof IntersectionObserver === "undefined") {
      cards.forEach((card) =>
        card.classList.add("is-visible")
      );

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      {
        threshold: 0.15,
      }
    );

    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [categories, loading, isMobile]);

  // Mobile infinite scroll positioning
  useEffect(() => {
    const container = gridRef.current;

    if (!container || !loop || loading) return;

    let scrollTimer: ReturnType<typeof setTimeout>;

    const getSetWidth = () => {
      const cards = Array.from(
        container.querySelectorAll<HTMLElement>(
          ".category-card"
        )
      );

      if (cards.length < categories.length * 2) return 0;

      return (
        cards[categories.length].offsetLeft -
        cards[0].offsetLeft
      );
    };

    const normalizeScroll = () => {
      const setWidth = getSetWidth();

      if (setWidth <= 0) return;

      if (container.scrollLeft < setWidth - 2) {
        container.scrollLeft += setWidth;
      } else if (
        container.scrollLeft >= setWidth * 2 - 2
      ) {
        container.scrollLeft -= setWidth;
      }
    };

    const initialize = () => {
      const setWidth = getSetWidth();

      if (setWidth > 0) {
        container.scrollLeft = setWidth;
      }
    };

    const handleScroll = () => {
      clearTimeout(scrollTimer);

      scrollTimer = setTimeout(normalizeScroll, 120);
    };

    initialize();

    container.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    window.addEventListener("resize", initialize);

    return () => {
      clearTimeout(scrollTimer);

      container.removeEventListener(
        "scroll",
        handleScroll
      );

      window.removeEventListener("resize", initialize);
    };
  }, [categories, loop, loading]);

  if (loading) {
    return (
      <section className="categories-section">
        <div className="categories-container">
          <div className="categories-heading">
            <span className="categories-subtitle">
              EXPLORE OUR COLLECTION
            </span>

            <h2>
              Shop By <span>Category</span>
            </h2>
          </div>

          <div className="categories-loading">
            Loading categories...
          </div>
        </div>
      </section>
    );
  }

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="categories-section">
      <div className="categories-container">
        <div className="categories-heading">
          <span className="categories-subtitle">
            EXPLORE OUR COLLECTION
          </span>

          <h2>
            Shop By <span>Category</span>
          </h2>

          <p>
            Discover our collection of natural, authentic
            and carefully selected products.
          </p>
        </div>

        <div
          className={`categories-grid ${
            loop ? "categories-mobile-loop" : ""
          }`}
          ref={gridRef}
        >
          {copies.map((copy) =>
            categories.map((category) => (
              <Link
                href={`/shop?category=${encodeURIComponent(
                  category.slug
                )}`}
                className="category-card"
                key={`${category.id}-${copy}`}
              >
                <div className="category-image">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt={category.name}
                      fill
                      sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw"
                      className="category-img"
                      loading={
                        copy === 1 || !loop
                          ? "eager"
                          : "lazy"
                      }
                    />
                  ) : (
                    <div className="category-placeholder">
                      🌿
                    </div>
                  )}
                </div>

                <h3>{category.name}</h3>

                <span className="category-arrow">
                  <ArrowRight size={16} />
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
