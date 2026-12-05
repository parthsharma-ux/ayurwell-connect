import { blogPosts, categories as blogCategories } from "@/data/blogPosts";
import { diseaseCategories, diseases } from "@/data/diseases";
import { kits } from "@/data/kits";
import { medicineCategories, medicines } from "@/data/medicines";
import { remedies, remedyCategories } from "@/data/remedies";
import { getStepImage } from "@/data/yogaStepImages";
import { yogaAsanas, yogaCategories } from "@/data/yoga";
import { doshas } from "@/data/doshas";
import { diseaseTranslations, medicineTranslations, remedyTranslations, kitTranslations } from "@/lib/localizedData";
import { herbProfiles } from "@/pages/HerbMapping";
import type { SiteCollectionType, SiteContentSeed, SiteContentType } from "@/data/siteContentTypes";

const diseaseRecords = diseases.map((disease) => {
  const translation = diseaseTranslations[disease.id];
  return {
    ...disease,
    name_hi: translation?.name_hi ?? disease.hindi_name ?? disease.name,
    description_hi: translation?.description_hi ?? disease.description,
    symptoms_hi: translation?.symptoms_hi ?? disease.symptoms,
    causes_hi: translation?.causes_hi ?? disease.causes,
    category_hi: translation?.category_hi ?? disease.category,
  };
});

const medicineRecords = medicines.map((medicine) => {
  const translation = medicineTranslations[medicine.id];
  return {
    ...medicine,
    uses_hi: translation?.uses_hi ?? medicine.uses,
    dosage_hi: translation?.dosage_hi ?? medicine.dosage,
    description_hi: translation?.description_hi ?? medicine.description,
    side_effects_hi: translation?.side_effects_hi ?? medicine.side_effects,
  };
});

const remedyRecords = remedies.map((remedy) => {
  const translation = remedyTranslations[remedy.id];
  return {
    ...remedy,
    problem_hi: translation?.problem_hi ?? remedy.problem,
    title_hi: translation?.title_hi ?? remedy.title,
    method_hi: translation?.method_hi ?? remedy.method,
    how_often_hi: translation?.how_often_hi ?? remedy.how_often,
    benefits_hi: translation?.benefits_hi ?? remedy.benefits,
    precautions_hi: translation?.precautions_hi ?? remedy.precautions,
  };
});

const kitRecords = kits.map((kit) => {
  const translation = kitTranslations[kit.slug];
  return {
    ...kit,
    name_hi: translation?.name_hi ?? kit.name,
    short_hi: translation?.short_hi ?? kit.short,
    description_hi: translation?.description_hi ?? kit.description,
    benefits_hi: translation?.benefits_hi ?? kit.benefits,
    warnings_hi: translation?.warnings_hi ?? kit.warnings,
  };
});

const yogaRecords = yogaAsanas.map((asana) => ({
  ...asana,
  steps: asana.steps.map((step) => ({
    ...step,
    image: step.image || getStepImage(asana.id, step.step) || "",
  })),
}));

const herbRecords = Object.entries(herbProfiles).map(([id, profile]) => ({ id, ...profile }));

const categoryRecord = (collection: SiteCollectionType, id: string, name: string, nameHi = name) => ({
  id,
  collection,
  name,
  name_hi: nameHi,
  label: name,
  labelHi: nameHi,
});

const categoryRecords = [
  ...diseaseCategories.map((name) => categoryRecord("disease", name, name)),
  ...remedyCategories.map((name) => categoryRecord("remedy", name, name)),
  ...medicineCategories.map((name) => categoryRecord("medicine", name, name)),
  ...yogaCategories.filter((category) => category.id !== "all").map((category) =>
    categoryRecord("yoga", category.id, category.name, category.name_hi),
  ),
  ...blogCategories.map((category) =>
    categoryRecord("blog", category.id, category.label, category.labelHi),
  ),
  ...Array.from(new Set(herbRecords.map((herb) => String(herb.category)))).map((name) =>
    categoryRecord("herb", name, name),
  ),
];

export const siteContentDefaults: Record<SiteContentType, Record<string, unknown>[]> = {
  disease: diseaseRecords,
  remedy: remedyRecords,
  medicine: medicineRecords,
  yoga: yogaRecords,
  herb: herbRecords,
  dosha: doshas.map((dosha) => ({ ...dosha })),
  kit: kitRecords,
  blog: blogPosts.map((post) => ({ ...post, image: "" })),
  category: categoryRecords,
};

const getRecordKey = (type: SiteContentType, payload: Record<string, unknown>) => {
  if (type === "category") {
    return `${String(payload.collection)}:${String(payload.id)}`;
  }
  if (type === "kit") return String(payload.slug ?? payload.id ?? "");
  return String(payload.id ?? payload.slug ?? "");
};

export const initialSiteContentSeeds: SiteContentSeed[] = Object.entries(siteContentDefaults).flatMap(
  ([type, records]) => records.map((payload) => ({
    content_type: type as SiteContentType,
    record_key: getRecordKey(type as SiteContentType, payload),
    payload,
    is_published: true,
  })),
);

export const bundledImageChoices = Object.entries(
  import.meta.glob("@/assets/**/*.{jpg,jpeg,png,webp,avif}", {
    eager: true,
    query: "?url",
    import: "default",
  }) as Record<string, string>,
).map(([path, url]) => ({
  label: path.split("/").slice(-1)[0] ?? path,
  url,
}));