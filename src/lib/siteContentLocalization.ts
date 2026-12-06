export type SiteLanguage = "en" | "hi";

const localizedBaseKey = (key: string) => {
  if (key.endsWith("_hi")) return key.slice(0, -3);
  if (key.endsWith("Hi")) return `${key.slice(0, -2).slice(0, 1).toLowerCase()}${key.slice(0, -2).slice(1)}`;
  return null;
};

const localizeValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(localizeValue);
  if (!value || typeof value !== "object") return value;

  const source = value as Record<string, unknown>;
  const localized = Object.fromEntries(Object.entries(source).map(([key, child]) => [key, localizeValue(child)]));

  for (const [key, child] of Object.entries(source)) {
    const baseKey = localizedBaseKey(key);
    if (baseKey && child !== undefined && child !== null && baseKey in source) {
      localized[baseKey] = localizeValue(child);
    }
  }

  return localized;
};

export const localizeSiteContentRecord = <T,>(record: T, language: SiteLanguage): T =>
  language === "hi" ? localizeValue(record) as T : record;