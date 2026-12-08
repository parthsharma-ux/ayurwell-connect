import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  FileImage,
  Loader2,
  Pencil,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { bundledImageChoices, initialSiteContentSeeds } from "@/data/siteContentDefaults";
import { SITE_CONTENT_TYPES, type SiteContentRecord, type SiteContentType } from "@/data/siteContentTypes";
import { SITE_CONTENT_BOOTSTRAP_KEY, useAllSiteContent } from "@/hooks/useSiteContent";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

const MEDIA_BUCKET = "site-content-media";
const PAGE_SIZE = 24;
const visibleTypes: SiteContentType[] = ["disease", "remedy", "medicine", "yoga", "herb", "dosha", "kit", "blog", "category"];

const typeLabels: Record<SiteContentType, string> = {
  disease: "Diseases",
  remedy: "Remedies",
  medicine: "Medicines",
  yoga: "Yoga",
  herb: "Herbs",
  dosha: "Doshas",
  kit: "Kits",
  blog: "Blog posts",
  category: "Categories",
};

type PathPart = string | number;
type UploadHandler = (file: File, path: PathPart[]) => Promise<void>;

const labelFor = (value: string) => value
  .replace(/([a-z])([A-Z])/g, "$1 $2")
  .replace(/[_-]+/g, " ")
  .replace(/^./, (letter) => letter.toUpperCase());

const getTitle = (record: Pick<SiteContentRecord, "record_key" | "payload">) => {
  const payload = record.payload;
  for (const key of ["title", "titleHi", "name", "nameHi", "name_hi", "label", "problem", "symptom"]) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return record.record_key;
};

const getRecordKey = (type: SiteContentType, payload: Record<string, unknown>) => {
  if (type === "category") return `${String(payload.collection ?? "")}:${String(payload.id ?? "")}`;
  if (type === "kit") return String(payload.slug ?? "").trim();
  return String(payload.id ?? payload.slug ?? "").trim();
};

const blankFrom = (value: unknown): unknown => {
  if (Array.isArray(value)) return [];
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, blankFrom(child)]));
  }
  if (typeof value === "number") return 0;
  if (typeof value === "boolean") return false;
  return "";
};

const getAtPath = (root: unknown, path: PathPart[]): unknown => {
  let current = root;
  for (const part of path) {
    if (Array.isArray(current)) {
      current = current[typeof part === "number" ? part : Number(part)] ?? current[0];
    } else if (current && typeof current === "object") {
      current = (current as Record<string, unknown>)[String(part)];
    } else {
      return undefined;
    }
  }
  return current;
};

const updateAtPath = (root: unknown, path: PathPart[], nextValue: unknown): unknown => {
  if (path.length === 0) return nextValue;
  const [head, ...tail] = path;
  if (Array.isArray(root)) {
    const next = [...root];
    const index = typeof head === "number" ? head : Number(head);
    next[index] = updateAtPath(next[index], tail, nextValue);
    return next;
  }
  if (root && typeof root === "object") {
    const next = { ...(root as Record<string, unknown>) };
    const key = String(head);
    next[key] = updateAtPath(next[key], tail, nextValue);
    return next;
  }
  return root;
};

const removeAtPath = (root: unknown, path: PathPart[]): unknown => {
  if (path.length === 0) return root;
  const [head, ...tail] = path;
  if (Array.isArray(root)) {
    const next = [...root];
    const index = typeof head === "number" ? head : Number(head);
    if (tail.length === 0) next.splice(index, 1);
    else next[index] = removeAtPath(next[index], tail);
    return next;
  }
  if (root && typeof root === "object") {
    const next = { ...(root as Record<string, unknown>) };
    const key = String(head);
    if (tail.length === 0) delete next[key];
    else next[key] = removeAtPath(next[key], tail);
    return next;
  }
  return root;
};

