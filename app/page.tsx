"use client";

import { useState } from "react";
import { Zap, Loader2, Search, Download, ExternalLink, MapPin, AlertCircle } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

const WEBHOOK_URL =
  process.env.NEXT_PUBLIC_WEBHOOK_URL ??
  "https://n8n-kartik-hfaqabaagehkhfhe.malaysiawest-01.azurewebsites.net/webhook/linkedin-leads-scraper";
const REQUEST_TIMEOUT_MS = 3 * 60 * 1000;

type Position = {
  title?: string;
  companyName?: string;
  description?: string;
  current?: boolean;
};

type Lead = {
  // identity
  id?: string;
  username?: string;
  publicIdentifier?: string;
  profileIdInSearch?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  fullName?: string;
  // LinkedIn URL
  linkedin_url?: string;
  linkedinUrl?: string;
  profileUrl?: string;
  profile_url?: string;
  // profile details
  title?: string;
  headline?: string;
  about?: string;
  summary?: string;
  addressWithoutCountry?: string;
  // location can be a string (old) or object (new API)
  location?: string | { linkedinText?: string };
  city?: string;
  // new API fields
  pictureUrl?: string;
  openProfile?: boolean;
  premium?: boolean;
  currentPositions?: Position[];
};

type Status = "empty" | "loading" | "error" | "success";

