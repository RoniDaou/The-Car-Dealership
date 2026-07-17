/** Server entry point for inventory search parameters. */

import { InventoryClient } from "./InventoryClient";

type InventorySearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function positivePage(value: string | string[] | undefined) {
  const page = Number(firstValue(value));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export default async function InventoryPage({ searchParams }: { searchParams: InventorySearchParams }) {
  const params = await searchParams;

  return (
    <InventoryClient
      initialSearch={firstValue(params.search)}
      initialMake={firstValue(params.make)}
      initialBodyStyle={firstValue(params.body_style)}
      initialFuelType={firstValue(params.fuel_type)}
      initialMaxPrice={firstValue(params.max_price)}
      initialSort={firstValue(params.sort) || "featured"}
      initialPage={positivePage(params.page)}
    />
  );
}
