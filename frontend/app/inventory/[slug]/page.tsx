/** Public vehicle details with an authenticated, car-specific action panel. */

"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faBolt,
  faCarSide,
  faCheck,
  faGaugeHigh,
  faHeart,
  faRoad,
  faScaleBalanced,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";

import { Vehicle } from "@/lib/types";
import { useParams, useRouter } from "next/navigation";
import { ApiError, getVehicle } from "@/lib/api";
import {
  addAccountFavorite,
  getAccountFavorites,
  removeAccountFavorite,
} from "@/lib/favorites";
import { toggleCompare, useCompare } from "@/lib/storage";
import { InteractiveShowcase } from "@/components/InteractiveShowcase";
import { FinanceCalculator } from "@/components/FinanceCalculator";
import { VehicleActionPanel } from "@/components/VehicleActionPanel";
import { SafeImage } from "@/components/SafeImage";

function money(value: number | string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export default function VehicleDetailPage() {
  const params = useParams<{ slug: string }>();
  return <VehicleDetail key={params.slug} slug={params.slug} />;
}

function VehicleDetail({ slug }: { slug: string }) {
  const router = useRouter();

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [favoriteId, setFavoriteId] = useState<number | null>(null);
  const [favoriteBusy, setFavoriteBusy] = useState(false);

  const comparedVehicles = useCompare();
  const favorite = favoriteId !== null;
  const compared = comparedVehicles.includes(slug);

  useEffect(() => {
    let active = true;

    getAccountFavorites()
      .then((response) => {
        if (!active) return;

        const existingFavorite = response.results.find(
          (item) => item.vehicle.id === vehicle?.id,
        );

        setFavoriteId(existingFavorite?.id ?? null);
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof ApiError && reason.status === 401)) {
          console.error("Unable to check favorites.", reason);
        }
      });

    return () => {
      active = false;
    };
  }, [vehicle?.id]);

  useEffect(() => {
    let active = true;
    getVehicle(slug)
      .then((result) => {
        if (active) setVehicle(result);
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Vehicle details are unavailable.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function handleFavorite() {
    if (!vehicle || favoriteBusy) return;

    setFavoriteBusy(true);

    try {
      if (favoriteId !== null) {
        await removeAccountFavorite(favoriteId);
        setFavoriteId(null);
      } else {
        const createdFavorite = await addAccountFavorite(vehicle.id);
        setFavoriteId(createdFavorite.id);
      }

      window.dispatchEvent(new Event("daou-favorites-changed"));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const nextPath = `/favorites?add=${vehicle.id}`;

        router.push(`/account?mode=login&next=${encodeURIComponent(nextPath)}`);

        return;
      }

      console.error("Unable to update favorite.", reason);
    } finally {
      setFavoriteBusy(false);
    }
  }

  const featureGroups = useMemo(() => {
    if (!vehicle?.features) return {};
    return vehicle.features.reduce<Record<string, typeof vehicle.features>>(
      (groups, feature) => {
        (groups[feature.category] ||= []).push(feature);
        return groups;
      },
      {},
    );
  }, [vehicle]);

  if (loading)
    return <div className="page-loading">Preparing vehicle details…</div>;
  if (error)
    return (
      <section className="section shell">
        <div className="empty-state" role="alert">
          <h1>Vehicle details are unavailable.</h1>
          <p>{error}</p>
          <Link href="/inventory" className="button button--dark">
            Back to inventory
          </Link>
        </div>
      </section>
    );
  if (!vehicle)
    return (
      <section className="section shell">
        <div className="empty-state">
          <h1>Vehicle not found.</h1>
          <p>This listing may have been removed or sold.</p>
          <Link href="/inventory" className="button button--dark">
            Browse inventory
          </Link>
        </div>
      </section>
    );
  const images = vehicle.images?.length
    ? vehicle.images
    : [
        {
          url: vehicle.hero_image_url,
          alt_text: vehicle.display_name,
          sort_order: 0,
        },
      ];

  return (
    <>
      <section className="vehicle-detail-hero">
        <div className="vehicle-detail-hero__image">
          <SafeImage
            src={images[activeImage]?.url}
            alt={images[activeImage]?.alt_text || vehicle.display_name}
          />
        </div>
        <div className="vehicle-detail-hero__overlay" />
        <div className="shell vehicle-detail-hero__top">
          <Link href="/inventory">
            <FontAwesomeIcon icon={faArrowLeft} /> Back to inventory
          </Link>
          <div>
            <button
              aria-label="Share vehicle"
              onClick={() =>
                navigator.share
                  ? navigator.share({
                      title: vehicle.display_name,
                      url: window.location.href,
                    })
                  : navigator.clipboard.writeText(window.location.href)
              }
            >
              <FontAwesomeIcon icon={faShareNodes} />
            </button>
            <button
              type="button"
              aria-label={
                favorite ? "Remove from favorites" : "Add to favorites"
              }
              className={favorite ? "is-active" : ""}
              onClick={handleFavorite}
              disabled={favoriteBusy}
            >
              <FontAwesomeIcon icon={faHeart} />
            </button>
            <button
              aria-label="Toggle comparison"
              className={compared ? "is-active" : ""}
              onClick={() => toggleCompare(vehicle.slug)}
            >
              <FontAwesomeIcon icon={faScaleBalanced} />
            </button>
          </div>
        </div>
        <div className="shell vehicle-detail-hero__content">
          <span>
            {vehicle.badge} · {vehicle.stock_number}
          </span>
          <h1>{vehicle.display_name}</h1>
          <div>
            <strong>{money(vehicle.price)}</strong>
            {vehicle.daily_rental_price && (
              <small>Rental from {money(vehicle.daily_rental_price)}/day</small>
            )}
          </div>
        </div>
        <div className="shell detail-thumbnails">
          {images.map((image, index) => (
            <button
              key={image.url}
              className={index === activeImage ? "is-active" : ""}
              onClick={() => setActiveImage(index)}
            >
              <SafeImage src={image.url} alt={image.alt_text} />
            </button>
          ))}
        </div>
      </section>

      <section className="detail-summary shell">
        <div>
          <FontAwesomeIcon icon={faGaugeHigh} />
          <strong>{vehicle.horsepower || "—"}</strong>
          <span>Horsepower</span>
        </div>
        <div>
          <FontAwesomeIcon icon={faBolt} />
          <strong>
            {vehicle.acceleration_0_100
              ? `${vehicle.acceleration_0_100}s`
              : "—"}
          </strong>
          <span>0–100 km/h</span>
        </div>
        <div>
          <FontAwesomeIcon icon={faRoad} />
          <strong>{vehicle.mileage.toLocaleString()}</strong>
          <span>Miles</span>
        </div>
        <div>
          <FontAwesomeIcon icon={faCarSide} />
          <strong>{vehicle.drivetrain || "—"}</strong>
          <span>Drivetrain</span>
        </div>
      </section>

      <section className="section shell detail-intro">
        <div>
          <span className="kicker">The vehicle</span>
          <h2>Designed to make every journey feel deliberate.</h2>
          <p>{vehicle.description}</p>
          <div className="availability">
            <span />
            <strong>{vehicle.status.replaceAll("_", " ")}</strong> · Global
            inquiry available
          </div>
        </div>
        <aside className="purchase-card">
          <span>Purchase price</span>
          <strong>{money(vehicle.price)}</strong>
          <small>
            USD · Taxes, shipping, and registration vary by destination.
          </small>
          <Link href="#actions" className="button button--accent">
            Choose a vehicle action
          </Link>
          <Link href="/services" className="button button--outline">
            View all four options
          </Link>
        </aside>
      </section>

      <section className="section section--dark">
        <div className="shell">
          <InteractiveShowcase vehicle={vehicle} />
        </div>
      </section>

      <section className="section shell specs-section">
        <div className="section-heading">
          <span className="kicker">Technical specification</span>
          <h2>Everything important, clearly presented.</h2>
        </div>
        <div className="specs-grid">
          {[
            ["Engine", vehicle.engine],
            ["Power", vehicle.horsepower ? `${vehicle.horsepower} hp` : "—"],
            ["Torque", vehicle.torque_nm ? `${vehicle.torque_nm} Nm` : "—"],
            ["Transmission", vehicle.transmission],
            ["Drivetrain", vehicle.drivetrain],
            [
              "Top speed",
              vehicle.top_speed_kmh ? `${vehicle.top_speed_kmh} km/h` : "—",
            ],
            ["Exterior", vehicle.exterior_color],
            ["Interior", vehicle.interior_color],
            ["Body style", vehicle.body_style],
            ["Fuel type", vehicle.fuel_type],
            ["Seats", vehicle.seats],
            ["Doors", vehicle.doors],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <span>{label}</span>
              <strong>{value || "—"}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="section section--soft">
        <div className="shell">
          <div className="section-heading">
            <span className="kicker">Equipment</span>
            <h2>A specification chosen with purpose.</h2>
          </div>
          <div className="feature-groups">
            {Object.entries(featureGroups).map(([category, features]) => (
              <div key={category}>
                <h3>{category}</h3>
                {features?.map((feature) => (
                  <div className="feature-row" key={feature.name}>
                    <FontAwesomeIcon icon={faCheck} />
                    <div>
                      <strong>{feature.name}</strong>
                      <p>{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section shell" id="buy-planning">
        <div className="split-section">
          <div>
            <span className="kicker">Buy planning</span>
            <h2>Estimate a payment structure that fits your plan.</h2>
            <p>
              Use this optional estimate before opening the Buy action. Final
              terms are confirmed separately and are not created by the
              calculator.
            </p>
          </div>
          <FinanceCalculator initialPrice={Number(vehicle.price)} />
        </div>
      </section>

      <VehicleActionPanel vehicle={vehicle} />
    </>
  );
}
