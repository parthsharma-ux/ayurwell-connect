import { useQuery } from "@tanstack/react-query";
import { siteContentDefaults } from "@/data/siteContentDefaults";
import type { SiteContentCategory, SiteContentRecord, SiteContentType } from "@/data/siteContentTypes";
import { supabase } from "@/integrations/supabase/client";
import { localizeSiteContentRecord, type SiteLanguage } from "@/lib/siteContentLocalization";

const CONTENT_PAGE_SIZE = 1000;

export const fetchSiteContentRecords = async (
  contentType?: SiteContentType,
  includeDrafts = false,
): Promise<SiteContentRecord[]> => {
  const results: SiteContentRecord[] = [];
  let start = 0;

  while (true) {
    let request = supabase
      .from("site_content")
      .select("id,content_type,record_key,payload,is_published,created_at,updated_at")
      .order("record_key", { ascending: true })
      .range(start, start + CONTENT_PAGE_SIZE - 1);

    if (contentType) request = request.eq("content_type", contentType);
    if (!includeDrafts) request = request.eq("is_published", true);

    const { data, error } = await request;
    if (error) throw error;

    const pageRows = (data ?? []) as SiteContentRecord[];
    results.push(...pageRows);
    if (pageRows.length < CONTENT_PAGE_SIZE) break;
    start += CONTENT_PAGE_SIZE;
  }

  return results;
};

export const useSiteContentCollection = <T,>(
  contentType: SiteContentType,
  bundledDefaults: T[],
) => {
  const query = useQuery({
    queryKey: ["site-content", contentType],
    queryFn: () => fetchSiteContentRecords(contentType),
    staleTime: 30_000,
  });

  return {
    ...query,
    records: query.data?.map((record) => record.payload as T) ?? bundledDefaults,
  };
};

export const useAllSiteContent = (includeDrafts = false) =>
  useQuery({
    queryKey: ["site-content", "all", includeDrafts],
    queryFn: () => fetchSiteContentRecords(undefined, includeDrafts),
    staleTime: 30_000,
  });

export const useLocalizedSiteContentCollection = <T,>(
  contentType: SiteContentType,
  language: SiteLanguage,
  bundledDefaults: T[] = siteContentDefaults[contentType] as T[],
) => {
  const query = useSiteContentCollection<T>(contentType, bundledDefaults);
  return {
    ...query,
    records: query.records.map((record) => localizeSiteContentRecord(record, language)),
  };
};

export const useSiteContentCategories = (collection: SiteContentCategory["collection"], language: SiteLanguage) => {
  const query = useLocalizedSiteContentCollection<SiteContentCategory>("category", language);
  return {
    ...query,
    records: query.records.filter((record) => record.collection === collection),
  };
};