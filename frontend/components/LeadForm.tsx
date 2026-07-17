/** Reusable, accessible customer request form for Django-backed workflows. */

"use client";

import Link from "next/link";
import { FormEvent, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, submitLead } from "@/lib/api";

export type LeadField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "time" | "number" | "textarea" | "select";
  options?: { value: string; label: string; disabled?: boolean }[];
  required?: boolean;
  defaultValue?: string | number;
  autoComplete?: string;
  placeholder?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  showWhen?: { field: string; equals: string };
};

type LeadFormProps = {
  endpoint: string;
  fields: LeadField[];
  submitLabel?: string;
  hiddenValues?: Record<string, unknown>;
  authRedirect?: string;
};

function initialFieldValues(fields: LeadField[]) {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      String(field.defaultValue ?? field.options?.find((option) => !option.disabled)?.value ?? ""),
    ]),
  );
}

export function LeadForm({
  endpoint,
  fields,
  submitLabel = "Submit request",
  hiddenValues = {},
  authRedirect,
}: LeadFormProps) {
  const formId = useId();
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => initialFieldValues(fields));
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");

    const payload: Record<string, unknown> = { ...hiddenValues };
    fields.forEach((field) => {
      const isVisible = !field.showWhen || values[field.showWhen.field] === field.showWhen.equals;
      if (isVisible) payload[field.name] = values[field.name] ?? "";
    });

    try {
      const response = await submitLead(endpoint, payload);
      setStatus("success");
      setMessage(response.message || "Thank you. A dealership specialist will follow up shortly.");
      setValues(initialFieldValues(fields));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && authRedirect) {
        router.push(`/account?mode=login&next=${encodeURIComponent(authRedirect)}`);
        return;
      }
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to submit your request.");
    }
  }

  return (
    <form className="lead-form" onSubmit={handleSubmit} aria-busy={status === "sending"}>
      <div className="form-grid form-grid--two">
        {fields.map((field) => {
          if (field.showWhen && values[field.showWhen.field] !== field.showWhen.equals) return null;
          const inputId = `${formId}-${field.name}`;
          const commonProps = {
            id: inputId,
            name: field.name,
            required: field.required,
            value: values[field.name] ?? "",
            autoComplete: field.autoComplete,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
              setValues((current) => ({ ...current, [field.name]: event.target.value }));
            },
          };

          return (
            <label key={field.name} htmlFor={inputId} className={field.type === "textarea" ? "form-field--wide" : ""}>
              {field.label}
              {field.type === "textarea" ? (
                <textarea {...commonProps} placeholder={field.placeholder} rows={4} />
              ) : field.type === "select" ? (
                <select {...commonProps}>
                  {field.options?.map((option) => (
                    <option key={`${option.value}-${option.label}`} value={option.value} disabled={option.disabled}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...commonProps}
                  type={field.type || "text"}
                  placeholder={field.placeholder}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                />
              )}
            </label>
          );
        })}
      </div>
      <button type="submit" className="button button--accent" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : submitLabel}
      </button>
      <p className="form-privacy">
        By submitting, you agree that we may use these details to respond to your request. See our <Link href="/privacy">privacy policy</Link>.
      </p>
      {message && (
        <p
          role={status === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`form-message form-message--${status}`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
