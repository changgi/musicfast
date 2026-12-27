import type { MetadataRoute } from "next";
import { PLAYLISTS, TRACKS } from "@/lib/catalog";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = ["", "/charts", "/playlists", "/license", "/pricing"].map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : path === "/license" ? 0.8 : 0.7,
  }));

  const trackRoutes = TRACKS.map((t) => ({
    url: `${base}/tracks/${t.id}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const playlistRoutes = PLAYLISTS.map((p) => ({
    url: `${base}/playlists/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...trackRoutes, ...playlistRoutes];
}
