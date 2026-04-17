"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import {
    MapPin, Clock, ExternalLink, Briefcase, DollarSign,
    Building2, Search, Loader2, Globe, GraduationCap, LayoutGrid,
} from "lucide-react";
import { COUNTRIES_CITIES, COUNTRY_LIST } from "@/lib/countries-cities";

/* ─────────────────────────── constants ─────────────────────────── */

const TYPE_STYLES = {
    INTERN:    { label: "Internship",  class: "bg-purple-100 text-purple-800 border-purple-200" },
    FULLTIME:  { label: "Full-time",   class: "bg-green-100 text-green-800 border-green-200" },
    PARTTIME:  { label: "Part-time",   class: "bg-blue-100 text-blue-800 border-blue-200" },
    CONTRACTOR:{ label: "Contract",    class: "bg-orange-100 text-orange-800 border-orange-200" },
};

const JOB_TYPE_OPTIONS = [
    { value: "",           label: "All Jobs",    icon: LayoutGrid },
    { value: "internship", label: "Internships", icon: GraduationCap },
    { value: "fulltime",   label: "Full Time",   icon: Briefcase },
];

/* ─────────────────────────── helpers ─────────────────────────── */

function timeAgo(dateStr) {
    if (!dateStr) return null;
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

/* ─────────────────────────── JobCard ─────────────────────────── */

function JobCard({ job, onApply }) {
    const type = TYPE_STYLES[job.job_employment_type] || {
        label: job.job_employment_type || "Job",
        class: "bg-gray-100 text-gray-700 border-gray-200",
    };

    const location = job.job_is_remote
        ? "Remote"
        : [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", ") ||
          "Location not specified";

    const isRecent =
        job.job_posted_at_datetime_utc &&
        Date.now() - new Date(job.job_posted_at_datetime_utc).getTime() < 2 * 86_400_000;

    const salary = (() => {
        if (!job.job_min_salary && !job.job_max_salary) return null;
        const cur = job.job_salary_currency || "$";
        const period = job.job_salary_period ? `/${job.job_salary_period.toLowerCase()}` : "";
        if (job.job_min_salary && job.job_max_salary) {
            return `${cur}${Math.round(job.job_min_salary / 1000)}k–${Math.round(job.job_max_salary / 1000)}k${period}`;
        }
        return `${cur}${Math.round((job.job_min_salary || job.job_max_salary) / 1000)}k+${period}`;
    })();

    return (
        <Card className="group border border-border hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 bg-card h-full flex flex-col">
            <CardContent className="p-5 flex flex-col h-full gap-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="flex-shrink-0 w-12 h-12 rounded-xl border border-border bg-muted flex items-center justify-center overflow-hidden">
                            {job.employer_logo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={job.employer_logo}
                                    alt={job.employer_name}
                                    className="w-full h-full object-contain"
                                    onError={(e) => { e.target.style.display = "none"; }}
                                />
                            ) : (
                                <Building2 className="w-6 h-6 text-muted-foreground" />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                                {job.job_title}
                            </h3>
                            <p className="text-muted-foreground text-[11px] mt-0.5 truncate">{job.employer_name}</p>
                        </div>
                    </div>

                    {isRecent && (
                        <div className="flex-shrink-0 pt-1">
                            <span className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" title="Recently Posted" />
                            </span>
                        </div>
                    )}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className={`text-xs px-2 py-0.5 ${type.class}`}>
                        <Briefcase className="w-3 h-3 mr-1" />
                        {type.label}
                    </Badge>
                    <Badge variant="outline" className="text-xs px-2 py-0.5 text-muted-foreground">
                        <MapPin className="w-3 h-3 mr-1" />
                        {location}
                    </Badge>
                    {salary && (
                        <Badge variant="outline" className="text-xs px-2 py-0.5 bg-emerald-500 text-white border-none font-semibold">
                            <DollarSign className="w-3 h-3 mr-1" />
                            {salary}
                        </Badge>
                    )}
                </div>

                {/* Description */}
                {job.job_description && (
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 flex-grow">
                        {job.job_description}
                    </p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/50">
                    {job.job_posted_at_datetime_utc && (
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {timeAgo(job.job_posted_at_datetime_utc)}
                        </span>
                    )}
                    <div className="flex gap-2 ml-auto">
                        {job.job_apply_link && (
                            <Button
                                variant="ghost" size="sm"
                                className="h-7 text-xs text-muted-foreground hover:text-primary"
                                onClick={() => window.open(job.job_apply_link, "_blank")}
                            >
                                <ExternalLink className="w-3 h-3 mr-1" /> View
                            </Button>
                        )}
                        <Button
                            size="sm"
                            className="h-7 text-xs bg-primary hover:bg-primary/90"
                            onClick={() => onApply(job)}
                        >
                            Quick Apply
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

/* ─────────────────────────── Main Component ─────────────────────────── */

export default function JobListing({ jobs, resumes, user }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    // Local search (client-side only)
    const [search, setSearch] = useState("");

    // Server-side filter state (synced to URL)
    const [country, setCountry]     = useState(searchParams.get("country") || "");
    const [city, setCity]           = useState(searchParams.get("city") || "");
    const [roleFilter, setRoleFilter] = useState(searchParams.get("role") || "");
    const [jobType, setJobType]     = useState(searchParams.get("jobType") || "");

    // Derive cities list from selected country
    const cities = country ? (COUNTRIES_CITIES[country] || []) : [];

    /* ── handlers ── */

    const handleJobTypeSelect = (type) => {
        setJobType(type);
        // Immediately push to URL so page heading re-renders
        const params = new URLSearchParams(searchParams);
        if (type) params.set("jobType", type);
        else params.delete("jobType");
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    const handleFilterUpdate = () => {
        const params = new URLSearchParams();
        if (country) params.set("country", country);
        if (city) params.set("city", city);
        if (roleFilter) params.set("role", roleFilter);
        if (jobType) params.set("jobType", jobType);

        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    const clearFilters = () => {
        setCountry("");
        setCity("");
        setRoleFilter("");
        setJobType("");
        setSearch("");
        startTransition(() => {
            router.push(pathname);
        });
    };

    const handleApply = (job) => {
        if (job.job_apply_link) window.open(job.job_apply_link, "_blank");
    };

    /* ── client-side filter (job type + text search) ── */

    const filtered = jobs.filter((job) => {
        // Job type filter
        if (jobType === "internship" && job.job_employment_type !== "INTERN") return false;
        if (jobType === "fulltime"   && job.job_employment_type !== "FULLTIME") return false;

        // Local text search
        if (search.trim()) {
            const q = search.toLowerCase();
            return (
                (job.job_title      || "").toLowerCase().includes(q) ||
                (job.employer_name  || "").toLowerCase().includes(q) ||
                (job.job_city       || "").toLowerCase().includes(q)
            );
        }
        return true;
    });

    const hasActiveFilters =
        searchParams.get("country") ||
        searchParams.get("city") ||
        searchParams.get("role") ||
        searchParams.get("jobType");

    /* ── render ── */

    return (
        <div className="space-y-5">

            {/* ── Job Type Toggle ── */}
            <div className="flex gap-2 flex-wrap">
                {JOB_TYPE_OPTIONS.map(({ value, label, icon: Icon }) => (
                    <Button
                        key={value}
                        size="sm"
                        variant={jobType === value ? "default" : "outline"}
                        className={`gap-1.5 ${jobType === value ? "" : "text-muted-foreground"}`}
                        onClick={() => handleJobTypeSelect(value)}
                        disabled={isPending}
                    >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                    </Button>
                ))}
            </div>

            {/* ── Filter Bar ── */}
            <div className="flex flex-col md:flex-row gap-3">
                {/* Local text search */}
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input
                        className="pl-9 bg-card"
                        placeholder="Local search: title, company..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {/* Location + Role filters */}
                <div className="flex gap-2 flex-wrap sm:flex-nowrap">

                    {/* Country dropdown */}
                    <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
                        <Select
                            value={country}
                            onValueChange={(val) => {
                                setCountry(val);
                                setCity(""); // reset city when country changes
                            }}
                        >
                            <SelectTrigger className="pl-9 w-44 bg-card">
                                <SelectValue placeholder="Country" />
                            </SelectTrigger>
                            <SelectContent className="max-h-64 overflow-y-auto">
                                {COUNTRY_LIST.map((c) => (
                                    <SelectItem key={c} value={c}>{c}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* City dropdown — auto-populates based on country */}
                    <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
                        <Select
                            value={city}
                            onValueChange={setCity}
                            disabled={!country || cities.length === 0}
                        >
                            <SelectTrigger className="pl-9 w-44 bg-card">
                                <SelectValue placeholder={country ? "City" : "Select country"} />
                            </SelectTrigger>
                            <SelectContent className="max-h-64 overflow-y-auto">
                                {cities.map((c) => (
                                    <SelectItem key={c} value={c}>{c}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Role input */}
                    <div className="relative flex-1 min-w-32">
                        <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        <Input
                            className="pl-9 bg-card"
                            placeholder="Role..."
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleFilterUpdate()}
                        />
                    </div>

                    {/* Action buttons */}
                    <Button
                        onClick={handleFilterUpdate}
                        className="bg-orange-500 hover:bg-orange-600 text-white shrink-0"
                        disabled={isPending}
                    >
                        {isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
                        Filter
                    </Button>

                    {hasActiveFilters && (
                        <Button
                            onClick={clearFilters}
                            variant="ghost"
                            className="text-muted-foreground hover:text-destructive shrink-0"
                            disabled={isPending}
                        >
                            Clear
                        </Button>
                    )}
                </div>
            </div>

            {/* ── Job Grid ── */}
            <div className={`transition-opacity duration-200 ${isPending ? "opacity-50 pointer-events-none" : "opacity-100"}`}>
                {filtered.length > 0 ? (
                    <>
                        <p className="text-xs text-muted-foreground mb-4">{filtered.length} opportunities found</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filtered.map((job) => (
                                <JobCard key={job.job_id} job={job} onApply={handleApply} />
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="text-center py-16 space-y-3">
                        {isPending ? (
                            <>
                                <Loader2 className="w-12 h-12 text-primary/50 animate-spin mx-auto" />
                                <p className="text-muted-foreground font-medium">Fetching jobs…</p>
                            </>
                        ) : (
                            <>
                                <Briefcase className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                                <p className="text-muted-foreground font-medium">
                                    {search ? "No jobs match your search." : "No jobs found for these filters."}
                                </p>
                                <p className="text-sm text-muted-foreground/70">
                                    Try adjusting your filters or updating your profile.
                                </p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
