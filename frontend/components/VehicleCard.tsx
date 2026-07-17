/** Premium inventory card with account favorites and comparison interactions. */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faHeart,
  faScaleBalanced,
} from "@fortawesome/free-solid-svg-icons";

import { ApiError } from "@/lib/api";
import {
  addAccountComparison,
  getAccountComparisons,
  removeAccountComparison,
} from "@/lib/compare";
import {
  addAccountFavorite,
  getAccountFavorites,
  removeAccountFavorite,
} from "@/lib/favorites";
import type { Vehicle } from "@/lib/types";

import { SafeImage } from "./SafeImage";

function money(value: number | string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();

  const [favoriteId, setFavoriteId] = useState<number | null>(null);
  const [favoriteBusy, setFavoriteBusy] = useState(false);

  const [comparisonId, setComparisonId] = useState<number | null>(null);
  const [comparisonBusy, setComparisonBusy] = useState(false);

  const favorite = favoriteId !== null;
  const compared = comparisonId !== null;

  useEffect(() => {
    let active = true;

    getAccountFavorites()
      .then((response) => {
        if (!active) return;

        const existingFavorite = response.results.find(
          (item) => item.vehicle.id === vehicle.id,
        );

        setFavoriteId(existingFavorite?.id ?? null);
      })
      .catch((reason: unknown) => {
        // A 401 means the visitor has not signed in yet.
        if (!(reason instanceof ApiError && reason.status === 401)) {
          console.error("Unable to check favorites.", reason);
        }
      });

    return () => {
      active = false;
    };
  }, [vehicle.id]);

  useEffect(() => {
    let active = true;

    getAccountComparisons()
      .then((response) => {
        if (!active) return;

        const existingComparison = response.results.find(
          (item) => item.vehicle.id === vehicle.id,
        );

        setComparisonId(existingComparison?.id ?? null);
      })
      .catch((reason: unknown) => {
        // A 401 means the visitor has not signed in yet.
        if (!(reason instanceof ApiError && reason.status === 401)) {
          console.error("Unable to check comparison.", reason);
        }
      });

    return () => {
      active = false;
    };
  }, [vehicle.id]);

  async function handleFavorite() {
    if (favoriteBusy) return;

    setFavoriteBusy(true);

    try {
      const response = await getAccountFavorites();

      const existingFavorite = response.results.find(
        (item) => item.vehicle.id === vehicle.id,
      );

      if (existingFavorite) {
        await removeAccountFavorite(existingFavorite.id);
        setFavoriteId(null);
      } else {
        const createdFavorite = await addAccountFavorite(vehicle.id);
        setFavoriteId(createdFavorite.id);
      }

      window.dispatchEvent(new Event("daou-favorites-changed"));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const nextPage = `/favorites?add=${vehicle.id}`;

        router.push(`/account?mode=login&next=${encodeURIComponent(nextPage)}`);

        return;
      }

      console.error("Unable to update favorite.", reason);
    } finally {
      setFavoriteBusy(false);
    }
  }

  async function handleCompare() {
    if (comparisonBusy) return;

    setComparisonBusy(true);

    try {
      const response = await getAccountComparisons();

      const existingComparison = response.results.find(
        (item) => item.vehicle.id === vehicle.id,
      );

      if (existingComparison) {
        await removeAccountComparison(existingComparison.id);
        setComparisonId(null);
      } else {
        const createdComparison = await addAccountComparison(vehicle.id);
        setComparisonId(createdComparison.id);
      }

      window.dispatchEvent(new Event("daou-comparisons-changed"));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const nextPage = `/compare?add=${vehicle.id}`;

        router.push(`/account?mode=login&next=${encodeURIComponent(nextPage)}`);

        return;
      }

      window.alert(
        reason instanceof Error
          ? reason.message
          : "Unable to update comparison.",
      );
    } finally {
      setComparisonBusy(false);
    }
  }

  return (
    <article className="vehicle-card">
      <div className="vehicle-card__media">
        <SafeImage
          src={vehicle.primary_image || vehicle.hero_image_url}
          alt={vehicle.display_name}
          loading="lazy"
        />

        <span className="vehicle-card__badge">
          {vehicle.badge || vehicle.condition}
        </span>

        <div className="vehicle-card__actions">
          <button
            type="button"
            className={`floating-action ${favorite ? "is-active" : ""}`}
            onClick={handleFavorite}
            disabled={favoriteBusy}
            aria-pressed={favorite}
            aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
          >
            <FontAwesomeIcon icon={faHeart} />
          </button>

          <button
            type="button"
            className={`floating-action ${compared ? "is-active" : ""}`}
            onClick={handleCompare}
            disabled={comparisonBusy}
            aria-pressed={compared}
            aria-label={
              compared ? "Remove from comparison" : "Add to comparison"
            }
          >
            <FontAwesomeIcon icon={faScaleBalanced} />
          </button>
        </div>
      </div>

      <div className="vehicle-card__body">
        <div className="vehicle-card__eyebrow">
          {vehicle.condition.replaceAll("_", " ")} · {vehicle.stock_number}
        </div>

        <h3>{vehicle.display_name}</h3>

        <div className="vehicle-card__specs">
          <span>{vehicle.mileage.toLocaleString()} mi</span>
          <span>{vehicle.fuel_type}</span>
          <span>{vehicle.transmission.split(" ").slice(-1)[0]}</span>
        </div>

        <div className="vehicle-card__footer">
          <div>
            <strong>{money(vehicle.price)}</strong>

            {vehicle.daily_rental_price && (
              <small>Rent from {money(vehicle.daily_rental_price)}/day</small>
            )}
          </div>

          <Link
            href={`/inventory/${vehicle.slug}`}
            aria-label={`View ${vehicle.display_name}`}
          >
            <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        </div>
      </div>
    </article>
  );
}
