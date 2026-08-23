"use client";

import { useState } from "react";
import { Zap, Loader2, Search, Download, ExternalLink, MapPin, AlertCircle } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

const WEBHOOK_URL =
  process.env.NEXT_PUBLIC_WEBHOOK_URL ??
  "https://n8n-kartik-hfaqabaagehkhfhe.malaysiawest-01.azurewebsites.net/webhook/linkedin-leads-scraper";
const REQUEST_TIMEOUT_MS = 3 * 60 * 1000;

type Lead = {
  // identity — n8n returns 'username'
  username?: string;
  publicIdentifier?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  fullName?: string;
  // LinkedIn URL
  linkedin_url?: string;
  linkedinUrl?: string;
  profileUrl?: string;
  profile_url?: string;
  // profile details — n8n returns 'title'
  title?: string;
  headline?: string;
  about?: string;
  summary?: string;
  addressWithoutCountry?: string;
  location?: string;
  city?: string;
};

type Status = "empty" | "loading" | "error" | "success";

function prettyName(lead: Lead) {
  if (lead.name) return lead.name;
  if (lead.fullName) return lead.fullName;
  if (lead.firstName || lead.lastName)
    return [lead.firstName, lead.lastName].filter(Boolean).join(" ");
  // Derive readable name from username or publicIdentifier slug
  const slug = lead.username ?? lead.publicIdentifier;
  if (!slug) return "Unknown";
  return slug
    .replace(/-?[0-9a-f]{4,}$/i, "")
    .split("-")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function leadUrl(lead: Lead) {
  const slug = lead.username ?? lead.publicIdentifier;
  return (
    lead.linkedin_url ??
    lead.linkedinUrl ??
    lead.profileUrl ??
    lead.profile_url ??
    (slug ? `https://www.linkedin.com/in/${slug}` : undefined)
  );
}

function toCsv(leads: Lead[]) {
  const head = ["name", "publicIdentifier", "headline", "location", "about", "linkedin_url"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = leads.map((l) =>
    [
      prettyName(l),
      l.publicIdentifier,
      l.headline,
      l.addressWithoutCountry,
      l.about,
      leadUrl(l),
    ]
      .map(esc)
      .join(","),
  );
  return [head.join(","), ...rows].join("\n");
}

export default function Page() {
  const [position, setPosition] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [noOfLeads, setNoOfLeads] = useState(10);
  const [status, setStatus] = useState<Status>("empty");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState("");

  async function runSearch() {
    setStatus("loading");
    setError("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position, city, country, no_of_leads: noOfLeads }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Search failed with status ${res.status}.`);
      const data = await res.json();
      console.log("[LeadFinder] Raw API response:", JSON.stringify(data, null, 2));
      if (!data || data.success === false) {
        throw new Error(data?.message ?? "The search returned no usable results.");
      }
      // Handle: { leads: [...] }  OR  [...] directly  OR  { data: [...] }
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.leads)
          ? data.leads
          : Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.results)
              ? data.results
              : [];
      setLeads(list);
      setStatus("success");
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      setError(
        aborted
          ? "The search took longer than 3 minutes and was cancelled. Try a smaller number of leads."
          : e instanceof Error
            ? e.message
            : "Something went wrong.",
      );
      setStatus("error");
    } finally {
      clearTimeout(timer);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runSearch();
  }

  function exportCsv() {
    const blob = new Blob([toCsv(leads)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leadfinder-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-surface)]"
      />

      <div className="relative">
        <header className="mx-auto flex max-w-6xl items-center justify-center px-6 pt-10">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[var(--shadow-glow)]">
              <Zap className="size-4" />
            </span>
            <span className="text-lg font-bold tracking-tight">LeadFinder</span>
          </div>
        </header>

        <section className="mx-auto max-w-3xl px-6 pt-16 pb-14 text-center">
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            Find LinkedIn Leads.
            <br />
            <span className="text-primary">Close More Deals.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-md text-base text-muted-foreground sm:text-lg">
            Search by role and location, and get qualified leads in minutes.
          </p>
        </section>

        <main className="mx-auto grid max-w-6xl gap-8 px-6 pb-20 lg:grid-cols-[340px_1fr]">
          <form
            onSubmit={onSubmit}
            className="h-fit space-y-5 rounded-2xl border border-border bg-card/80 p-6 shadow-[var(--shadow-soft)] backdrop-blur lg:sticky lg:top-8"
          >
            <div className="space-y-2">
              <Label htmlFor="position">Job title / role</Label>
              <Input
                id="position"
                required
                placeholder="Marketing Manager"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">City (optional)</Label>
              <Input
                id="city"
                placeholder="London"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                required
                placeholder="United Kingdom"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="count">Number of leads</Label>
              <Input
                id="count"
                type="number"
                min={1}
                max={50}
                value={noOfLeads}
                onChange={(e) => setNoOfLeads(Number(e.target.value))}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={status === "loading"}>
              {status === "loading" ? <Loader2 className="animate-spin" /> : <Search />}
              Find Leads
            </Button>
          </form>

          <section className="min-h-[420px]">
            {status === "empty" && <EmptyState />}
            {status === "loading" && <LoadingState />}
            {status === "error" && <ErrorState message={error} onRetry={() => void runSearch()} />}
            {status === "success" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold tracking-tight">
                    {leads.length} {leads.length === 1 ? "lead" : "leads"} found
                  </h2>
                  {leads.length > 0 && (
                    <Button variant="outline" onClick={exportCsv}>
                      <Download /> Export as CSV
                    </Button>
                  )}
                </div>
                {leads.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                    No leads matched that search. Try a broader role or country.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {leads.map((lead, i) => (
                      <LeadCard key={`${lead.publicIdentifier ?? "lead"}-${i}`} lead={lead} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const [open, setOpen] = useState(false);
  const about = lead.about ?? "";
  const isLong = about.length > 150;
  const url = leadUrl(lead);

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
          {prettyName(lead).charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{prettyName(lead)}</h3>
          <p className="text-sm text-muted-foreground">{lead.title ?? lead.headline ?? "\u2014"}</p>
        </div>
      </div>
      {lead.addressWithoutCountry && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" /> {lead.addressWithoutCountry}
        </p>
      )}
      {about && (
        <p className="text-sm leading-relaxed text-foreground/80">
          {open || !isLong ? about : `${about.slice(0, 150).trimEnd()}…`}{" "}
          {isLong && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="cursor-pointer font-medium text-primary hover:underline"
            >
              {open ? "show less" : "show more"}
            </button>
          )}
        </p>
      )}
      <div className="mt-auto pt-1">
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold transition-colors hover:bg-accent [&_svg]:size-4"
          >
            View on LinkedIn <ExternalLink />
          </a>
        ) : (
          <span className="inline-flex h-9 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold opacity-40 [&_svg]:size-4">
            No LinkedIn URL
          </span>
        )}
      </div>
    </article>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/60 p-14 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Search className="size-7" />
      </span>
      <h2 className="text-xl font-bold tracking-tight">Ready to find your next leads</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Enter a job title and country on the left, then hit Find Leads. Results appear here as cards
        you can browse and export.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-border/70 bg-card p-14 text-center shadow-[var(--shadow-soft)]">
      <Loader2 className="size-9 animate-spin text-primary" />
      <p className="max-w-sm text-sm font-medium text-muted-foreground">
        Searching LinkedIn — this can take up to a couple of minutes.
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/30 bg-card p-14 text-center shadow-[var(--shadow-soft)]">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" />
      </span>
      <h2 className="text-lg font-bold tracking-tight">Search failed</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
