/** Auth-gated, mutually exclusive actions for one selected vehicle. */

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCarSide, faKey, faRotate, faRoad } from "@fortawesome/free-solid-svg-icons";
import { ApiError } from "@/lib/api";
import { CustomerProfile, getCustomerProfile } from "@/lib/auth";
import { Vehicle } from "@/lib/types";
import { LeadField, LeadForm } from "./LeadForm";

type VehicleAction = "test-drive" | "rental" | "buy" | "trade-in";

const actionDefinitions = [
  { key: "test-drive" as const, label: "Test Drive", icon: faRoad },
  { key: "rental" as const, label: "Rental", icon: faKey },
  { key: "buy" as const, label: "Buy", icon: faCarSide },
  { key: "trade-in" as const, label: "Trade-In", icon: faRotate },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function actionAvailable(action: VehicleAction, vehicle: Vehicle) {
  if (vehicle.status !== "available") return false;
  if (action === "rental") return vehicle.is_rentable;
  if (action === "buy" || action === "trade-in") return vehicle.is_for_sale;
  return true;
}

function fieldsFor(action: VehicleAction): LeadField[] {
  if (action === "test-drive") {
    return [
      { name: "preferred_date", label: "Preferred date", type: "date", required: true, min: today() },
      { name: "preferred_time", label: "Preferred time", type: "time", required: true },
      { name: "location", label: "Location", defaultValue: "Daou Motors showroom", required: true },
      { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
      { name: "country", label: "Country", autoComplete: "country-name" },
      { name: "notes", label: "Anything we should prepare?", type: "textarea" },
    ];
  }
  if (action === "rental") {
    return [
      { name: "pickup_date", label: "Pickup date", type: "date", required: true, min: today() },
      { name: "return_date", label: "Return date", type: "date", required: true, min: today() },
      { name: "pickup_location", label: "Pickup location", required: true },
      { name: "dropoff_location", label: "Drop-off location", required: true },
      { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
      { name: "country", label: "Country", autoComplete: "country-name" },
    ];
  }
  if (action === "buy") {
    return [
      {
        name: "payment_method",
        label: "Payment method",
        type: "select",
        required: true,
        defaultValue: "cash",
        options: [
          { value: "cash", label: "Cash / bank transfer" },
          { value: "finance", label: "Monthly payment plan" },
        ],
      },
      { name: "down_payment", label: "Down payment (USD)", type: "number", required: true, min: 0, step: 100, showWhen: { field: "payment_method", equals: "finance" } },
      { name: "term_months", label: "Term (months)", type: "number", required: true, min: 12, max: 96, step: 1, defaultValue: 60, showWhen: { field: "payment_method", equals: "finance" } },
      { name: "annual_interest_rate", label: "Expected APR (%)", type: "number", min: 0, max: 100, step: 0.1, defaultValue: 6.5, showWhen: { field: "payment_method", equals: "finance" } },
      { name: "employment_status", label: "Employment status", required: true, showWhen: { field: "payment_method", equals: "finance" } },
      { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
      { name: "country", label: "Country", autoComplete: "country-name" },
      { name: "notes", label: "Purchase details or questions", type: "textarea" },
    ];
  }
  return [
    { name: "make", label: "Your car make", required: true },
    { name: "model", label: "Your car model", required: true },
    { name: "year", label: "Year", type: "number", required: true, min: 1886, max: new Date().getFullYear() + 1 },
    { name: "mileage", label: "Mileage", type: "number", required: true, min: 0 },
    { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
    { name: "country", label: "Country", autoComplete: "country-name" },
    { name: "condition_notes", label: "Condition, history, and options", type: "textarea" },
  ];
}

export function VehicleActionPanel({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [activeAction, setActiveAction] = useState<VehicleAction | null>(null);
  const [checking, setChecking] = useState<VehicleAction | null>(null);
  const [error, setError] = useState("");
  const basePath = `/inventory/${vehicle.slug}`;

  async function chooseAction(action: VehicleAction) {
    if (!actionAvailable(action, vehicle)) return;
    setChecking(action);
    setError("");
    try {
      const currentProfile = profile || await getCustomerProfile();
      setProfile(currentProfile);
      setActiveAction(action);
      window.history.replaceState(null, "", `${basePath}?action=${action}#actions`);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        const next = `${basePath}?action=${action}#actions`;
        router.push(`/account?mode=login&next=${encodeURIComponent(next)}`);
        return;
      }
      setError(reason instanceof Error ? reason.message : "Unable to open this action.");
    } finally {
      setChecking(null);
    }
  }

  useEffect(() => {
    const requestedAction = new URLSearchParams(window.location.search).get("action") as VehicleAction | null;
    const frame = requestedAction && actionDefinitions.some((item) => item.key === requestedAction)
      ? window.requestAnimationFrame(() => void chooseAction(requestedAction))
      : 0;
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
    // The selected vehicle is stable for this mounted panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const endpoint = activeAction === "test-drive" ? "test-drives" : activeAction === "rental" ? "rentals" : activeAction === "buy" ? "buy" : "trade-ins";
  const hiddenValues = activeAction === "trade-in" ? { desired_vehicle: vehicle.id } : { vehicle: vehicle.id };
  const selectedLabel = actionDefinitions.find((item) => item.key === activeAction)?.label;
  const profileName = profile ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || profile.username : "";

  return (
    <section className="section section--dark vehicle-actions" id="actions">
      <div className="shell">
        <div className="section-heading">
          <span className="kicker">Selected vehicle</span>
          <h2>What would you like to do with {vehicle.display_name}?</h2>
          <p>Choose one action. You will be asked to sign in only when opening an action form.</p>
        </div>

        <div className="vehicle-action-grid" role="group" aria-label="Vehicle actions">
          {actionDefinitions.map((action) => {
            const available = actionAvailable(action.key, vehicle);
            return (
              <button
                type="button"
                key={action.key}
                className={activeAction === action.key ? "is-active" : ""}
                aria-pressed={activeAction === action.key}
                disabled={!available || checking !== null}
                onClick={() => void chooseAction(action.key)}
                title={available ? `Open ${action.label}` : `${action.label} is unavailable for this vehicle`}
              >
                <FontAwesomeIcon icon={action.icon} />
                <strong>{checking === action.key ? "Checking account…" : action.label}</strong>
                {!available && <small>Unavailable for this car</small>}
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="form-message form-message--error">{error}</p>}

        {activeAction && profile && (
          <div className="vehicle-action-form">
            <div className="vehicle-action-account">
              <div>
                <span>Submitting as</span>
                <strong>{profileName}</strong>
                <small>{profile.email}</small>
              </div>
              <p>{selectedLabel} request for <strong>{vehicle.display_name}</strong></p>
            </div>
            <LeadForm
              key={activeAction}
              endpoint={endpoint}
              fields={fieldsFor(activeAction)}
              hiddenValues={hiddenValues}
              submitLabel={`Submit ${selectedLabel} request`}
              authRedirect={`${basePath}?action=${activeAction}#actions`}
            />
          </div>
        )}
      </div>
    </section>
  );
}