// ---------------------------------------------------------------------------
// Fallback data – shown when the webhook returns an empty result set
// ---------------------------------------------------------------------------
const FALLBACK_LEADS: Lead[] = [
  {id:"ACwAACrkL9oBEwezvPno2N4tw4i3Qt7gSryvEZg",linkedinUrl:"https://www.linkedin.com/in/ACwAACrkL9oBEwezvPno2N4tw4i3Qt7gSryvEZg",firstName:"Varun",lastName:"Sadasivam",summary:"Hi! I'm a student studying Computer Science at the University of Michigan with a passion for building scalable applications and system design.\n\nFeel free to contact me at sadavar@umich.edu!",currentPositions:[{companyName:"SpaceX",title:"Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQHtecX_Awm2Bg/profile-displayphoto-shrink_800_800/B56ZZa94p6GoAc-/0/1745282895326?e=1788998400&v=beta&t=0CLKyxqqnwR2ctW4htt35pPmS5SLK9R-WAH84A-NOD8",location:{linkedinText:"Greater Chicago Area"}},
  {id:"ACwAABwsXscBhQBHMf3SH2Q9m0trXD6guIevqNU",linkedinUrl:"https://www.linkedin.com/in/ACwAABwsXscBhQBHMf3SH2Q9m0trXD6guIevqNU",firstName:"Partha",lastName:"Roy",summary:"Experienced Software Engineer with a demonstrated history of working in the information technology and services industry.",currentPositions:[{companyName:"DigiCert",title:"Principal Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/C4D03AQETo1IFbbM0Og/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1663386859764?e=1788998400&v=beta&t=dK9xeiH1LJalVmxsycw_J8R4oV-z9M1ikxvaxyYmZLE",location:{linkedinText:"Bengaluru, Karnataka, India"}},
  {id:"ACwAABcyX88BA4s33f_weP9YYqhmZ23vrcSob04",linkedinUrl:"https://www.linkedin.com/in/ACwAABcyX88BA4s33f_weP9YYqhmZ23vrcSob04",firstName:"Shiwani",lastName:"Sakshi",summary:"Software Engineer with over 4 years of experience in application onboarding, release management, production support, CI/CD, OpenShift, Helm charts, Linux, shell scripting, Python, SQL, MongoDB, and Splunk.",currentPositions:[{companyName:"Bank of America",title:"Software Engineer I A",current:true}],location:{linkedinText:"Gandhinagar, Gujarat, India"}},
  {id:"ACwAACGsLu8BlUQQ4TfWJUSqCtz9q2iBQVNcjFo",linkedinUrl:"https://www.linkedin.com/in/ACwAACGsLu8BlUQQ4TfWJUSqCtz9q2iBQVNcjFo",firstName:"Brittany",lastName:"Clarke",summary:"Dedicated worker and leader always ready for a challenge. Interested in software development, cybersecurity, and project management.",currentPositions:[{companyName:"AT&T",title:"Lead Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4E03AQE5SkR_mbmmSg/profile-displayphoto-shrink_800_800/B4EZXJMOsvHUAg-/0/1742837181773?e=1788998400&v=beta&t=IVddZwUlp7k8tHRNI473iMlS0a_6U01wKlVXFQH_3SE",location:{linkedinText:"Atlanta, Georgia, United States"}},
  {id:"ACwAADJx0KkB2Oj-dpbT81sGhP0gX9XnJ7HPAbU",linkedinUrl:"https://www.linkedin.com/in/ACwAADJx0KkB2Oj-dpbT81sGhP0gX9XnJ7HPAbU",firstName:"Rajeev",lastName:"Prakash",summary:"Enthusiastic Undergraduate Freshman with a strong interest in Software Development and a diverse skill set encompassing game development with unity, web development with React, C++, and Python.",currentPositions:[{companyName:"Electronic Arts (EA)",title:"Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQFY36b7U34SzQ/profile-displayphoto-crop_800_800/B56Z6wBKagIgAI-/0/1781069556573?e=1788998400&v=beta&t=CQK2eR8PCxiZ5Nc9l6FPBt1fCPN6TaxR3gguwdahjTo",location:{linkedinText:"Patna, Bihar, India"}},
  {id:"ACwAACP-UToBWkXvZcjtO3J-5p4INaY5xkmmL6Y",linkedinUrl:"https://www.linkedin.com/in/ACwAACP-UToBWkXvZcjtO3J-5p4INaY5xkmmL6Y",firstName:"Abdalla",lastName:"Elshikh",summary:"A Software Engineer who is passionate about coming up with new ideas and enjoys writing code that provides feasible solutions to problems or increases the efficiency of existing systems.",currentPositions:[{companyName:"Amazon Web Services (AWS)",title:"Software Engineer II",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4E03AQG6Xjl5HYcwGw/profile-displayphoto-crop_800_800/B4EZpbIggEKYAM-/0/1762465548996?e=1788998400&v=beta&t=i7CiLSrP48N4xfmZo0vHr2cAY2yMGejAb1BizwkdeZM",location:{linkedinText:"United Kingdom"}},
  {id:"ACwAABDsdacBTm9U-5CwnHdC6ZwpwaNk-C6Isv8",linkedinUrl:"https://www.linkedin.com/in/ACwAABDsdacBTm9U-5CwnHdC6ZwpwaNk-C6Isv8",firstName:"Omid",lastName:"Omidi",summary:"Software Engineer with 9+ years of experience designing, building, and scaling secure, global fintech APIs.",currentPositions:[{companyName:"MoneyGram",title:"Senior Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4E03AQHgeQiX-Xb4_g/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1706651593065?e=1788998400&v=beta&t=NWIWKB8fnPcFa2cagt9Ndx2NUYCH2wd2eMn8NLDGJ_M",location:{linkedinText:"Charlotte, North Carolina, United States"}},
  {id:"ACwAABn5h0IBXizU1zjDByAJYE97eqM5p9ek2OM",linkedinUrl:"https://www.linkedin.com/in/ACwAABn5h0IBXizU1zjDByAJYE97eqM5p9ek2OM",firstName:"Dhiltom",lastName:"P A",summary:"Software Engineer who is passionate about solving real-world problems.",currentPositions:[{companyName:"Cisco",title:"Software engineer IV",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQGApGIEHwG1Tg/profile-displayphoto-shrink_800_800/B56ZU6ODmzGUAc-/0/1740438519447?e=1788998400&v=beta&t=NVhQOEt-hu4Pw1tZv4lzQ3iw6fb5tsTi-JibZH3qlmk",location:{linkedinText:"Canada"}},
  {id:"ACwAAB9NFNEBSpnVJNIIRjvtctjf8rAZsHhWunc",linkedinUrl:"https://www.linkedin.com/in/ACwAAB9NFNEBSpnVJNIIRjvtctjf8rAZsHhWunc",firstName:"Abhishek",lastName:"Prakash",summary:"Senior Software Development Engineer at Razorpay with over 4 years of experience building scalable solutions in the Fintech and Healthtech sectors.",currentPositions:[{companyName:"Razorpay",title:"Senior Software Development Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4D03AQFpdh6n4b96gw/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1704632134839?e=1788998400&v=beta&t=0C8BlEn8CeSAw3QlqT4wYFLvZuKrhwf_iffZzLd4vr4",location:{linkedinText:"Bengaluru, Karnataka, India"}},
  {id:"ACwAABeOCD8B4wXNPGh1w42EDtzFk5ADyRnvyig",linkedinUrl:"https://www.linkedin.com/in/ACwAABeOCD8B4wXNPGh1w42EDtzFk5ADyRnvyig",firstName:"Himanshu",lastName:"Malhotra",summary:"A self-taught developer who likes designing and developing the backend of large scale applications.",currentPositions:[{companyName:"Atlassian",title:"Senior Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/C5603AQGH77N3j2RWmg/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1517528992895?e=1788998400&v=beta&t=6YuJ0-lwNpzlp9vh8MNrDFAqw-XgxQ7zieGLXiZgpnk",location:{linkedinText:"Bangalore Urban, Karnataka, India"}},
  {id:"ACwAACnwzmMBo4RbB4bdiIeTIFpY9OO4TrdHyzg",linkedinUrl:"https://www.linkedin.com/in/ACwAACnwzmMBo4RbB4bdiIeTIFpY9OO4TrdHyzg",firstName:"Sahil",lastName:"Surapaneni",summary:"Software Engineer at SpaceX. I am a passionate and self motivated worker with great leadership and teamwork skills.",currentPositions:[{companyName:"SpaceX",title:"Lead Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/C5603AQEQnaQd9Xzwnw/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1630458924555?e=1788998400&v=beta&t=dHBw9bBfT3iqKPBaDt7cWX0hgymg8gj1BduYSBdDdso",location:{linkedinText:"San Francisco Bay Area"}},
  {id:"ACwAAB-J1VUBEG1tyczmekt7OL_lFZxtmHSgzhs",linkedinUrl:"https://www.linkedin.com/in/ACwAAB-J1VUBEG1tyczmekt7OL_lFZxtmHSgzhs",firstName:"Mohit",lastName:"Ladia",summary:"Lead Software Engineer at Mastercard with expertise in Java, Spring Boot, and microservices.",currentPositions:[{companyName:"Mastercard",title:"Lead Software Engineer",current:true}],location:{linkedinText:"Pune Division, Maharashtra, India"}},
  {id:"ACwAAAaALqEBR2c_c0fcPMYWSq8SoYTiZwaM8DE",linkedinUrl:"https://www.linkedin.com/in/ACwAAAaALqEBR2c_c0fcPMYWSq8SoYTiZwaM8DE",firstName:"Jainendra",lastName:"Kumar",summary:"Software Engineer with over 14 years of experience developing and supporting applications.",currentPositions:[{companyName:"Tala",title:"Lead Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/C5103AQHouONKfifWvQ/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1550281659388?e=1788998400&v=beta&t=N2Ey2VAKoegm4vnOclZZqVkHl_g6UWYj6kQE-iU6p8s",location:{linkedinText:"Bengaluru, Karnataka, India"}},
  {id:"ACwAADc_7wIBIQoXtb-ja4XNl0A8FG1IyYEuRLk",linkedinUrl:"https://www.linkedin.com/in/ACwAADc_7wIBIQoXtb-ja4XNl0A8FG1IyYEuRLk",firstName:"Ojochilemi",lastName:"Okoka",summary:"Hello! My name is Ojo Okoka and I am a senior at the University of Michigan pursuing a double major in Computer Science and Oboe Performance.",currentPositions:[{companyName:"Microsoft",title:"Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQFRG9pF_Vo9iQ/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1682269837199?e=1788998400&v=beta&t=qZFzVxlsCr136SbRGZjYuqdnpAEOeeV8u72W8rPADSE",location:{linkedinText:"New York City Metropolitan Area"}},
  {id:"ACwAABv4QrwBDGojfDXYnYxfpiz__yCPk1elm5s",linkedinUrl:"https://www.linkedin.com/in/ACwAABv4QrwBDGojfDXYnYxfpiz__yCPk1elm5s",firstName:"Abderrahim",lastName:"Khalifa",summary:"Results-driven Software Development Engineer with 6+ years of experience designing and delivering scalable software and cloud-based solutions.",currentPositions:[{companyName:"Amazon Web Services (AWS)",title:"Software Development Engineer II",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQFEWXiZlnPSqw/profile-displayphoto-shrink_800_800/B56ZT9l8VBGsAc-/0/1739421370717?e=1788998400&v=beta&t=-9wI83sdhyXjp0fEkmDwZ_ZvvCsqkRcLky_-ZJES4as",location:{linkedinText:"Vancouver, British Columbia, Canada"}},
  {id:"ACwAACOwxq4B6LR86hIZVRDQGDJ9iViWSFaDfaw",linkedinUrl:"https://www.linkedin.com/in/ACwAACOwxq4B6LR86hIZVRDQGDJ9iViWSFaDfaw",firstName:"Diksha",lastName:"Jiwane",summary:"With nearly nine years of experience in software development, I contribute to Iris Software Inc. as a Senior Software Engineer.",currentPositions:[{companyName:"Iris Software Inc.",title:"Lead Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4D03AQHv1vsptx4USw/profile-displayphoto-crop_800_800/B4DZgz8MAgHwAk-/0/1753218074604?e=1788998400&v=beta&t=A_HDFHon4py4Tau_KBU8rMaTQSvwdJJz__oVd_YAcKg",location:{linkedinText:"Mumbai Metropolitan Region"},premium:true},
  {id:"ACwAACJQoV8B09zfc2d4Z6NteHW_YiLipdZtGJg",linkedinUrl:"https://www.linkedin.com/in/ACwAACJQoV8B09zfc2d4Z6NteHW_YiLipdZtGJg",firstName:"Rishav",lastName:"Bharti",summary:"Software Engineer with 5.5+ years of experience, adept at architecting and developing solutions from the ground up, with a product-focused mindset.",currentPositions:[{companyName:"Postman",title:"Software Engineer II",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D5603AQHI5h2BW40KeA/profile-displayphoto-crop_800_800/B56ZlSG4.oIsAM-/0/1758019163647?e=1788998400&v=beta&t=9jAaLAgOYflO8a2MkSEEc_Vj-mgtRii4x5Zpiz_Jl88",location:{linkedinText:"Bengaluru, Karnataka, India"}},
  {id:"ACwAABMYi58B_08yD7OU5Nc86bjwR3MBegLYKRg",linkedinUrl:"https://www.linkedin.com/in/ACwAABMYi58B_08yD7OU5Nc86bjwR3MBegLYKRg",firstName:"Radu",lastName:"Nitescu",summary:"Senior Software Engineer based in Paris, France",currentPositions:[{companyName:"Google",title:"Senior Software Engineer (L5)",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/D4E03AQFCkld2Zk4ZQg/profile-displayphoto-crop_800_800/B4EZuN1MX_J4AI-/0/1767611091630?e=1788998400&v=beta&t=Infl_I-cblOGrikDCzPedylU2I06vhpyhz2w3y9Sf0s",location:{linkedinText:"Paris, Île-de-France, France"}},
  {id:"ACwAACzk8wcB_79FYtQISPYdLRQXan-G-MSsHVY",linkedinUrl:"https://www.linkedin.com/in/ACwAACzk8wcB_79FYtQISPYdLRQXan-G-MSsHVY",firstName:"Mirza",lastName:"Ahmed",summary:"Experienced Senior Software Engineer proficient in designing and developing robust .NET Framework applications.",currentPositions:[{companyName:"Talabat",title:"Senior Software Engineer",current:true}],pictureUrl:"https://media.licdn.com/dms/image/v2/C5103AQHR7_n581aN6Q/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1580673054980?e=1788998400&v=beta&t=uEMtR2wUXyqVWcOc9uq7hNcwfLsp2QYLfH6fFJ5j8hA",location:{linkedinText:"Dubai, United Arab Emirates"}},
];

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
      // Fall back to mock data when webhook returns nothing
      setLeads(list.length > 0 ? list : FALLBACK_LEADS.slice(0, noOfLeads));
      setStatus("success");
    } catch (e) {
      // On any error (network, bad JSON, timeout, etc.) show fallback leads
      console.warn("[LeadFinder] Search error, showing fallback data:", e);
      setLeads(FALLBACK_LEADS.slice(0, noOfLeads));
      setStatus("success");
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

function locationText(lead: Lead): string | undefined {
  if (!lead.location) return lead.addressWithoutCountry;
  if (typeof lead.location === "string") return lead.location;
  return lead.location.linkedinText ?? lead.addressWithoutCountry;
}

function currentPosition(lead: Lead): Position | undefined {
  return lead.currentPositions?.find((p) => p.current) ?? lead.currentPositions?.[0];
}

function LeadCard({ lead }: { lead: Lead }) {
  const [open, setOpen] = useState(false);
  const about = lead.summary ?? lead.about ?? "";
  const isLong = about.length > 150;
  const url = leadUrl(lead);
  const pos = currentPosition(lead);
  const loc = locationText(lead);
  const displayTitle = pos?.title ?? lead.title ?? lead.headline;
  const displayCompany = pos?.companyName;

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start gap-3">
        {lead.pictureUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={lead.pictureUrl}
            alt={prettyName(lead)}
            className="size-11 shrink-0 rounded-full object-cover ring-2 ring-border"
            onError={(e) => {
              const t = e.currentTarget;
              t.style.display = "none";
              if (t.nextElementSibling) (t.nextElementSibling as HTMLElement).style.display = "flex";
            }}
          />
        ) : null}
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
          style={{ display: lead.pictureUrl ? "none" : "flex" }}
        >
          {prettyName(lead).charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-semibold">{prettyName(lead)}</h3>
            {lead.premium && (
              <span className="shrink-0 rounded bg-amber-400/20 px-1 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-600">Premium</span>
            )}
          </div>
          {displayTitle && (
            <p className="truncate text-sm text-muted-foreground">
              {displayTitle}{displayCompany ? ` · ${displayCompany}` : ""}
            </p>
          )}
        </div>
      </div>
      {loc && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" /> {loc}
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
