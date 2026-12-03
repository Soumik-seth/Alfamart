"use client";

import "../componentscss/Navbar.css";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  Search,
  UserRound,
  ShoppingBag,
  Menu,
  X,
  Package,
  MapPin,
  LogOut,
  ChevronDown,
} from "lucide-react";

import { useCart } from "@/context/CartContext";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const { cartCount } = useCart();

  const pathname = usePathname();
  const router = useRouter();

  const accountRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => setMenuOpen(false);

  // Check logged-in user
  useEffect(() => {
    let active = true;

    const checkUser = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (active) {
          setUser(data.success && data.user ? data.user : null);
        }
      } catch (error) {
        console.error("User session check failed:", error);

        if (active) {
          setUser(null);
        }
      }
    };

    checkUser();

    return () => {
      active = false;
    };
  }, [pathname]);

  // Close account dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Logout
  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Logout failed");
      }

      setUser(null);
      setAccountOpen(false);
      closeMenu();

      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <header className="site-header">
        <nav className="navbar">

          {/* BRAND */}
          <Link href="/" className="brand">
            <Image
              src="/images/alfamartlogo.jpeg"
              alt="Alfa Mart Logo"
              width={60}
              height={60}
            />

            <div className="brand-text">
              <h2>ALFA MART</h2>
              <span>ORGANIC & MORE...</span>
            </div>
          </Link>

          {/* DESKTOP LINKS */}
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/gift-hamper">Gift Hamper</Link>
          </div>

          {/* RIGHT SIDE */}
          <div className="nav-right">
            <div className="nav-actions">

              <Link href="/shop" aria-label="Search">
                <Search />
              </Link>

              {/* ACCOUNT */}
              {user ? (
                <div className="nav-account" ref={accountRef}>
                  <button
                    type="button"
                    className="nav-account-btn"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    aria-label="My account"
                    aria-expanded={accountOpen}
                  >
                    <UserRound />
                    <ChevronDown
                      size={15}
                      className={accountOpen ? "account-chevron active" : "account-chevron"}
                    />
                  </button>

                  {accountOpen && (
                    <div className="account-dropdown">
                      <div className="account-user-info">
                        <div className="account-avatar">
                          <UserRound size={22} />
                        </div>

                        <div className="account-user-details">
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>

                      <div className="account-dropdown-divider" />

                      <Link
                        href="/my-orders"
                        onClick={() => setAccountOpen(false)}
                      >
                        <Package size={18} />
                        <span>My Orders</span>
                      </Link>

                      <Link
                        href="/my-account"
                        onClick={() => setAccountOpen(false)}
                      >
                        <UserRound size={18} />
                        <span>My Account</span>
                      </Link>

                      <Link
                        href="/my-addresses"
                        onClick={() => setAccountOpen(false)}
                      >
                        <MapPin size={18} />
                        <span>My Addresses</span>
                      </Link>

                      <div className="account-dropdown-divider" />

                      <button
                        type="button"
                        className="account-logout-btn"
                        onClick={handleLogout}
                        disabled={loggingOut}
                      >
                        <LogOut size={18} />
                        <span>
                          {loggingOut ? "Logging out..." : "Logout"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link href="/login" aria-label="Login">
                  <UserRound />
                </Link>
              )}

              {/* CART ICON */}
              <Link
                href="/cart"
                className="nav-cart-link"
                aria-label={`Cart, ${cartCount} items`}
              >
                <ShoppingBag />

                {cartCount > 0 && (
                  <span className="nav-cart-count">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </div>

            <button
              className="mobile-menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu />
            </button>
          </div>
        </nav>
      </header>

      {/* MOBILE DRAWER */}
      {menuOpen && (
        <div
          className="drawer-overlay"
          onClick={closeMenu}
        >
          <div
            className="mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <h3>Menu</h3>

              <button
                className="drawer-close"
                onClick={closeMenu}
                aria-label="Close menu"
              >
                <X />
              </button>
            </div>

            <div className="drawer-links">
              <Link href="/" onClick={closeMenu}>
                Home
              </Link>

              <Link href="/shop" onClick={closeMenu}>
                Shop
              </Link>

              <Link href="/gift-hamper" onClick={closeMenu}>
                Gift Hamper
              </Link>
            </div>

            <div className="drawer-actions">
              <Link href="/shop" onClick={closeMenu}>
                <Search />
                <span>Search</span>
              </Link>

              {user ? (
                <div className="drawer-account">
                  <div className="drawer-account-info">
                    <div className="account-avatar">
                      <UserRound size={22} />
                    </div>

                    <div className="account-user-details">
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                    </div>
                  </div>

                  <Link href="/my-orders" onClick={closeMenu}>
                    <Package />
                    <span>My Orders</span>
                  </Link>

                  <Link href="/my-account" onClick={closeMenu}>
                    <UserRound />
                    <span>My Account</span>
                  </Link>

                  <Link href="/my-addresses" onClick={closeMenu}>
                    <MapPin />
                    <span>My Addresses</span>
                  </Link>

                  <button
                    type="button"
                    className="drawer-logout-btn"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    <LogOut />
                    <span>
                      {loggingOut ? "Logging out..." : "Logout"}
                    </span>
                  </button>
                </div>
              ) : (
                <Link href="/login" onClick={closeMenu}>
                  <UserRound />
                  <span>Login</span>
                </Link>
              )}

              <Link href="/cart" onClick={closeMenu}>
                <ShoppingBag />
                <span>Cart ({cartCount})</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}