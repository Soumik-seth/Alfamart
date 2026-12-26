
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

export default function Hero() {
  const [slides, setSlides] = useState<HeroSlide[]>([
    FALLBACK_SLIDE,
  ]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchSlides() {
      let finalSlides = [FALLBACK_SLIDE];

      try {
        const response = await fetch("/api/hero-slides");

        if (!response.ok) {
          throw new Error("Failed to fetch hero slides");
        }

        const data = await response.json();

        if (
          data.success &&
          Array.isArray(data.slides) &&
          data.slides.length > 0
        ) {
          finalSlides = data.slides;
        }
      } catch (error) {
        console.error("Hero slider error:", error);
      }

      // Wait for the first banner image to load.
      await waitForImage(finalSlides[0].imageUrl);

      if (!isMounted) return;

      setSlides(finalSlides);

      // Notify homepage preloader that Hero is ready.
      window.dispatchEvent(
        new CustomEvent("homepage-section-ready", {
          detail: "hero",
        })
      );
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
              aria-current={
                index === activeIndex ? "true" : undefined
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
