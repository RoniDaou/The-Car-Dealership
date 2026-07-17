/** Server-backed inventory search with shareable filters, sorting, and pagination. */

"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilter, faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { ApiError, getVehicleOptions, getVehiclePage } from "@/lib/api";
import { PaginatedVehicles, VehicleOptions } from "@/lib/types";
import { VehicleCard } from "@/components/VehicleCard";

const PAGE_SIZE = 12;
const EMPTY_OPTIONS: VehicleOptions = {
  makes: [],
  body_styles: [],
  fuel_types: [],
  transmissions: [],
};

const SORT_ORDER: Record<string, string> = {
  featured: "-featured,-year,price",
  "price-low": "price",
  "price-high": "-price",
  newest: "-year",
  mileage: "mileage",
};

type InventoryClientProps = {
  initialSearch: string;
  initialMake: string;
  initialBodyStyle: string;
  initialFuelType: string;
  initialMaxPrice: string;
  initialSort: string;
  initialPage: number;
};

type InventoryResponse = {
  key: string;
  data: PaginatedVehicles | null;
  error: string;
};

export function InventoryClient({
  initialSearch,
  initialMake,
  initialBodyStyle,
  initialFuelType,
  initialMaxPrice,
  initialSort,
  initialPage,
}: InventoryClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(initialSearch);
  const deferredSearch = useDeferredValue(search);
  const [make, setMake] = useState(initialMake);
  const [body, setBody] = useState(initialBodyStyle);
  const [fuel, setFuel] = useState(initialFuelType);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [sort, setSort] = useState(SORT_ORDER[initialSort] ? initialSort : "featured");
  const [page, setPage] = useState(initialPage);
  const [retry, setRetry] = useState(0);
  const [options, setOptions] = useState<VehicleOptions>(EMPTY_OPTIONS);
  const [response, setResponse] = useState<InventoryResponse>({ key: "", data: null, error: "" });

  const requestKey = useMemo(
    () => JSON.stringify({ deferredSearch, make, body, fuel, maxPrice, sort, page, retry }),
    [deferredSearch, make, body, fuel, maxPrice, sort, page, retry],
  );

  useEffect(() => {
    const controller = new AbortController();
    getVehicleOptions(controller.signal)
      .then((result) => setOptions(result))
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          // Inventory still works without the option endpoint; selected values remain visible.
          setOptions(EMPTY_OPTIONS);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getVehiclePage(
      {
        search: deferredSearch,
        make,
        body_style: body,
        fuel_type: fuel,
        max_price: maxPrice,
        ordering: SORT_ORDER[sort],
        page,
        page_size: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((data) => setResponse({ key: requestKey, data, error: "" }))
      .catch((reason: unknown) => {
        if (reason instanceof ApiError && reason.status === 404 && page > 1) {
          setPage(1);
          return;
        }
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setResponse({
            key: requestKey,
            data: null,
            error: reason instanceof Error ? reason.message : "Inventory is unavailable.",
          });
        }
      });
    return () => controller.abort();
  }, [body, deferredSearch, fuel, make, maxPrice, page, requestKey, sort]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (deferredSearch) params.set("search", deferredSearch);
    if (make) params.set("make", make);
    if (body) params.set("body_style", body);
    if (fuel) params.set("fuel_type", fuel);
    if (maxPrice) params.set("max_price", maxPrice);
    if (sort !== "featured") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [body, deferredSearch, fuel, make, maxPrice, page, pathname, router, sort]);

  const makeOptions = make && !options.makes.includes(make) ? [make, ...options.makes] : options.makes;
  const bodyOptions = body && !options.body_styles.includes(body) ? [body, ...options.body_styles] : options.body_styles;
  const fuelOptions = fuel && !options.fuel_types.includes(fuel) ? [fuel, ...options.fuel_types] : options.fuel_types;
  const loading = response.key !== requestKey;
  const vehicles = response.data?.results ?? [];
  const count = response.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  function changeFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setMake("");
    setBody("");
    setFuel("");
    setMaxPrice("");
    setPage(1);
  }

  function goToPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), totalPages));
    window.scrollTo({ top: 360, behavior: "smooth" });
  }

  return (
    <>
      <section className="page-hero page-hero--inventory">
        <div className="shell">
          <span className="kicker">Global inventory</span>
          <h1>
            Find the right vehicle,
            <br />
            not just another vehicle.
          </h1>
          <p>Browse publicly, compare specifications, save favorites, and select a car before opening an action.</p>
        </div>
      </section>
      <section className="inventory-layout shell section">
        <aside className={`filters-panel ${filtersOpen ? "filters-panel--open" : ""}`} aria-label="Inventory filters">
          <div className="filters-panel__heading">
            <h2>Filter inventory</h2>
            <button type="button" aria-label="Close filters" onClick={() => setFiltersOpen(false)}>
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
          <label className="search-field">
            <span>Search</span>
            <div>
              <FontAwesomeIcon icon={faMagnifyingGlass} />
              <input
                value={search}
                onChange={(event) => changeFilter(setSearch, event.target.value)}
                placeholder="Make, model, keyword"
                maxLength={120}
              />
            </div>
          </label>
          <label>
            Make
            <select value={make} onChange={(event) => changeFilter(setMake, event.target.value)}>
              <option value="">All makes</option>
              {makeOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Body style
            <select value={body} onChange={(event) => changeFilter(setBody, event.target.value)}>
              <option value="">All styles</option>
              {bodyOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Fuel type
            <select value={fuel} onChange={(event) => changeFilter(setFuel, event.target.value)}>
              <option value="">All fuel types</option>
              {fuelOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Maximum price
            <select value={maxPrice} onChange={(event) => changeFilter(setMaxPrice, event.target.value)}>
              <option value="">No limit</option>
              <option value="100000">$100,000</option>
              <option value="150000">$150,000</option>
              <option value="200000">$200,000</option>
              <option value="300000">$300,000</option>
            </select>
          </label>
          <button type="button" className="text-link" onClick={clearFilters}>
            Clear all filters
          </button>
        </aside>
        <div className="inventory-results" aria-busy={loading}>
          <div className="inventory-toolbar">
            <div>
              <button
                type="button"
                className="button button--outline mobile-filter-button"
                onClick={() => setFiltersOpen(true)}
              >
                <FontAwesomeIcon icon={faFilter} /> Filters
              </button>
              <strong>{count}</strong> vehicles
            </div>
            <label>
              Sort by
              <select value={sort} onChange={(event) => changeFilter(setSort, event.target.value)}>
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="newest">Newest</option>
                <option value="mileage">Lowest mileage</option>
              </select>
            </label>
          </div>
          {loading ? (
            <div className="loading-grid" aria-live="polite">
              Loading curated inventory…
            </div>
          ) : response.error ? (
            <div className="empty-state" role="alert">
              <h2>Inventory is temporarily unavailable.</h2>
              <p>{response.error}</p>
              <button type="button" className="button button--dark" onClick={() => setRetry((value) => value + 1)}>
                Try again
              </button>
            </div>
          ) : vehicles.length ? (
            <>
              <div className="vehicle-grid vehicle-grid--two">
                {vehicles.map((vehicle) => (
                  <VehicleCard key={vehicle.slug} vehicle={vehicle} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav className="inventory-pagination" aria-label="Inventory pages">
                  <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1}>
                    Previous
                  </button>
                  <span>
                    Page <strong>{page}</strong> of {totalPages}
                  </span>
                  <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= totalPages}>
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="empty-state">
              <h2>No vehicles match these filters.</h2>
              <p>Try widening the price range or clearing one of the filters.</p>
              <button type="button" className="button button--dark" onClick={clearFilters}>
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
