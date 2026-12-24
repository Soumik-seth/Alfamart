
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "../componentscss/Hero.css";

type HeroSlide = {
  id: string;
  title: string | null;
  subtitle: string | null;
  imageUrl: string;
  buttonText: string | null;
  buttonLink: string | null;
  sortOrder: number;
};

const FALLBACK_SLIDE: HeroSlide = {
  id: "default-hero",
  title: null,
  subtitle: null,
  imageUrl: "/images/hero.png",
  buttonText: "Shop Now",
  buttonLink: "/shop",
  sortOrder: 0,
};

export default function Hero() {
  const [slides, setSlides] = useState<HeroSlide[]>([FALLBACK_SLIDE]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchSlides() {
      try {
        const response = await fetch("/api/hero-slides");
        if (!response.ok) throw new Error("Failed to fetch hero slides");

        const data = await response.json();

        if (isMounted && data.success && Array.isArray(data.slides)) {
          if (data.slides.length > 0) {
            setSlides(data.slides);
          } else {
            setSlides([FALLBACK_SLIDE]);
          }
        }
      } catch (error) {
        console.error("Hero slider error:", error);
      }
    }

    fetchSlides();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [slides.length]);

  const activeSlide = slides[activeIndex] ?? FALLBACK_SLIDE;

  return (
    <section className="hero-section">
      <div className="hero-slider">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`hero-slide ${
              index === activeIndex ? "active" : ""
            }`}
            aria-hidden={index !== activeIndex}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.imageUrl}
              alt={slide.title || "AlfaMart homepage banner"}
              className="hero-image"
            />
          </div>
        ))}
      </div>

      <div className="hero-content" key={activeSlide.id}>
        {activeSlide.title && (
          <h1 className="hero-title">{activeSlide.title}</h1>
        )}

        {activeSlide.subtitle && (
          <p className="hero-subtitle">{activeSlide.subtitle}</p>
        )}

        {activeSlide.buttonText && (
          <Link
            href={activeSlide.buttonLink || "/shop"}
            className="hero-button"
          >
            {activeSlide.buttonText}
          </Link>
        )}
      </div>

      {slides.length > 1 && (
        <div className="hero-dots">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className={`hero-dot ${
                index === activeIndex ? "active" : ""
              }`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
