
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "../styles/Review.module.css";

type Review = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminReply: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  product: {
    id: string;
    name: string;
    images: string[];
  };
};

type Stats = {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
};

export default function ReviewManager() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<Stats>({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });

  const [status, setStatus] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const params = new URLSearchParams({
        page: String(page),
      });

      if (status !== "ALL") params.set("status", status);
      if (search) params.set("search", search);

      const response = await fetch(
        `/api/admin/reviews?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load reviews");
      }

      setReviews(data.reviews || []);
      setStats(data.stats);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const updateReview = async (
    id: string,
    payload: { status?: Review["status"]; adminReply?: string | null }
  ) => {
    setActionId(id);
    setMessage("");

    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update review");
      }

      setMessage("Review updated successfully.");
      await fetchReviews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Update failed"
      );
    } finally {
      setActionId(null);
    }
  };

  const deleteReview = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this review?")) {
      return;
    }

    setActionId(id);
    setMessage("");

    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete review");
      }

      setMessage("Review deleted successfully.");
      await fetchReviews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Delete failed"
      );
    } finally {
      setActionId(null);
    }
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const changeStatus = (nextStatus: string) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const saveReply = (review: Review) => {
    updateReview(review.id, {
      adminReply: replies[review.id] ?? review.adminReply ?? "",
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Review Management</h1>
          <p>Manage customer product reviews and feedback.</p>
        </div>
        <button
          className={styles.refreshButton}
          onClick={fetchReviews}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span>Total Reviews</span>
          <strong>{stats.total}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Pending</span>
          <strong>{stats.pending}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Approved</span>
          <strong>{stats.approved}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Rejected</span>
          <strong>{stats.rejected}</strong>
        </div>
      </div>

      <div className={styles.toolbar}>
        <form onSubmit={submitSearch} className={styles.searchForm}>
          <input
            type="search"
            placeholder="Search customer, product or review..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          aria-label="Filter reviews by status"
        >
          <option value="ALL">All Reviews</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {message && <div className={styles.message}>{message}</div>}

      {loading ? (
        <div className={styles.empty}>Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className={styles.empty}>No reviews found.</div>
      ) : (
        <div className={styles.reviewList}>
          {reviews.map((review) => (
            <article className={styles.reviewCard} key={review.id}>
              <div className={styles.reviewTop}>
                <div>
                  <h3>{review.product.name}</h3>
                  <p>
                    By {review.user.name || "Customer"} · {review.user.email}
                  </p>
                </div>

                <span
                  className={`${styles.status} ${styles[review.status.toLowerCase()]}`}
                >
                  {review.status}
                </span>
              </div>

              <div className={styles.rating}>
                {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                {"☆".repeat(5 - Math.max(0, Math.min(5, review.rating)))}
                <span>{review.rating}/5</span>
              </div>

              {review.title && <h4>{review.title}</h4>}
              <p className={styles.comment}>{review.comment}</p>

              <small className={styles.date}>
                {new Date(review.createdAt).toLocaleString()}
              </small>

              <div className={styles.replySection}>
                <label htmlFor={`reply-${review.id}`}>Admin Reply</label>
                <textarea
                  id={`reply-${review.id}`}
                  rows={3}
                  placeholder="Write a reply to this customer..."
                  value={replies[review.id] ?? review.adminReply ?? ""}
                  onChange={(event) =>
                    setReplies((previous) => ({
                      ...previous,
                      [review.id]: event.target.value,
                    }))
                  }
                />
                <button
                  className={styles.replyButton}
                  onClick={() => saveReply(review)}
                  disabled={actionId === review.id}
                >
                  Save Reply
                </button>
              </div>

              <div className={styles.actions}>
                {review.status !== "APPROVED" && (
                  <button
                    className={styles.approveButton}
                    onClick={() =>
                      updateReview(review.id, { status: "APPROVED" })
                    }
                    disabled={actionId === review.id}
                  >
                    Approve
                  </button>
                )}

                {review.status !== "REJECTED" && (
                  <button
                    className={styles.rejectButton}
                    onClick={() =>
                      updateReview(review.id, { status: "REJECTED" })
                    }
                    disabled={actionId === review.id}
                  >
                    Reject
                  </button>
                )}

                <button
                  className={styles.deleteButton}
                  onClick={() => deleteReview(review.id)}
                  disabled={actionId === review.id}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className={styles.pagination}>
          <button
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
          >
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
