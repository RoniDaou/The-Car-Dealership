import { apiRequest } from "./api";
import type { Vehicle } from "./types";

export type AccountComparison = {
  id: number;
  vehicle: Vehicle;
  created_at: string;
};

type ComparisonsResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: AccountComparison[];
};

export function getAccountComparisons() {
  return apiRequest<ComparisonsResponse>("/comparisons/");
}

export function addAccountComparison(vehicleId: number) {
  return apiRequest<AccountComparison>(
    "/comparisons/",
    {
      method: "POST",
      body: JSON.stringify({
        vehicle_id: vehicleId,
      }),
    },
    true,
  );
}

export function removeAccountComparison(comparisonId: number) {
  return apiRequest<void>(
    `/comparisons/${comparisonId}/`,
    {
      method: "DELETE",
    },
    true,
  );
}
