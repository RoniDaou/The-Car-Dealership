import { apiRequest } from "./api";
import type { Vehicle } from "./types";

export type AccountFavorite = {
  id: number;
  vehicle: Vehicle;
  created_at: string;
};

type FavoritesResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: AccountFavorite[];
};

export function getAccountFavorites() {
  return apiRequest<FavoritesResponse>("/favorites/");
}

export function addAccountFavorite(vehicleId: number) {
  return apiRequest<AccountFavorite>(
    "/favorites/",
    {
      method: "POST",
      body: JSON.stringify({
        vehicle_id: vehicleId,
      }),
    },
    true,
  );
}

export function removeAccountFavorite(favoriteId: number) {
  return apiRequest<void>(
    `/favorites/${favoriteId}/`,
    {
      method: "DELETE",
    },
    true,
  );
}