const validateRecord = (type: SiteContentType, payload: Record<string, unknown>, key: string) => {
  if (!key.trim()) return "Add a stable record ID before saving.";
  const requiredFields: Partial<Record<SiteContentType, string[]>> = {
    disease: ["name", "description"],
    remedy: ["title", "problem"],
    medicine: ["name", "dosage"],
    yoga: ["name", "sanskrit_name"],
    herb: ["name", "botanicalName"],
    dosha: ["name", "elements"],
    kit: ["name", "slug"],
    blog: ["title", "titleHi", "content", "contentHi"],
    category: ["collection", "id", "name"],
  };
  const missing = (requiredFields[type] ?? []).filter((field) => {
    const value = payload[field];
    return value === undefined || value === null || (typeof value === "string" && !value.trim());
  });
  return missing.length ? `Complete: ${missing.map(labelFor).join(", ")}.` : "";
};

const ContentManager = () => {
  const queryClient = useQueryClient();
  const contentQuery = useAllSiteContent(true);
  const [activeType, setActiveType] = useState<SiteContentType>("yoga");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SiteContentRecord | null>(null);
  const [editorType, setEditorType] = useState<SiteContentType>("yoga");
  const [draftPayload, setDraftPayload] = useState<Record<string, unknown>>({});
  const [isPublished, setIsPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importProgress, setImportProgress] = useState("");
  const [editorError, setEditorError] = useState("");
  const [mediaAvailable, setMediaAvailable] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.storage.getBucket(MEDIA_BUCKET).then(({ data, error }) => {
      if (active) setMediaAvailable(Boolean(data && !error));
    });
    return () => { active = false; };
  }, []);

  const storedRecords = contentQuery.data ?? [];
  const allRecords = storedRecords.filter((record) => record.record_key !== SITE_CONTENT_BOOTSTRAP_KEY);
  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allRecords.filter((record) => {
      if (record.content_type !== activeType) return false;
      if (statusFilter === "published" && !record.is_published) return false;
      if (statusFilter === "draft" && record.is_published) return false;
      if (!query) return true;
      return `${record.record_key} ${JSON.stringify(record.payload)}`.toLowerCase().includes(query);
    });
  }, [activeType, allRecords, search, statusFilter]);

  const typeCounts = useMemo(() => visibleTypes.reduce<Record<string, number>>((counts, type) => {
    counts[type] = allRecords.filter((record) => record.content_type === type).length;
    return counts;
  }, {}), [allRecords]);

  const pageCount = Math.max(1, Math.ceil(visibleRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRecords = visibleRecords.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const canImportDefaults = !storedRecords.some((record) => record.record_key === SITE_CONTENT_BOOTSTRAP_KEY);

  const openNewRecord = (type: SiteContentType) => {
    const templateRow = initialSiteContentSeeds.find((row) => row.content_type === type);
    const templatePayload = templateRow?.payload ?? {};
    const payload = blankFrom(templatePayload) as Record<string, unknown>;
    if (type === "kit") {
      const nextId = allRecords
        .filter((record) => record.content_type === "kit")
        .reduce((max, record) => Math.max(max, Number(record.payload.id) || 0), 0) + 1;
      payload.id = nextId;
    }
    if (type === "category") payload.collection = "disease";
    setEditingRecord(null);
    setEditorType(type);
    setDraftPayload(payload);
    setIsPublished(false);
    setEditorError("");
    setEditorOpen(true);
  };

  const openEditRecord = (record: SiteContentRecord) => {
    setEditingRecord(record);
    setEditorType(record.content_type);
    setDraftPayload(structuredClone(record.payload));
    setIsPublished(record.is_published);
    setEditorError("");
    setEditorOpen(true);
  };

  const updateDraft = (path: PathPart[], value: unknown) => {
    setDraftPayload((current) => updateAtPath(current, path, value) as Record<string, unknown>);
  };

  const uploadImage = async (file: File, path: PathPart[]) => {
    const recordKey = getRecordKey(editorType, draftPayload) || "new-record";
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const storagePath = `${editorType}/${recordKey}/${Date.now()}-${safeName}`;
    setUploadingMedia(true);
    try {
      const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(storagePath);
      updateDraft(path, data.publicUrl);
      toast.success("Image uploaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploadingMedia(false);
    }
  };

  const saveRecord = async () => {
    const key = editingRecord?.record_key ?? getRecordKey(editorType, draftPayload);
    const validationError = validateRecord(editorType, draftPayload, key);
    if (validationError) {
      setEditorError(validationError);
      return;
    }
    setSaving(true);
    setEditorError("");
    try {
      const { error } = await supabase.from("site_content").upsert({
        content_type: editorType,
        record_key: key,
        payload: JSON.parse(JSON.stringify(draftPayload)) as Json,
        is_published: isPublished,
      }, { onConflict: "content_type,record_key" });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["site-content"] });
      setEditorOpen(false);
      toast.success(isPublished ? "Content published." : "Draft saved.");
    } catch (error) {
      setEditorError(error instanceof Error ? error.message : "Could not save this record.");
    } finally {
      setSaving(false);
    }
  };

  const importBundledContent = async () => {
    setImportProgress("Preparing the current content library…");
    try {
      const batchSize = 50;
      for (let start = 0; start < initialSiteContentSeeds.length; start += batchSize) {
        const batch = initialSiteContentSeeds.slice(start, start + batchSize);
        const { error } = await supabase.from("site_content").upsert(batch.map((row) => ({
          ...row,
          payload: JSON.parse(JSON.stringify(row.payload)) as Json,
        })), {
          onConflict: "content_type,record_key",
          ignoreDuplicates: true,
        });
        if (error) throw error;
        const imported = Math.min(start + batch.length, initialSiteContentSeeds.length);
        setImportProgress(`Adding existing records… ${imported.toLocaleString()} of ${initialSiteContentSeeds.length.toLocaleString()}`);
      }
      const { error: bootstrapError } = await supabase.from("site_content").upsert({
        content_type: "category",
        record_key: SITE_CONTENT_BOOTSTRAP_KEY,
        payload: { system: "seed-complete" },
        is_published: true,
      }, { onConflict: "content_type,record_key" });
      if (bootstrapError) throw bootstrapError;
      await queryClient.invalidateQueries({ queryKey: ["site-content"] });
      toast.success("Existing content is ready to edit.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The content import stopped. Try again to continue.");
    } finally {
      setImportProgress("");
    }
  };

  const refetchRecords = async () => {
    setPage(1);
    await contentQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-primary">Content management</p>
          <h2 className="text-2xl font-semibold">Site content</h2>
          <p className="mt-1 text-sm text-muted-foreground">Manage published records, translations, and details.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={refetchRecords} disabled={contentQuery.isFetching}>
            {contentQuery.isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            Refresh
          </Button>
          <Button type="button" onClick={() => openNewRecord(activeType)} className="gap-2">
            <Plus className="h-4 w-4" /> Add {typeLabels[activeType].replace(/s$/, "").replace("Blog post", "blog post")}
          </Button>
        </div>
      </div>

      {canImportDefaults && (
        <section className="flex flex-col gap-3 border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold">Bring the current library into the editor</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Adds missing site records without replacing changes already saved here.
            </p>
            {importProgress && <p className="mt-2 text-xs text-primary" role="status">{importProgress}</p>}
          </div>
          <Button type="button" variant="outline" onClick={() => void importBundledContent()} disabled={Boolean(importProgress)} className="shrink-0">
            {importProgress ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Import missing records
          </Button>
        </section>
      )}

      <div className="flex gap-2 overflow-x-auto border-b border-border pb-2" role="tablist" aria-label="Content collections">
        {visibleTypes.map((type) => (
          <Button
            key={type}
            type="button"
            variant={activeType === type ? "secondary" : "ghost"}
            size="sm"
            role="tab"
            aria-selected={activeType === type}
            onClick={() => { setActiveType(type); setPage(1); setSearch(""); }}
            className="shrink-0 gap-2"
          >
            {typeLabels[type]} <span className="text-xs opacity-70">{typeCounts[type] ?? 0}</span>
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder={`Search ${typeLabels[activeType].toLowerCase()}…`}
            aria-label={`Search ${typeLabels[activeType]}`}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by publication status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Drafts</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {contentQuery.error && (
        <div className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-muted-foreground" role="alert">
          Could not load the content library. Check access and refresh the list.
        </div>
      )}

      <div className="overflow-x-auto border-y border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Record</TableHead>
              <TableHead>Stable ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="w-24 text-right">Edit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRecords.map((record) => (
              <TableRow key={`${record.content_type}:${record.record_key}`}>
                <TableCell className="min-w-52">
                  <span className="block font-medium">{getTitle(record)}</span>
                  <span className="mt-1 block max-w-md truncate text-xs text-muted-foreground">
                    {String(record.payload.description ?? record.payload.short ?? record.payload.category ?? "")}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{record.record_key}</TableCell>
                <TableCell><Badge variant={record.is_published ? "default" : "secondary"}>{record.is_published ? "Published" : "Draft"}</Badge></TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  {new Date(record.updated_at).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${getTitle(record)}`} onClick={() => openEditRecord(record)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!contentQuery.isFetching && pageRecords.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">No records match this collection or search.</TableCell></TableRow>
            )}
            {contentQuery.isFetching && (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading content…</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>Showing {visibleRecords.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, visibleRecords.length)} of {visibleRecords.length}</span>
        <div className="flex items-center gap-2">
          <Button type="button" size="icon" variant="outline" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span>{currentPage} / {pageCount}</span>
          <Button type="button" size="icon" variant="outline" aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRecord ? `Edit ${getTitle(editingRecord)}` : `Add ${typeLabels[editorType].replace(/s$/, "")}`}</DialogTitle>
            <DialogDescription>
              Existing IDs stay fixed so published links and related records remain connected.
            </DialogDescription>
          </DialogHeader>
          {editorType === "category" && !editingRecord && (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="new-category-collection">Collection</label>
              <Select value={String(draftPayload.collection ?? "disease")} onValueChange={(value) => updateDraft(["collection"], value)}>
                <SelectTrigger id="new-category-collection"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SITE_CONTENT_TYPES.filter((type) => type !== "category").map((type) => <SelectItem key={type} value={type}>{typeLabels[type]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-5">
            <ValueEditor
              value={draftPayload}
              template={initialSiteContentSeeds.find((row) => row.content_type === editorType)?.payload ?? {}}
              path={[]}
              contentType={editorType}
              isEditing={Boolean(editingRecord)}
              mediaAvailable={mediaAvailable}
              uploadingMedia={uploadingMedia}
              onChange={updateDraft}
              onUpload={uploadImage}
            />

            {editorType === "blog" && (
              <div className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                Article content is sanitized before public display. Keep both language versions current.
              </div>
            )}

            <label className="flex items-start gap-3 border-t border-border pt-4 text-sm">
              <Checkbox checked={isPublished} onCheckedChange={(checked) => setIsPublished(checked === true)} />
              <span>
                <span className="block font-medium">Publish this record</span>
                <span className="mt-1 block text-xs text-muted-foreground">Published records appear on public pages and in search.</span>
              </span>
            </label>
          </div>
          {editorError && <p className="text-sm text-destructive" role="alert">{editorError}</p>}
          <DialogFooter className="gap-2 sm:justify-between">
            <div>
              {editingRecord?.is_published && isPublished && (
                <Button type="button" variant="outline" onClick={() => setIsPublished(false)} className="gap-2 text-destructive">
                  <Archive className="h-4 w-4" /> Archive
                </Button>
              )}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
              <Button type="button" onClick={() => void saveRecord()} disabled={saving || uploadingMedia} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {isPublished ? "Save and publish" : "Save draft"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

type ValueEditorProps = {
  value: unknown;
  template: unknown;
  path: PathPart[];
  contentType: SiteContentType;
  isEditing: boolean;
  mediaAvailable: boolean;
  uploadingMedia: boolean;
  onChange: (path: PathPart[], value: unknown) => void;
  onUpload: UploadHandler;
};

const ValueEditor = ({ value, template, path, contentType, isEditing, mediaAvailable, uploadingMedia, onChange, onUpload }: ValueEditorProps) => {
  const key = typeof path[path.length - 1] === "string" ? String(path[path.length - 1]) : "";
  const label = key ? labelFor(key) : "Record fields";
  const isLocked = isEditing && ["id", "slug", "collection"].includes(key);

  if (Array.isArray(value)) {
    const templateArray = Array.isArray(getAtPath(template, path)) ? getAtPath(template, path) as unknown[] : [];
    const itemTemplate = value[0] ?? templateArray[0] ?? "";
    return (
      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">{label}</h3>
          <Button type="button" size="sm" variant="outline" onClick={() => onChange(path, [...value, blankFrom(itemTemplate)])}>
            <Plus className="mr-1 h-3.5 w-3.5" /> Add item
          </Button>
        </div>
        {value.length === 0 && <p className="text-xs text-muted-foreground">No items yet.</p>}
        {value.map((item, index) => {
          const itemPath = [...path, index];
          if (item && typeof item === "object" && !Array.isArray(item)) {
            return (
              <div key={index} className="border border-border/70 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Item {index + 1}</p>
                  <Button type="button" variant="ghost" size="sm" onClick={() => onChange(path, value.filter((_, itemIndex) => itemIndex !== index))} className="h-8 text-destructive">Remove</Button>
                </div>
                <ValueEditor
                  value={item}
                  template={itemTemplate}
                  path={itemPath}
                  contentType={contentType}
                  isEditing={isEditing}
                  mediaAvailable={mediaAvailable}
                  uploadingMedia={uploadingMedia}
                  onChange={onChange}
                  onUpload={onUpload}
                />
              </div>
            );
          }
          return (
            <div key={index} className="flex items-start gap-2">
              <Textarea
                value={typeof item === "string" ? item : String(item ?? "")}
                onChange={(event) => onChange(itemPath, event.target.value)}
                aria-label={`${label} item ${index + 1}`}
                className="min-h-12"
                rows={1}
              />
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(path, value.filter((_, itemIndex) => itemIndex !== index))} className="h-10 text-destructive">Remove</Button>
            </div>
          );
        })}
      </section>
    );
  }

  if (value && typeof value === "object") {
    return (
      <fieldset className="space-y-3 border-t border-border pt-4">
        {key && <legend className="px-1 text-sm font-semibold">{label}</legend>}
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => (
            <ValueEditor
              key={childKey}
              value={childValue}
              template={getAtPath(template, [...path, childKey])}
              path={[...path, childKey]}
              contentType={contentType}
              isEditing={isEditing}
              mediaAvailable={mediaAvailable}
              uploadingMedia={uploadingMedia}
              onChange={onChange}
              onUpload={onUpload}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  const valueString = typeof value === "string" ? value : String(value ?? "");
  const isRichText = contentType === "blog" && ["content", "contentHi"].includes(key);
  const isImage = /(^image$|image_url|imageUrl)/i.test(key);
  const isLong = isRichText || /description|excerpt|dosage|warning|precaution/i.test(key) || valueString.length > 150;

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={value} onCheckedChange={(checked) => onChange(path, checked === true)} disabled={isLocked} />
        {label}
      </label>
    );
  }

  if (key === "collection" && typeof value === "string") {
    return (
      <div className="space-y-2">
        <label className="text-sm font-medium">{label}</label>
        <Select value={value} onValueChange={(next) => onChange(path, next)} disabled={isLocked}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {SITE_CONTENT_TYPES.filter((type) => type !== "category").map((type) => <SelectItem key={type} value={type}>{typeLabels[type]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (isRichText) {
    return <RichTextEditor label={label} value={valueString} disabled={isLocked} onChange={(next) => onChange(path, next)} />;
  }

  if (isImage) {
    return <ImageField label={label} value={valueString} path={path} disabled={isLocked} mediaAvailable={mediaAvailable} uploadingMedia={uploadingMedia} onChange={onChange} onUpload={onUpload} />;
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      {isLong ? (
        <Textarea value={valueString} onChange={(event) => onChange(path, event.target.value)} disabled={isLocked} rows={3} />
      ) : (
        <Input
          type={typeof value === "number" ? "number" : "text"}
          value={valueString}
          onChange={(event) => onChange(path, typeof value === "number" ? Number(event.target.value) : event.target.value)}
          disabled={isLocked}
        />
      )}
    </div>
  );
};

type ImageFieldProps = {
  label: string;
  value: string;
  path: PathPart[];
  disabled: boolean;
  mediaAvailable: boolean;
  uploadingMedia: boolean;
  onChange: (path: PathPart[], value: unknown) => void;
  onUpload: UploadHandler;
};

const ImageField = ({ label, value, path, disabled, mediaAvailable, uploadingMedia, onChange, onUpload }: ImageFieldProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedUrl = bundledImageChoices.some((choice) => choice.url === value) ? value : "custom-image";

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={selectedUrl} onValueChange={(next) => { if (next !== "custom-image") onChange(path, next); }} disabled={disabled}>
          <SelectTrigger className="min-w-0 flex-1"><SelectValue placeholder="Choose a site image" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="custom-image">Current image / custom URL</SelectItem>
            {bundledImageChoices.map((choice) => <SelectItem key={choice.url} value={choice.url}>{choice.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" disabled={!mediaAvailable || uploadingMedia || disabled} onClick={() => fileInputRef.current?.click()} className="shrink-0 gap-2">
          {uploadingMedia ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Upload
        </Button>
        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onUpload(file, path);
          event.currentTarget.value = "";
        }} aria-label={`Upload ${label}`} />
      </div>
      <Input value={value} onChange={(event) => onChange(path, event.target.value)} disabled={disabled} aria-label={`${label} path`} />
      {!mediaAvailable && <p className="text-xs text-muted-foreground">New photo uploads are waiting for visitor-visible image storage to be enabled.</p>}
      {value && <img src={value} alt="Selected content image" className="h-24 w-40 border border-border object-cover" />}
    </div>
  );
};

type RichTextEditorProps = {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

const RichTextEditor = ({ label, value, disabled, onChange }: RichTextEditorProps) => {
  const [preview, setPreview] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editorRef.current || preview) return;
    const safeValue = DOMPurify.sanitize(value);
    if (editorRef.current.innerHTML !== safeValue) editorRef.current.innerHTML = safeValue;
  }, [preview, value]);

  const runCommand = (command: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  return (
    <section className="space-y-2 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{label}</h3>
        <div className="flex items-center gap-1">
          {[["bold", "Bold"], ["italic", "Italic"], ["insertUnorderedList", "Bullet list"], ["formatBlock", "Heading"]].map(([command, text]) => (
            <Button key={command} type="button" size="sm" variant="outline" disabled={disabled || preview} title={text} onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand(command)} className="h-8 px-2 text-xs">
              {text}
            </Button>
          ))}
          <Button type="button" size="sm" variant={preview ? "secondary" : "ghost"} onClick={() => setPreview((current) => !current)} className="h-8">
            {preview ? "Edit" : "Preview"}
          </Button>
        </div>
      </div>
      {preview ? (
        <div className="prose prose-sm dark:prose-invert min-h-40 max-w-none border border-border p-4" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(value) }} />
      ) : (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={(event) => onChange(event.currentTarget.innerHTML)}
          aria-label={label}
          className="prose prose-sm dark:prose-invert min-h-40 max-w-none border border-input bg-background p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      )}
    </section>
  );
};

export default ContentManager;