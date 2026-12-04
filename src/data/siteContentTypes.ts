export const SITE_CONTENT_TYPES = [
  "disease",
  "remedy",
  "medicine",
  "yoga",
  "herb",
  "dosha",
  "kit",
  "blog",
  "category",
] as const;

export type SiteContentType = (typeof SITE_CONTENT_TYPES)[number];
export type SiteCollectionType = Exclude<SiteContentType, "category">;

export interface SiteContentCategory {
  id: string;
  collection: SiteCollectionType;
  name: string;
  name_hi?: string;
  label?: string;
  labelHi?: string;
}

export interface SiteContentSeed {
  content_type: SiteContentType;
  record_key: string;
  payload: Record<string, unknown>;
  is_published: boolean;
}

export interface SiteContentRecord extends SiteContentSeed {
  id: string;
  created_at: string;
  updated_at: string;
}