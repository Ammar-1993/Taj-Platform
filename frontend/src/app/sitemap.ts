import type { MetadataRoute } from "next";

const BASE_URL = "https://www.taj-edu.online";
const BASE_API_URL =
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000/api/v1";

const MAX_TEACHER_PAGES = 20;
const FETCH_TIMEOUT_MS = 4000;

interface TeacherSitemapItem {
  id: number;
  updated_at?: string;
}

interface TeachersDiscoveryResponse {
  data?: {
    data?: TeacherSitemapItem[];
    last_page?: number;
  };
}

async function fetchPublicTeacherEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const seenIds = new Set<number>();

  try {
    let page = 1;
    let lastPage = 1;

    while (page <= lastPage && page <= MAX_TEACHER_PAGES) {
      const res = await fetch(`${BASE_API_URL}/discovery/teachers?page=${page}`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        next: { revalidate: 3600 },
        headers: { Accept: "application/json" },
      });

      if (!res.ok) break;

      const payload: TeachersDiscoveryResponse = await res.json();
      const teachers = payload?.data?.data;
      if (!Array.isArray(teachers) || teachers.length === 0) break;

      lastPage = Math.max(1, Number(payload?.data?.last_page ?? 1));

      for (const teacher of teachers) {
        if (typeof teacher?.id !== "number" || seenIds.has(teacher.id)) continue;
        seenIds.add(teacher.id);

        entries.push({
          url: `${BASE_URL}/teachers/${teacher.id}`,
          lastModified: teacher.updated_at ? new Date(teacher.updated_at) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }

      page += 1;
    }
  } catch {
    // Gracefully skip dynamic teacher URLs when API is unreachable (e.g. CI or offline builds)
  }

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/register`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const teacherRoutes = await fetchPublicTeacherEntries();

  return [...staticRoutes, ...teacherRoutes];
}
