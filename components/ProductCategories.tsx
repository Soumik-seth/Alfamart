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

export default function ProductCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  // mobile naki seta check
  useEffect(() => {
    const media = window.matchMedia("(max-width: 600px)");
    const update = () => setIsMobile(media.matches);

    update();
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);

  // loop er jonno mobile e list ta 3 bar render hobe
  const loop = isMobile && categories.length > 2;
  const copies = loop ? [0, 1, 2] : [1];

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch("/api/homepage/categories");

        if (!response.ok) {
          throw new Error("Failed to fetch categories");
        }

        const data = await response.json();
        setCategories(data.categories || []);
      } catch (error) {
        console.error("Categories fetch error:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  useEffect(() => {
    const cards =
      gridRef.current?.querySelectorAll<HTMLElement>(".category-card");

    if (!cards?.length) return;

    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [categories, loop]);

  // infinite loop: user sob somoy majher copy te thakbe
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !loop) return;

    let timer: number | undefined;
    let touching = false;
    let width = grid.clientWidth;

    // ek ta puro set er width
    const getSetWidth = () => {
      const cards = grid.querySelectorAll<HTMLElement>(".category-card");
      return (
        cards[categories.length].getBoundingClientRect().left -
        cards[0].getBoundingClientRect().left
      );
    };

    // prothom ba sesh copy te gele chupchap majher copy te niye asa
    const recenter = () => {
      if (touching) return;

      const setWidth = getSetWidth();

      if (grid.scrollLeft < setWidth - 2) {
        grid.scrollLeft += setWidth;
      } else if (grid.scrollLeft >= setWidth * 2 - 2) {
        grid.scrollLeft -= setWidth;
      }
    };

    // scroll thamle tarpor recenter
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(recenter, 100);
    };

    const onTouchStart = () => {
      touching = true;
    };

    const onTouchEnd = () => {
      touching = false;
      schedule();
    };

    // screen rotate korle abar majhkhane set
    const onResize = () => {
      if (grid.clientWidth === width) return;
      width = grid.clientWidth;
      grid.scrollLeft = getSetWidth();
    };

    grid.scrollLeft = getSetWidth();

    grid.addEventListener("scroll", schedule, { passive: true });
    grid.addEventListener("touchstart", onTouchStart, { passive: true });
    grid.addEventListener("touchend", onTouchEnd);
    grid.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("resize", onResize);

    return () => {
      window.clearTimeout(timer);
      grid.removeEventListener("scroll", schedule);
      grid.removeEventListener("touchstart", onTouchStart);
      grid.removeEventListener("touchend", onTouchEnd);
      grid.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", onResize);
    };
  }, [categories, loop]);

  if (loading) {
    return (
      <section className="categories-section">
        <div className="categories-container">
          <div className="categories-heading">
            <span className="categories-subtitle">
              EXPLORE OUR COLLECTION
            </span>
            <h2>
              Shop By <span>Categories</span>
            </h2>
          </div>
          <p style={{ textAlign: "center" }}>
            Loading categories...
          </p>
        </div>
      </section>
    );
  }

  if (categories.length === 0) return null;

  return (
    <section className="categories-section">
      <div className="categories-container">
        <div className="categories-heading">
          <span className="categories-subtitle">
            EXPLORE OUR COLLECTION
          </span>

          <h2>
            Shop By <span>Categories</span>
          </h2>

          <p>
            Discover nature’s goodness through our carefully
            selected collection of authentic products.
          </p>
        </div>

        <div
          className={`categories-grid${loop ? " is-loop" : ""}`}
          ref={gridRef}
        >
          {copies.map((copy) =>
            categories.map((category) => (
              <Link
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                key={`${copy}-${category.id}`}
                aria-hidden={copy !== 1 || undefined}
                tabIndex={copy !== 1 ? -1 : undefined}
                className="category-card"
                // mobile e hold korle browser menu jeno na ase
                onContextMenu={
                  isMobile ? (e) => e.preventDefault() : undefined
                }
              >
                <div className="category-image">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt={category.name}
                      fill
                      loading={loop ? "eager" : "lazy"}
                      sizes="(max-width: 600px) 60vw, (max-width: 900px) 30vw, 22vw"
                      className="category-img"
                    />
                  ) : (
                    <div className="category-no-image">
                      No Image
                    </div>
                  )}
                </div>

                <h3>{category.name}</h3>

                {/* Animated arrow (left to right) */}
                <span className="category-arrow" aria-hidden="true">
                  <ArrowRight className="category-arrow-icon" />
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}