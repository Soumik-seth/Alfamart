
"use client";

import { useEffect, useState } from "react";
import "../componentscss/HomepagePreloader.css";

const REQUIRED_SECTIONS = ["hero", "categories", "products"];

export default function HomepagePreloader() {
  const [readySections, setReadySections] = useState<string[]>([]);
  const [visible, setVisible] = useState(true);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
  let fallbackTimer: ReturnType<typeof setTimeout>;

  const handleSectionReady = (event: Event) => {
    const customEvent = event as CustomEvent<string>;
    const section = customEvent.detail;

    setReadySections((previous) =>
      previous.includes(section) ? previous : [...previous, section]
    );
  };

  window.addEventListener("homepage-section-ready", handleSectionReady);

  fallbackTimer = setTimeout(() => {
    setRemoving(true);
  }, 12000);

  return () => {
    window.removeEventListener("homepage-section-ready", handleSectionReady);
    clearTimeout(fallbackTimer);
  };
}, []);

  useEffect(() => {
    const allReady = REQUIRED_SECTIONS.every((section) =>
      readySections.includes(section)
    );

    if (!allReady) return;

    const hideTimer = setTimeout(() => {
      setRemoving(true);
    }, 400);

    return () => clearTimeout(hideTimer);
  }, [readySections]);

  useEffect(() => {
    if (!removing) return;

    const timer = setTimeout(() => {
      setVisible(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [removing]);

  if (!visible) return null;

  return (
    <div
      className={`homepage-preloader ${
        removing ? "preloader-hide" : ""
      }`}
      aria-label="Loading AlfaMart"
      role="status"
    >
      <div className="preloader-content">
        <div className="preloader-logo">AlfaMart</div>

        <div className="preloader-leaf">✦</div>

        <h2>Natural • Pure • Traditional</h2>

        <div className="preloader-spinner">
          <span />
          <span />
          <span />
        </div>

        <p>Preparing your experience...</p>
      </div>
    </div>
  );
}
