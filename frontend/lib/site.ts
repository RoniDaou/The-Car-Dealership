/** Centralized public site URL used by metadata, robots, and sitemap output. */

const configuredUrl = process.env.SITE_URL || "http://localhost:3000";

export const siteUrl = configuredUrl.replace(/\/$/, "");
