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
  const gridRef = useRef<HTMLDivElement>(null);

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
  }, [categories]);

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

        <div className="categories-grid" ref={gridRef}>
          {categories.map((category) => (
            <Link
              href={`/shop?category=${encodeURIComponent(category.slug)}`}
              key={category.id}
              className="category-card"
            >
              <div className="category-image">
                {category.imageUrl ? (
                  <Image
                    src={category.imageUrl}
                    alt={category.name}
                    fill
                    sizes="(max-width: 600px) 45vw, (max-width: 900px) 30vw, 22vw"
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
          ))}
        </div>
      </div>
    </section>
  );
}