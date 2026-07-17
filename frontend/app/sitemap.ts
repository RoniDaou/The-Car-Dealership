/** Dynamic sitemap containing public pages and inventory routes. */

import type { MetadataRoute } from "next";
import { getAllVehicles } from "@/lib/api";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = ["", "/inventory", "/services", "/about", "/privacy", "/terms", "/accessibility"];
  let vehicleRoutes: MetadataRoute.Sitemap = [];

  try {
    const vehicles = await getAllVehicles();
    vehicleRoutes = vehicles.map((vehicle) => ({
      url: `${siteUrl}/inventory/${vehicle.slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  } catch {
    // A temporary API outage should not prevent crawlers from receiving static routes.
  }

  return [
    ...staticRoutes.map((route, index) => ({
      url: `${siteUrl}${route}`,
      changeFrequency: index === 0 ? ("daily" as const) : ("weekly" as const),
      priority: index === 0 ? 1 : 0.8,
    })),
    ...vehicleRoutes,
  ];
}
