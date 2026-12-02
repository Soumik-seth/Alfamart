
"use client";

import { useEffect, useMemo, useState } from "react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import ShopBreadcrumb from "../../shopcomponents/shop/ShopBreadcrumb";
import ShopSidebar from "../../shopcomponents/shop/ShopSidebar";
import ShopToolbar from "../../shopcomponents/shop/ShopToolbar";
import ProductGrid from "../../shopcomponents/shop/ProductGrid";
import ShopPromoBanner from "../../shopcomponents/shop/ShopPromoBanner";

import "../../shopcomponentscss/shop/ShopPage.css";

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  category: string;
  categorySlug: string;
  categoryId: string;
  weight: string;
  price: number;
  originalPrice: number | null;
  discount: number;
  stock: number;
};

export type ShopCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
};

type ShopApiResponse = {
  products: Product[];
  categories: ShopCategory[];
};

const DEFAULT_CATEGORY = "all";

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ShopCategory[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCategory, setSelectedCategory] =
    useState(DEFAULT_CATEGORY);

  const [searchQuery, setSearchQuery] = useState("");
  const [maxPrice, setMaxPrice] = useState(10000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortOption, setSortOption] = useState("default");

  // Fetch products and categories from database
  useEffect(() => {
    const fetchShopData = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/shop", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load shop data.");
        }

        const data: ShopApiResponse = await response.json();

        setProducts(data.products || []);
        setCategories(data.categories || []);

        const highestPrice = Math.max(
          10000,
          ...(data.products || []).map((product) => product.price)
        );

        setMaxPrice(highestPrice);
      } catch (err) {
        console.error("Shop fetch error:", err);
        setError("Unable to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchShopData();
  }, []);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Category filter
    if (selectedCategory !== DEFAULT_CATEGORY) {
      result = result.filter(
        (product) => product.categorySlug === selectedCategory
      );
    }

    // Search filter
    if (searchQuery.trim()) {
      const search = searchQuery.toLowerCase().trim();

      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(search) ||
          product.category.toLowerCase().includes(search) ||
          product.weight.toLowerCase().includes(search) ||
          product.description.toLowerCase().includes(search)
      );
    }

    // Price filter
    result = result.filter(
      (product) => product.price <= maxPrice
    );

    // Stock filter
    if (inStockOnly) {
      result = result.filter(
        (product) => product.stock > 0
      );
    }

    // Sorting
    switch (sortOption) {
      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;

      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;

      case "name-asc":
        result.sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        break;

      case "name-desc":
        result.sort((a, b) =>
          b.name.localeCompare(a.name)
        );
        break;

      case "newest":
        // API returns newest products first.
        break;

      default:
        break;
    }

    return result;
  }, [
    products,
    selectedCategory,
    searchQuery,
    maxPrice,
    inStockOnly,
    sortOption,
  ]);

  // Selected category heading
  const selectedCategoryName =
    selectedCategory === DEFAULT_CATEGORY
      ? "All Products"
      : categories.find(
          (category) => category.slug === selectedCategory
        )?.name || "All Products";

  // Clear all filters
  const resetFilters = () => {
    setSelectedCategory(DEFAULT_CATEGORY);
    setSearchQuery("");
    setInStockOnly(false);
    setSortOption("default");

    const highestPrice = Math.max(
      10000,
      ...products.map((product) => product.price)
    );

    setMaxPrice(highestPrice);
  };

  return (
    <>
      <Navbar />

      <main className="shop-page">

        <ShopBreadcrumb />

        <div className="shop-layout">

          {/* SIDEBAR */}
          <ShopSidebar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            maxPrice={maxPrice}
            onMaxPriceChange={setMaxPrice}
            inStockOnly={inStockOnly}
            onInStockChange={setInStockOnly}
            onClearFilters={resetFilters}
          />

          {/* MAIN SHOP CONTENT */}
          <section className="shop-main">

            <ShopToolbar
              selectedCategory={selectedCategory}
              selectedCategoryName={selectedCategoryName}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              sortOption={sortOption}
              setSortOption={setSortOption}
              productCount={filteredProducts.length}
            />

            {/* LOADING */}
            {loading && (
              <div className="shop-loading">
                <p>Loading products...</p>
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="shop-error">
                <p>{error}</p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Try Again
                </button>
              </div>
            )}

            {/* PRODUCTS */}
            {!loading &&
              !error &&
              filteredProducts.length > 0 && (
                <ProductGrid
                  products={filteredProducts}
                />
              )}

            {/* EMPTY PRODUCTS */}
            {!loading &&
              !error &&
              filteredProducts.length === 0 && (
                <div className="shop-empty">
                  <h3>No products found</h3>

                  <p>
                    No products match your selected filters.
                    Try changing your search or filters.
                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              )}

          </section>
        </div>

        <ShopPromoBanner />

      </main>

      <Footer />
    </>
  );
}
