
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  ShoppingBag,
  IndianRupee,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  Phone,
  CalendarDays,
  Package,
} from "lucide-react";

import styles from "@/admin/styles/Customers.module.css";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  totalOrders: number;
  lastOrder: {
    id: string;
    totalAmount: string | number;
    status: string;
    paymentStatus: string;
    customerPhone: string;
    createdAt: string;
  } | null;
};

type CustomerStats = {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
};

export default function CustomerManager() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<CustomerStats>({
    totalCustomers: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        page: String(page),
      });

      const response = await fetch(
        `/api/admin/customers?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch customers");
      }

      setCustomers(data.customers);
      setStats(data.stats);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchCustomers]);

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>STORE MANAGEMENT</span>
          <h1>Customers</h1>
          <p>Manage your registered customers and their activity.</p>
        </div>

        <div className={styles.customerCount}>
          <Users size={18} />
          {stats.totalCustomers} Customers
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Users size={21} />
          </div>
          <div>
            <span>Total Customers</span>
            <h2>{stats.totalCustomers}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.blueIcon}`}>
            <ShoppingBag size={21} />
          </div>
          <div>
            <span>Total Orders</span>
            <h2>{stats.totalOrders}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Delivered Revenue</span>
            <h2>{formatCurrency(stats.totalRevenue)}</h2>
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h2>All Customers</h2>
            <p>View and manage your customer information.</p>
          </div>

          <div className={styles.searchBox}>
            <Search size={18} />
            <input
              type="search"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.tableWrapper}>
          <table className={styles.customerTable}>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Last Order</th>
                <th>Joined Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className={styles.emptyState}>
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles.emptyState}>
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className={styles.customerInfo}>
                        <div className={styles.avatar}>
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{customer.name}</strong>
                          <span>{customer.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{customer.phone}</td>

                    <td>
                      <span className={styles.orderBadge}>
                        {customer.totalOrders}
                      </span>
                    </td>

                    <td>
                      {customer.lastOrder
                        ? formatCurrency(
                            Number(customer.lastOrder.totalAmount)
                          )
                        : "No orders"}
                    </td>

                    <td>{formatDate(customer.createdAt)}</td>

                    <td>
                      <button
                        className={styles.viewButton}
                        onClick={() => setSelectedCustomer(customer)}
                        aria-label={`View ${customer.name}`}
                      >
                        <Eye size={17} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.pagination}>
          <span>
            Page {page} of {totalPages}
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedCustomer && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2>Customer Details</h2>
                <p>Customer profile information</p>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close details"
              >
                <X size={21} />
              </button>
            </div>

            <div className={styles.profile}>
              <div className={styles.profileAvatar}>
                {selectedCustomer.name.charAt(0).toUpperCase()}
              </div>
              <h3>{selectedCustomer.name}</h3>
              <span>Customer</span>
            </div>

            <div className={styles.detailsGrid}>
              <div className={styles.detailItem}>
                <Mail size={18} />
                <div>
                  <span>Email</span>
                  <strong>{selectedCustomer.email}</strong>
                </div>
              </div>

              <div className={styles.detailItem}>
                <Phone size={18} />
                <div>
                  <span>Phone</span>
                  <strong>{selectedCustomer.phone}</strong>
                </div>
              </div>

              <div className={styles.detailItem}>
                <CalendarDays size={18} />
                <div>
                  <span>Joined</span>
                  <strong>
                    {formatDate(selectedCustomer.createdAt)}
                  </strong>
                </div>
              </div>

              <div className={styles.detailItem}>
                <Package size={18} />
                <div>
                  <span>Total Orders</span>
                  <strong>{selectedCustomer.totalOrders}</strong>
                </div>
              </div>
            </div>

            <div className={styles.lastOrder}>
              <h3>Latest Order</h3>

              {selectedCustomer.lastOrder ? (
                <>
                  <div>
                    <span>Order Amount</span>
                    <strong>
                      {formatCurrency(
                        Number(selectedCustomer.lastOrder.totalAmount)
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Order Status</span>
                    <strong>{selectedCustomer.lastOrder.status}</strong>
                  </div>
                  <div>
                    <span>Payment Status</span>
                    <strong>
                      {selectedCustomer.lastOrder.paymentStatus}
                    </strong>
                  </div>
                  <div>
                    <span>Order Date</span>
                    <strong>
                      {formatDate(selectedCustomer.lastOrder.createdAt)}
                    </strong>
                  </div>
                </>
              ) : (
                <p>This customer has not placed any orders yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
