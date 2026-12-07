
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "../styles/Policy.module.css";

type Policy = {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  updatedAt: string;
};

export default function PolicyManager() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [selected, setSelected] = useState<Policy | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fetchPolicies = useCallback(async () => {
    try {
      setLoading(true);
      setMessage("");

      const res = await fetch("/api/admin/policies", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Failed to load policies."
        );
      }

      const list: Policy[] = Array.isArray(data.policies)
        ? data.policies
        : [];

      setPolicies(list);

      setSelected((previous) => {
        if (previous) {
          const updated = list.find(
            (policy) => policy.id === previous.id
          );

          if (updated) return updated;
        }

        return list.length > 0 ? list[0] : null;
      });
    } catch (error) {
      console.error("Fetch policies error:", error);

      setPolicies([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  async function savePolicy(
    status?: "DRAFT" | "PUBLISHED"
  ) {
    if (!selected) return;

    try {
      setSaving(true);
      setMessage("");

      const res = await fetch(
        `/api/admin/policies/${selected.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: selected.title,
            slug: selected.slug,
            content: selected.content,
            status: status || selected.status,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Failed to save policy."
        );
      }

      const updatedPolicy: Policy = data.policy || data;

      setSelected(updatedPolicy);

      setMessage(
        status === "PUBLISHED"
          ? "Policy published successfully!"
          : status === "DRAFT"
          ? "Policy saved as draft successfully!"
          : "Policy saved successfully!"
      );

      await fetchPolicies();
    } catch (error) {
      console.error("Save policy error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className={styles.loading}>
        Loading policies...
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Policy Management</h1>
          <p>
            Manage your store policies and publish updates.
          </p>
        </div>
      </div>

      {message && (
        <div className={styles.message}>
          {message}
        </div>
      )}

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <h3>All Policies</h3>

          {policies.length === 0 ? (
            <p>No policies found.</p>
          ) : (
            policies.map((policy) => (
              <button
                key={policy.id}
                type="button"
                className={`${styles.policyItem} ${
                  selected?.id === policy.id
                    ? styles.active
                    : ""
                }`}
                onClick={() => {
                  setSelected(policy);
                  setMessage("");
                }}
              >
                <span>{policy.title}</span>

                <small
                  className={
                    policy.status === "PUBLISHED"
                      ? styles.published
                      : styles.draft
                  }
                >
                  {policy.status}
                </small>
              </button>
            ))
          )}
        </aside>

        <section className={styles.editor}>
          {!selected ? (
            <div className={styles.empty}>
              Select a policy to start editing.
            </div>
          ) : (
            <>
              <div className={styles.editorHeader}>
                <h2>Edit Policy</h2>

                <span
                  className={
                    selected.status === "PUBLISHED"
                      ? styles.published
                      : styles.draft
                  }
                >
                  {selected.status}
                </span>
              </div>

              <label>Policy Title</label>

              <input
                type="text"
                value={selected.title}
                onChange={(e) =>
                  setSelected({
                    ...selected,
                    title: e.target.value,
                  })
                }
                placeholder="Enter policy title"
              />

              <label>URL Slug</label>

              <input
                type="text"
                value={selected.slug}
                onChange={(e) =>
                  setSelected({
                    ...selected,
                    slug: e.target.value,
                  })
                }
                placeholder="privacy-policy"
              />

              <label>Policy Content</label>

              <textarea
                value={selected.content}
                onChange={(e) =>
                  setSelected({
                    ...selected,
                    content: e.target.value,
                  })
                }
                placeholder="Write your policy here..."
                rows={18}
              />

              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => savePolicy("DRAFT")}
                  disabled={saving}
                  className={styles.secondaryButton}
                >
                  {saving ? "Saving..." : "Save as Draft"}
                </button>

                <button
                  type="button"
                  onClick={() => savePolicy("PUBLISHED")}
                  disabled={saving}
                  className={styles.primaryButton}
                >
                  {saving ? "Saving..." : "Publish Policy"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
