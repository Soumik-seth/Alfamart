
import Link from "next/link";
import { Mail, Leaf } from "lucide-react";
import CopyrightYear from "./CopyrightYear";
import styles from "../componentscss/Footer.module.css";

const policies = [
  { name: "Privacy Policy", slug: "privacy-policy" },
  { name: "Refund & Return Policy", slug: "refund-policy" },
  { name: "Shipping Policy", slug: "shipping-policy" },
  { name: "Terms & Conditions", slug: "terms-conditions" },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.topSection}>

          {/* Brand Section */}
          <div className={styles.brandSection}>
            <Link href="/" className={styles.brand}>
              <Leaf size={30} />
              <span>ALFA MART</span>
            </Link>

            <p className={styles.description}>
              Organic & More. Bringing nature's goodness to your
              home with authentic, natural and quality products.
            </p>

            {/* Social Media */}
            <div className={styles.socialLinks}>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                </svg>
              </a>

              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4z" />
                </svg>
              </a>

              <a
                href="mailto:info@alfamart.com"
                aria-label="Email"
              >
                <Mail size={21} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className={styles.column}>
            <h3>Quick Links</h3>
            <ul>
              <li><Link href="/">Home</Link></li>
              <li><Link href="/shop">Shop</Link></li>
              <li><Link href="/gift-hamper">Gift Hamper</Link></li>
            </ul>
          </div>

          {/* Policy Links */}
          <div className={styles.column}>
            <h3>Policies</h3>
            <ul>
              {policies.map((policy) => (
                <li key={policy.slug}>
                  <Link href={`/policies/${policy.slug}`}>
                    {policy.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom Footer */}
        <div className={styles.bottomSection}>
          <p>
            © <CopyrightYear /> ALFA MART. All rights reserved.
          </p>
          <p>Organic & More...</p>
        </div>

      </div>
    </footer>
  );
}
