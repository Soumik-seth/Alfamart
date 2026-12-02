
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/admin/styles/Shipping.module.css";

type Settings = {
  standardShippingCharge: number;
  freeShippingMinAmount: number;
  isShippingEnabled: boolean;
  estimatedMinDays: number;
  estimatedMaxDays: number;
};

type Pincode = {
  id: string;
  pincode: string;
  city: string | null;
  state: string | null;
  isActive: boolean;
};

const defaultSettings: Settings = {
  standardShippingCharge: 50,
  freeShippingMinAmount: 999,
  isShippingEnabled: true,
  estimatedMinDays: 3,
  estimatedMaxDays: 7,
};

export default function ShippingManager() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [pincodes, setPincodes] = useState<Pincode[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [adding, setAdding] = useState(false);

  const [message, setMessage] = useState("");

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/shipping/settings");
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load settings");
      }

      setSettings({
        standardShippingCharge: Number(data.settings.standardShippingCharge),
        freeShippingMinAmount: Number(data.settings.freeShippingMinAmount),
        isShippingEnabled: data.settings.isShippingEnabled,
        estimatedMinDays: data.settings.estimatedMinDays,
        estimatedMaxDays: data.settings.estimatedMaxDays,
      });
    } catch (error) {
      console.error(error);
      setMessage("Failed to load shipping settings");
    }
  }, []);

  const fetchPincodes = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search,
        page: String(page),
        limit: "10",
      });

      const res = await fetch(
        `/api/admin/shipping/pincodes?${params.toString()}`
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load pincodes");
      }

      setPincodes(data.pincodes);
      setStats(data.stats);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (error) {
      console.error(error);
      setMessage("Failed to load pincodes");
    }
  }, [search, page]);

  const loadData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchSettings(), fetchPincodes()]);
    setLoading(false);
  }, [fetchSettings, fetchPincodes]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateSettings = async () => {
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch("/api/admin/shipping/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }

      setMessage("Shipping settings saved successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  const addPincode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(pincode)) {
      setMessage("Enter a valid 6-digit pincode");
      return;
    }

    setAdding(true);
    setMessage("");

    try {
      const res = await fetch("/api/admin/shipping/pincodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode, city, state }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to add pincode");
      }

      setPincode("");
      setCity("");
      setState("");
      setPage(1);
      setMessage("Pincode added successfully!");

      await fetchPincodes();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setAdding(false);
    }
  };

  const togglePincode = async (item: Pincode) => {
    try {
      const res = await fetch(`/api/admin/shipping/pincodes/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }

      setMessage("Pincode status updated");
      await fetchPincodes();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Update failed"
      );
    }
  };

  const deletePincode = async (item: Pincode) => {
    const confirmed = window.confirm(
      `Delete pincode ${item.pincode}?`
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/shipping/pincodes/${item.id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Delete failed");
      }

      setMessage("Pincode deleted successfully");
      await fetchPincodes();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Delete failed"
      );
    }
  };

  const updateField = <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return <div className={styles.loading}>Loading shipping management...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Shipping Management</h1>
          <p>Manage delivery charges and serviceable locations.</p>
        </div>
      </div>

      {message && (
        <div className={styles.message} role="status">
          {message}
          <button type="button" onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <span>Total Pincodes</span>
          <strong>{stats.total}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Active Pincodes</span>
          <strong>{stats.active}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Inactive Pincodes</span>
          <strong>{stats.inactive}</strong>
        </div>
      </div>

      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Shipping Settings</h2>
            <p>Configure your standard delivery charges.</p>
          </div>
        </div>

        <div className={styles.formGrid}>
          <label>
            Standard Shipping Charge (₹)
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.standardShippingCharge}
              onChange={(e) =>
                updateField("standardShippingCharge", Number(e.target.value))
              }
            />
          </label>

          <label>
            Free Shipping Above (₹)
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.freeShippingMinAmount}
              onChange={(e) =>
                updateField("freeShippingMinAmount", Number(e.target.value))
              }
            />
          </label>

          <label>
            Minimum Delivery Days
            <input
              type="number"
              min="1"
              max="60"
              value={settings.estimatedMinDays}
              onChange={(e) =>
                updateField("estimatedMinDays", Number(e.target.value))
              }
            />
          </label>

          <label>
            Maximum Delivery Days
            <input
              type="number"
              min="1"
              max="60"
              value={settings.estimatedMaxDays}
              onChange={(e) =>
                updateField("estimatedMaxDays", Number(e.target.value))
              }
            />
          </label>
        </div>

        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={settings.isShippingEnabled}
            onChange={(e) =>
              updateField("isShippingEnabled", e.target.checked)
            }
          />
          <span>Enable Shipping</span>
        </label>

        <button
          className={styles.primaryButton}
          type="button"
          disabled={saving}
          onClick={updateSettings}
        >
          {saving ? "Saving..." : "Save Shipping Settings"}
        </button>
      </section>

      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Serviceable Pincodes</h2>
            <p>Add locations where AlfaMart provides delivery.</p>
          </div>
        </div>

        <form className={styles.pincodeForm} onSubmit={addPincode}>
          <input
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit Pincode"
            maxLength={6}
            required
          />

          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
          />

          <input
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="State"
          />

          <button className={styles.primaryButton} disabled={adding}>
            {adding ? "Adding..." : "Add Pincode"}
          </button>
        </form>

        <div className={styles.searchBox}>
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by pincode, city or state..."
          />
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Pincode</th>
                <th>City</th>
                <th>State</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pincodes.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    No pincodes found.
                  </td>
                </tr>
              ) : (
                pincodes.map((item) => (
                  <tr key={item.id}>
                    <td>{item.pincode}</td>
                    <td>{item.city || "—"}</td>
                    <td>{item.state || "—"}</td>
                    <td>
                      <span
                        className={
                          item.isActive ? styles.active : styles.inactive
                        }
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          onClick={() => togglePincode(item)}
                        >
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => deletePincode(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.pagination}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((prev) => prev - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => prev + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
