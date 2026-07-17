/** Account-only favorites page. */

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { VehicleCard } from "@/components/VehicleCard";
import { ApiError } from "@/lib/api";
import { getCustomerProfile } from "@/lib/auth";
import { addAccountFavorite, getAccountFavorites } from "@/lib/favorites";
import type { Vehicle } from "@/lib/types";

export default function FavoritesPage() {
  const router = useRouter();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError("");

    const requestedId = new URLSearchParams(window.location.search).get("add");
    const vehicleId = requestedId ? Number(requestedId) : null;

    try {
      // Confirms the customer is signed in and refreshes the session if needed.
      await getCustomerProfile();

      let response = await getAccountFavorites();

      if (
        vehicleId &&
        Number.isInteger(vehicleId) &&
        vehicleId > 0 &&
        !response.results.some((item) => item.vehicle.id === vehicleId)
      ) {
        await addAccountFavorite(vehicleId);
        response = await getAccountFavorites();
      }

      setVehicles(response.results.map((item) => item.vehicle));

      if (requestedId) {
        router.replace("/favorites");
      }
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const nextPath = requestedId
          ? `/favorites?add=${encodeURIComponent(requestedId)}`
          : "/favorites";

        router.replace(
          `/account?mode=login&next=${encodeURIComponent(nextPath)}`,
        );
        return;
      }

      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load your favorites.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadFavorites();

    window.addEventListener("daou-favorites-changed", loadFavorites);

    return () => {
      window.removeEventListener("daou-favorites-changed", loadFavorites);
    };
  }, [loadFavorites]);

  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">Your account</span>
          <h1>Your favorites.</h1>
          <p>
            Save vehicles to your account and access them whenever you sign in.
          </p>
        </div>
      </section>

      <section className="section shell">
        {loading ? (
          <div className="loading-grid">Loading your favorites…</div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <h2>Favorites are unavailable.</h2>
            <p>{error}</p>

            <button
              type="button"
              className="button button--dark"
              onClick={() => void loadFavorites()}
            >
              Try again
            </button>
          </div>
        ) : vehicles.length ? (
          <div className="vehicle-grid">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.slug} vehicle={vehicle} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No favorites yet.</h2>
            <p>Press the heart icon on a vehicle to save it to your account.</p>

            <Link href="/inventory" className="button button--dark">
              Browse inventory
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
