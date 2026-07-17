/** Account-based comparison page for up to three vehicles. */

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash } from "@fortawesome/free-solid-svg-icons";

import { SafeImage } from "@/components/SafeImage";
import { ApiError } from "@/lib/api";
import { getCustomerProfile } from "@/lib/auth";
import {
  AccountComparison,
  addAccountComparison,
  getAccountComparisons,
  removeAccountComparison,
} from "@/lib/compare";
import type { Vehicle } from "@/lib/types";

function money(value: number | string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export default function ComparePage() {
  const router = useRouter();

  const [items, setItems] = useState<AccountComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadComparisons = useCallback(async () => {
    setLoading(true);
    setError("");

    const requestedId = new URLSearchParams(window.location.search).get("add");
    const vehicleId = requestedId ? Number(requestedId) : null;

    try {
      await getCustomerProfile();

      let response = await getAccountComparisons();

      if (
        vehicleId &&
        Number.isInteger(vehicleId) &&
        vehicleId > 0 &&
        !response.results.some((item) => item.vehicle.id === vehicleId)
      ) {
        if (response.results.length >= 3) {
          setError(
            "You already have three vehicles selected. Remove one before adding another.",
          );
        } else {
          await addAccountComparison(vehicleId);
          response = await getAccountComparisons();
        }
      }

      setItems(response.results);

      if (requestedId) {
        router.replace("/compare");
      }
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const nextPath = requestedId
          ? `/compare?add=${encodeURIComponent(requestedId)}`
          : "/compare";

        router.replace(
          `/account?mode=login&next=${encodeURIComponent(nextPath)}`,
        );

        return;
      }

      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load your comparison.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadComparisons();

    window.addEventListener("daou-comparisons-changed", loadComparisons);

    return () => {
      window.removeEventListener("daou-comparisons-changed", loadComparisons);
    };
  }, [loadComparisons]);

  async function removeComparison(comparisonId: number) {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await removeAccountComparison(comparisonId);

      setItems((currentItems) =>
        currentItems.filter((item) => item.id !== comparisonId),
      );

      window.dispatchEvent(new Event("daou-comparisons-changed"));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to remove the vehicle.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function clearComparison() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await Promise.all(items.map((item) => removeAccountComparison(item.id)));

      setItems([]);
      window.dispatchEvent(new Event("daou-comparisons-changed"));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to clear the comparison.",
      );
    } finally {
      setBusy(false);
    }
  }

  const rows: [string, (vehicle: Vehicle) => string | number | undefined][] = [
    ["Price", (vehicle) => money(vehicle.price)],
    ["Condition", (vehicle) => vehicle.condition],
    ["Body style", (vehicle) => vehicle.body_style],
    ["Fuel", (vehicle) => vehicle.fuel_type],
    [
      "Power",
      (vehicle) => (vehicle.horsepower ? `${vehicle.horsepower} hp` : "—"),
    ],
    [
      "0–100 km/h",
      (vehicle) =>
        vehicle.acceleration_0_100 ? `${vehicle.acceleration_0_100}s` : "—",
    ],
    ["Drivetrain", (vehicle) => vehicle.drivetrain],
    ["Transmission", (vehicle) => vehicle.transmission],
    ["Mileage", (vehicle) => `${vehicle.mileage.toLocaleString()} mi`],
    [
      "Rental",
      (vehicle) =>
        vehicle.daily_rental_price
          ? `${money(vehicle.daily_rental_price)}/day`
          : "Not offered",
    ],
  ];

  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">Your account</span>
          <h1>Compare with clarity.</h1>
          <p>
            Save up to three vehicles to your account and compare them whenever
            you sign in.
          </p>
        </div>
      </section>

      <section className="section shell">
        {error && (
          <p role="alert" className="form-message form-message--error">
            {error}
          </p>
        )}

        {loading ? (
          <div className="loading-grid">Loading comparison…</div>
        ) : items.length ? (
          <>
            <div className="compare-toolbar">
              <span>{items.length} of 3 vehicles selected</span>

              <button
                type="button"
                className="text-link"
                onClick={() => void clearComparison()}
                disabled={busy}
              >
                <FontAwesomeIcon icon={faTrash} />
                Clear comparison
              </button>
            </div>

            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Specification</th>

                    {items.map((item) => (
                      <th key={item.id}>
                        <SafeImage
                          src={
                            item.vehicle.primary_image ||
                            item.vehicle.hero_image_url
                          }
                          alt={item.vehicle.display_name}
                        />

                        <span>{item.vehicle.badge}</span>
                        <strong>{item.vehicle.display_name}</strong>

                        <Link href={`/inventory/${item.vehicle.slug}`}>
                          View vehicle
                        </Link>

                        <button
                          type="button"
                          className="text-link"
                          disabled={busy}
                          onClick={() => void removeComparison(item.id)}
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {rows.map(([label, getValue]) => (
                    <tr key={label}>
                      <th>{label}</th>

                      {items.map((item) => (
                        <td key={item.id}>{getValue(item.vehicle) || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h2>Your comparison is empty.</h2>
            <p>
              Press the scale icon on a vehicle to save it to your account
              comparison.
            </p>

            <Link href="/inventory" className="button button--dark">
              Choose vehicles
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
