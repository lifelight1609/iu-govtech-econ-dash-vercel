"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Filter,
  Landmark,
  LayoutDashboard,
  MapPinned,
  ShieldAlert,
  Sparkles,
  Table2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  censusRows,
  chartMetrics,
  changeSince,
  formatValue,
  getFirstRow,
  getLatestRow,
  getMetricDefinition,
  getRowForYear,
  nations,
  rawPercentFields,
  years,
} from "@/lib/census";
import { buildComparisonLines } from "@/lib/swot";
import tribalDetailsData from "@/data/tribal-details.json";
import TribalLocationMap from "./tribal-location-map";
import AgbioDashboard from "./agbio-dashboard";

type ComparisonKind = "currency" | "percent" | "compact";

const tribalDetails = tribalDetailsData as Record<string, { description: string }>;

const chartPalette = ["#2563eb", "#0f766e", "#7c3aed", "#ea580c", "#db2777", "#16a34a", "#0891b2"];
const AGBIO_VIEW = "Indiana Agbioscience";

function metricValue(row: Record<string, string | number>, key: string) {
  return Number(row[key] ?? 0);
}

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.08)] ${className}`}>{children}</section>;
}

function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "blue" | "green" | "amber" | "rose" | "violet" }) {
  const toneClass = {
    slate: "border-slate-200 bg-slate-50 text-slate-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    violet: "border-violet-200 bg-violet-50 text-violet-700",
  }[tone];

  return <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${toneClass}`}>{children}</span>;
}

function SectionTitle({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-slate-900">
          {icon}
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        </div>
        {subtitle ? <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p> : null}
      </div>
    </div>
  );
}

function MetricCard({ label, value, detail, accent }: { label: string; value: string; detail: string; accent?: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm">
      <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold text-slate-900">{value}</p>
        {accent ? <span className="text-xs font-medium text-slate-500">{accent}</span> : null}
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
    </div>
  );
}

function normalizeTo100(value: number, min: number, max: number, invert = false) {
  if (!Number.isFinite(value)) return 50;
  if (max === min) return 50;
  const raw = ((value - min) / (max - min)) * 100;
  const clamped = Math.max(0, Math.min(100, raw));
  return invert ? 100 - clamped : clamped;
}

function metricScore(rows: Record<string, string | number>[], key: string, value: number, invert = false) {
  const values = rows.map((row) => metricValue(row, key)).filter((n) => Number.isFinite(n));
  if (!values.length) return 50;
  return normalizeTo100(value, Math.min(...values), Math.max(...values), invert);
}

function formatDelta(delta: number, kind: string) {
  if (kind === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.abs(delta));
  }
  if (kind === "compact") {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(delta));
  }
  return `${Math.abs(delta).toFixed(1)}${kind === "percent" ? " pts" : ""}`;
}



type ComparisonMetric = {
  key: string;
  label: string;
  kind: ComparisonKind;
  inverse?: boolean;
};

const comparisonMetrics: ComparisonMetric[] = [
  { key: "Median Household Income", label: "Income", kind: "currency" },
  { key: "Unemployment Rate (%)", label: "Unemployment", kind: "percent", inverse: true },
  { key: "Poverty Rate (%)", label: "Poverty", kind: "percent", inverse: true },
  { key: "Bachelor's (%)", label: "Bachelor's attainment", kind: "percent" },
  { key: "Broadband (%)", label: "Broadband access", kind: "percent" },
  { key: "Housing Cost Burden (%)", label: "Housing burden", kind: "percent", inverse: true },
];

function joinLabels(values: string[]) {
  if (values.length === 0) return "";
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function formatComparisonDelta(delta: number, kind: ComparisonKind) {
  if (kind === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.abs(delta));
  }
  if (kind === "compact") {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(delta));
  }
  return `${Math.abs(delta).toFixed(1)} pts`;
}

function buildNationComparison(leftName: string, rightName: string, year: number) {
  const leftRow = getRowForYear(leftName, year) ?? getLatestRow(leftName);
  const rightRow = getRowForYear(rightName, year) ?? getLatestRow(rightName);

  if (!leftRow || !rightRow) return null;

  const metrics = comparisonMetrics.map((metric) => {
    const leftValue = metricValue(leftRow, metric.key);
    const rightValue = metricValue(rightRow, metric.key);
    const leader =
      leftValue === rightValue
        ? "tie"
        : metric.inverse
          ? leftValue < rightValue
            ? leftName
            : rightName
          : leftValue > rightValue
            ? leftName
            : rightName;

    return {
      ...metric,
      leftValue,
      rightValue,
      leader,
      delta: rightValue - leftValue,
    };
  });

  const leftWins = metrics.filter((metric) => metric.leader === leftName).length;
  const rightWins = metrics.filter((metric) => metric.leader === rightName).length;
  const ties = metrics.length - leftWins - rightWins;

  const leftStrengths = metrics.filter((metric) => metric.leader === leftName).map((metric) => metric.label.toLowerCase());
  const rightStrengths = metrics.filter((metric) => metric.leader === rightName).map((metric) => metric.label.toLowerCase());

  const biggestGap = metrics
    .map((metric) => {
      const scale = Math.max(1, Math.abs(metric.leftValue), Math.abs(metric.rightValue));
      return { ...metric, gapShare: Math.abs(metric.delta) / scale };
    })
    .sort((a, b) => b.gapShare - a.gapShare)[0];

  const leadingNation = leftWins === rightWins ? null : leftWins > rightWins ? leftName : rightName;

  const summary = [
    leadingNation
      ? `${leadingNation} leads on ${Math.max(leftWins, rightWins)} of ${metrics.length} benchmark indicators for ${year}.`
      : `The comparison is balanced: ${leftName} leads on ${leftWins}, ${rightName} leads on ${rightWins}, and ${ties} indicator(s) are tied for ${year}.`,
    leftStrengths.length
      ? `${leftName} is strongest in ${joinLabels(leftStrengths.slice(0, 2))}.`
      : `${leftName} does not lead any of the selected benchmark indicators.`,
    rightStrengths.length
      ? `${rightName} is strongest in ${joinLabels(rightStrengths.slice(0, 2))}.`
      : `${rightName} does not lead any of the selected benchmark indicators.`,
    biggestGap
      ? `${biggestGap.label} shows the widest relative gap, with ${biggestGap.leader === leftName ? leftName : rightName} ahead by ${formatComparisonDelta(biggestGap.delta, biggestGap.kind)}.`
      : "",
  ].filter(Boolean) as string[];

  return {
    leftRow,
    rightRow,
    metrics,
    leftWins,
    rightWins,
    ties,
    summary,
  };
}

export function Dashboard() {
  const [selectedNation, setSelectedNation] = useState<string>(nations[0] ?? "");
  const [selectedMetric, setSelectedMetric] = useState("Median Household Income");
  const [selectedYear, setSelectedYear] = useState<number>(years[years.length - 1] ?? 2024);
  const [comparisonNationLeft, setComparisonNationLeft] = useState<string>(nations[0] ?? "");
  const [comparisonNationRight, setComparisonNationRight] = useState<string>(nations[1] ?? nations[0] ?? "");

  useEffect(() => {
    const title = selectedNation === AGBIO_VIEW ? "Indiana Agbioscience Analysis" : selectedNation ? `${selectedNation} CEDS Economic Dashboard` : "Tribal Nation CEDS Economic Dashboard";
    document.title = title;
  }, [selectedNation]);

  useEffect(() => {
    if (comparisonNationLeft === comparisonNationRight && nations.length > 1) {
      const nextNation = nations.find((name) => name !== comparisonNationLeft);
      if (nextNation) {
        setComparisonNationRight(nextNation);
      }
    }
  }, [comparisonNationLeft, comparisonNationRight]);

  const nationRows = useMemo(() => {
    return censusRows
      .filter((row) => String(row.NAME) === selectedNation)
      .sort((a, b) => Number(a.Year) - Number(b.Year));
  }, [selectedNation]);

  const latestRow = nationRows[nationRows.length - 1] ?? null;
  const snapshotRow = useMemo(() => getRowForYear(selectedNation, selectedYear) ?? latestRow, [latestRow, selectedNation, selectedYear]);
  const firstRow = useMemo(() => getFirstRow(selectedNation), [selectedNation]);
  const metricDef = getMetricDefinition(selectedMetric);

  const trendRows = useMemo(
    () => nationRows.map((row) => ({ year: Number(row.Year), value: metricValue(row, selectedMetric) })),
    [nationRows, selectedMetric],
  );

  const radarData = useMemo(() => {
    if (!snapshotRow) return [];
    return [
      { area: "Income", score: metricScore(nationRows, "Median Household Income", metricValue(snapshotRow, "Median Household Income")) },
      { area: "Workforce", score: metricScore(nationRows, "Unemployment Rate (%)", metricValue(snapshotRow, "Unemployment Rate (%)"), true) },
      { area: "Education", score: metricScore(nationRows, "Bachelor's (%)", metricValue(snapshotRow, "Bachelor's (%)")) },
      { area: "Digital", score: metricScore(nationRows, "Broadband (%)", metricValue(snapshotRow, "Broadband (%)")) },
      { area: "Housing", score: metricScore(nationRows, "Housing Cost Burden (%)", metricValue(snapshotRow, "Housing Cost Burden (%)"), true) },
      { area: "Poverty resilience", score: metricScore(nationRows, "Poverty Rate (%)", metricValue(snapshotRow, "Poverty Rate (%)"), true) },
    ];
  }, [nationRows, snapshotRow]);

  const momentumRows = useMemo(() => {
    return nationRows.map((row) => ({
      year: Number(row.Year),
      Income: metricScore(nationRows, "Median Household Income", metricValue(row, "Median Household Income")),
      Workforce: metricScore(nationRows, "Unemployment Rate (%)", metricValue(row, "Unemployment Rate (%)"), true),
      Education: metricScore(nationRows, "Bachelor's (%)", metricValue(row, "Bachelor's (%)")),
      Digital: metricScore(nationRows, "Broadband (%)", metricValue(row, "Broadband (%)")),
      Housing: metricScore(nationRows, "Housing Cost Burden (%)", metricValue(row, "Housing Cost Burden (%)"), true),
    }));
  }, [nationRows]);

  const planningSignals = useMemo(() => {
    if (!latestRow) return [];
    return [
      metricValue(latestRow, "Unemployment Rate (%)") >= 5 ? "Workforce development" : null,
      metricValue(latestRow, "Poverty Rate (%)") >= 15 ? "Poverty reduction" : null,
      metricValue(latestRow, "Housing Cost Burden (%)") >= 20 ? "Housing affordability" : null,
      metricValue(latestRow, "Bachelor's (%)") < 20 ? "Attainment pipeline" : null,
      metricValue(latestRow, "Broadband (%)") < 90 ? "Digital access" : null,
    ].filter(Boolean) as string[];
  }, [latestRow]);

  const questionablyLabeled = rawPercentFields.length > 0;
  const visibleRows = nationRows;
  const latestYear = latestRow ? String(latestRow.Year) : "-";
  const snapshotYear = snapshotRow ? String(snapshotRow.Year) : "-";
  const comparisonLines = useMemo(() => buildComparisonLines(firstRow, latestRow), [firstRow, latestRow]);
  const selectedNationDetails = selectedNation ? tribalDetails[selectedNation] : null;
  const comparisonSnapshot = useMemo(
    () => buildNationComparison(comparisonNationLeft, comparisonNationRight, selectedYear),
    [comparisonNationLeft, comparisonNationRight, selectedYear],
  );

  if (selectedNation === AGBIO_VIEW) {
    return (
      <AgbioDashboard
        onBackToTribal={() => {
          setSelectedNation(nations[0] ?? "");
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    );
  }

  function handleGenerateSwot() {
    if (!selectedNation || !comparisonLines.length) return;

    const url = new URL("/analysis", window.location.origin);
    url.searchParams.set("nation", selectedNation);
    url.searchParams.set("year", String(selectedYear));
    const opened = window.open(url.toString(), "_blank", "noopener,noreferrer");
    if (!opened) {
      console.warn("[dashboard] Analysis tab was blocked by the browser popup blocker.");
    }
  }

  return (
    <>
      <div className="min-h-screen w-full bg-[radial-gradient(circle_at_10%_10%,rgba(59,130,246,0.13),transparent_24%),radial-gradient(circle_at_90%_8%,rgba(16,185,129,0.12),transparent_22%),radial-gradient(circle_at_50%_100%,rgba(168,85,247,0.12),transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-4 text-slate-900 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-[1800px] flex-col gap-6">
          <header className="rounded-[2rem] border border-slate-200 bg-white/90 p-5 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <h1 className="text-[clamp(1.55rem,2.6vw,3rem)] font-bold leading-tight tracking-tight text-slate-900 lg:whitespace-nowrap">
                  {selectedNation || "Tribal Nation"} CEDS Economic Dashboard
                </h1>
                <p className="max-w-5xl text-sm leading-7 text-slate-600 md:text-base">
                  A CEDS-ready regional strategy dashboard covering workforce, income, education, housing, transportation, and digital access.
                </p>
              </div>

              <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.85fr)] xl:items-stretch">
                <div className="flex h-full min-h-[360px] flex-col rounded-[1.8rem] border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-blue-50 p-4 shadow-sm">
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Tribal nation</span>
                      <select
                        value={selectedNation}
                        onChange={(e) => setSelectedNation(e.target.value)}
                        className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      >
                        {nations.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                        <option value={AGBIO_VIEW}>{AGBIO_VIEW}</option>
                      </select>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Snapshot year</span>
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                      >
                        {years.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {selectedNationDetails ? (
                    <div className="mt-4 rounded-[1.5rem] border border-slate-200 bg-white/90 px-4 py-4 shadow-sm">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Selected tribal nation profile</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {selectedNationDetails.description}
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-4 rounded-[1.5rem] border border-blue-100 bg-white/85 px-4 py-4 text-center shadow-sm">
                    <button
                      type="button"
                      onClick={handleGenerateSwot}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:translate-y-[-1px] hover:shadow-xl"
                    >
                      <Sparkles className="h-4 w-4" />
                      AI Powered Analysis
                    </button>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                      Click this button to generate an AI-powered analysis for the selected tribal nation.
                    </p>
                  </div>
                </div>

                <div className="h-full min-h-[360px] rounded-[1.8rem] border border-slate-200 bg-white p-3 shadow-sm">
                  <TribalLocationMap selectedNation={selectedNation} />
                </div>
              </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Nation selected" value={selectedNation || "-"} detail={`Latest available year: ${latestYear}`} accent="active view" />
              <MetricCard label="Snapshot year" value={snapshotYear} detail="Charts and summary cards update to the chosen year." accent="selected" />
              <MetricCard label="Rows in view" value={String(visibleRows.length)} detail="Filtered to one tribal nation for stakeholder review." accent="filtered data" />
              <MetricCard label="Metrics library" value={String(chartMetrics.length)} detail="Built-in metric set for CEDS storylines." accent="interactive" />
            </div>
            </div>
          </header>

          <div className="grid gap-6 xl:grid-cols-12">
            <aside className="space-y-6 xl:col-span-3">
              <Card className="p-5">
                <SectionTitle icon={<Filter className="h-4 w-4 text-blue-600" />} title="Controls" subtitle="Choose the metric that should drive the trend chart." />
                <div className="mt-5 space-y-4 text-sm">
                  <label className="block space-y-2">
                    <span className="text-slate-700">Primary metric</span>
                    <select
                      value={selectedMetric}
                      onChange={(e) => setSelectedMetric(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    >
                      {chartMetrics.map((metric) => (
                        <option key={metric.key} value={metric.key}>
                          {metric.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-cyan-50 p-4">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Selected metric</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{metricDef.label}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {metricDef.section} - {metricDef.kind}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5">
                <SectionTitle
                  icon={<LayoutDashboard className="h-4 w-4 text-emerald-600" />}
                  title="Planning signals"
                  subtitle="These themes help focus the CEDS narrative for the selected nation."
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  {planningSignals.length ? planningSignals.map((item) => <Badge key={item} tone="green">{item}</Badge>) : <span className="text-sm text-slate-500">No planning flags detected.</span>}
                </div>
              </Card>

              <Card className="p-5">
                <SectionTitle icon={<ShieldAlert className="h-4 w-4 text-amber-600" />} title="Source caveat" />
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {questionablyLabeled
                    ? `Some fields labeled as percentages contain count-like values in at least one year (${rawPercentFields.join(", ")}). Those fields are preserved in the raw table and excluded from summary charts so the dashboard stays trustworthy.`
                    : "All percent-labeled fields fall within a reasonable range."}
                </p>
              </Card>
            </aside>

            <main className="space-y-6 xl:col-span-9">
              <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
                {snapshotRow ? (() => {
                  const income = firstRow ? changeSince(metricValue(firstRow, "Median Household Income"), metricValue(snapshotRow, "Median Household Income"), "currency") : null;
                  const unemployment = firstRow ? changeSince(metricValue(firstRow, "Unemployment Rate (%)"), metricValue(snapshotRow, "Unemployment Rate (%)"), "percent") : null;
                  const poverty = firstRow ? changeSince(metricValue(firstRow, "Poverty Rate (%)"), metricValue(snapshotRow, "Poverty Rate (%)"), "percent") : null;
                  const housing = firstRow ? changeSince(metricValue(firstRow, "Housing Cost Burden (%)"), metricValue(snapshotRow, "Housing Cost Burden (%)"), "percent") : null;

                  return (
                    <>
                      <Card className="border-l-4 border-l-blue-600 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <Landmark className="h-4 w-4 text-blue-600" />
                              <p className="font-semibold text-slate-900">Median income</p>
                            </div>
                            <p className="mt-1 text-sm text-slate-500">Snapshot year: {snapshotYear}</p>
                          </div>
                          <Badge tone={selectedNation.includes("Cherokee") ? "green" : "blue"}>{String(metricValue(snapshotRow, "Total Population")).toLocaleString()}</Badge>
                        </div>
                        <div className="mt-4 grid gap-3">
                          <MetricCard label="Median household income" value={formatValue("currency", metricValue(snapshotRow, "Median Household Income"))} detail={income ? `${income.pctLabel ?? ""} change since first year`.trim() : ""} />
                        </div>
                      </Card>

                      <Card className="border-l-4 border-l-cyan-600 p-5">
                        <div className="flex items-center gap-2 text-slate-900">
                          <LayoutDashboard className="h-4 w-4 text-cyan-600" />
                          <h2 className="text-base font-semibold">Workforce</h2>
                        </div>
                        <div className="mt-4 grid gap-3">
                          <MetricCard label="Unemployment" value={formatValue("percent", metricValue(snapshotRow, "Unemployment Rate (%)"))} detail={unemployment ? `${unemployment.delta >= 0 ? "Up" : "Down"} ${formatDelta(unemployment.delta, "percent")}` : ""} accent="lower is better" />
                        </div>
                      </Card>

                      <Card className="border-l-4 border-l-violet-600 p-5">
                        <div className="flex items-center gap-2 text-slate-900">
                          <MapPinned className="h-4 w-4 text-violet-600" />
                          <h2 className="text-base font-semibold">Poverty</h2>
                        </div>
                        <div className="mt-4 grid gap-3">
                          <MetricCard label="Poverty rate" value={formatValue("percent", metricValue(snapshotRow, "Poverty Rate (%)"))} detail={poverty ? `${poverty.delta >= 0 ? "Up" : "Down"} ${formatDelta(poverty.delta, "percent")}` : ""} accent="lower is better" />
                        </div>
                      </Card>

                      <Card className="border-l-4 border-l-rose-600 p-5">
                        <div className="flex items-center gap-2 text-slate-900">
                          <Sparkles className="h-4 w-4 text-rose-600" />
                          <h2 className="text-base font-semibold">Housing burden</h2>
                        </div>
                        <div className="mt-4 grid gap-3">
                          <MetricCard label="Housing cost burden" value={formatValue("percent", metricValue(snapshotRow, "Housing Cost Burden (%)"))} detail={housing ? `${housing.delta >= 0 ? "Up" : "Down"} ${formatDelta(housing.delta, "percent")}` : ""} accent="lower is better" />
                        </div>
                      </Card>
                    </>
                  );
                })() : null}
              </section>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <SectionTitle icon={<LayoutDashboard className="h-4 w-4 text-blue-600" />} title="Trend view" subtitle={`${metricDef.label} across ${selectedNation} over time.`} />
                    </div>
                    <Badge tone="slate">{metricDef.section}</Badge>
                  </div>
                  <div className="mt-4 h-[360px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendRows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                        <XAxis dataKey="year" tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} />
                        <YAxis tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} tickFormatter={(value) => formatValue(metricDef.kind, value)} />
                        <Tooltip
                          contentStyle={{
                            background: "#ffffff",
                            border: "1px solid rgba(148,163,184,0.25)",
                            borderRadius: 16,
                            color: "#0f172a",
                            boxShadow: "0 20px 60px rgba(15,23,42,0.12)",
                          }}
                          formatter={(value: number) => formatValue(metricDef.kind, value)}
                        />
                        <Line type="monotone" dataKey="value" stroke={chartPalette[0]} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <SectionTitle icon={<ArrowUpRight className="h-4 w-4 text-violet-600" />} title="CEDS priority profile" subtitle="A normalized 0-100 profile for the selected snapshot year." />
                    </div>
                    <Badge tone="slate">{snapshotYear}</Badge>
                  </div>
                  <div className="mt-4 h-[360px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData} outerRadius="70%">
                        <PolarGrid stroke="rgba(148,163,184,0.2)" />
                        <PolarAngleAxis dataKey="area" tick={{ fill: "#475569", fontSize: 12 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "#ffffff",
                            border: "1px solid rgba(148,163,184,0.25)",
                            borderRadius: 16,
                            color: "#0f172a",
                            boxShadow: "0 20px 60px rgba(15,23,42,0.12)",
                          }}
                          formatter={(value: number) => `${value.toFixed(0)} / 100`}
                        />
                        <Radar dataKey="score" stroke={chartPalette[2]} fill={chartPalette[2]} fillOpacity={0.25} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>

              <Card className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <SectionTitle
                      icon={<ArrowUpRight className="h-4 w-4 text-emerald-600" />}
                      title="CEDS indicator momentum"
                      subtitle="Normalized trend lines for the selected tribal nation across the core planning themes."
                    />
                  </div>
                  <Badge tone="green">0-100 normalized</Badge>
                </div>
                <div className="mt-4 h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={momentumRows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                      <XAxis dataKey="year" tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} />
                      <Tooltip
                        contentStyle={{
                          background: "#ffffff",
                          border: "1px solid rgba(148,163,184,0.25)",
                          borderRadius: 16,
                          color: "#0f172a",
                          boxShadow: "0 20px 60px rgba(15,23,42,0.12)",
                        }}
                        formatter={(value: number) => `${value.toFixed(0)} / 100`}
                      />
                      <Legend />
                      <Area type="monotone" dataKey="Income" stroke="#2563eb" fill="#2563eb" fillOpacity={0.14} strokeWidth={2} />
                      <Area type="monotone" dataKey="Workforce" stroke="#0f766e" fill="#0f766e" fillOpacity={0.12} strokeWidth={2} />
                      <Area type="monotone" dataKey="Education" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.12} strokeWidth={2} />
                      <Area type="monotone" dataKey="Digital" stroke="#ea580c" fill="#ea580c" fillOpacity={0.12} strokeWidth={2} />
                      <Area type="monotone" dataKey="Housing" stroke="#db2777" fill="#db2777" fillOpacity={0.12} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SectionTitle
                    icon={<ArrowUpRight className="h-4 w-4 text-blue-600" />}
                    title="Nation comparison"
                    subtitle="Choose two tribal nations and compare their latest available values for the selected snapshot year."
                  />
                  <Badge tone="violet">Snapshot year {selectedYear}</Badge>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <label className="block space-y-2">
                    <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Nation 1</span>
                    <select
                      value={comparisonNationLeft}
                      onChange={(e) => setComparisonNationLeft(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    >
                      {nations.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Nation 2</span>
                    <select
                      value={comparisonNationRight}
                      onChange={(e) => setComparisonNationRight(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                    >
                      {nations.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
                    <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Small analysis</p>
                    {comparisonSnapshot ? (
                      <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                        {comparisonSnapshot.summary.map((line, index) => (
                          <p key={`${index}-${line}`}>{line}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm leading-6 text-slate-600">Select two nations to generate a side-by-side summary.</p>
                    )}
                    {comparisonSnapshot ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Badge tone="blue">{comparisonNationLeft}: {comparisonSnapshot.leftWins} leads</Badge>
                        <Badge tone="green">{comparisonNationRight}: {comparisonSnapshot.rightWins} leads</Badge>
                        <Badge tone="slate">{comparisonSnapshot.ties} ties</Badge>
                      </div>
                    ) : null}
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {comparisonSnapshot ? (
                      comparisonSnapshot.metrics.map((metric) => (
                        <div key={metric.key} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">{metric.label}</p>
                              <p className="mt-1 text-xs text-slate-500">{selectedYear}</p>
                            </div>
                            <Badge
                              tone={metric.leader === comparisonNationLeft ? "blue" : metric.leader === comparisonNationRight ? "green" : "slate"}
                            >
                              {metric.leader === "tie" ? "Tie" : metric.leader === comparisonNationLeft ? comparisonNationLeft : comparisonNationRight}
                            </Badge>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-slate-50 px-3 py-3">
                              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{comparisonNationLeft}</p>
                              <p className="mt-1 text-base font-semibold text-slate-900">{formatValue(metric.kind, metric.leftValue)}</p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 px-3 py-3">
                              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{comparisonNationRight}</p>
                              <p className="mt-1 text-base font-semibold text-slate-900">{formatValue(metric.kind, metric.rightValue)}</p>
                            </div>
                          </div>

                          <p className="mt-3 text-xs leading-5 text-slate-500">
                            {metric.leader === "tie"
                              ? "Both nations are level on this measure."
                              : `${metric.leader} has the edge by ${formatComparisonDelta(metric.delta, metric.kind)}.`}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500 md:col-span-2 xl:col-span-3">
                        No comparison data available for the selected year.
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,0.95fr)]">
                <Card className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <SectionTitle icon={<Table2 className="h-4 w-4 text-cyan-600" />} title="Raw dataset explorer" subtitle="Only the selected nation is shown here for document preparation and stakeholder review." />
                    <Badge tone="slate">Scrollable table</Badge>
                  </div>
                  <div className="table-scrollbar mt-4 overflow-auto rounded-2xl border border-slate-200">
                    <table className="min-w-max border-collapse text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-slate-50">
                        <tr>
                          {Object.keys(censusRows[0] ?? {}).map((header) => (
                            <th key={header} className="whitespace-nowrap border-b border-slate-200 px-4 py-3 font-semibold text-slate-700">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((row, index) => (
                          <tr key={`${row.NAME}-${row.Year}`} className={index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                            {Object.keys(censusRows[0] ?? {}).map((header) => (
                              <td key={header} className="whitespace-nowrap border-b border-slate-100 px-4 py-3 text-slate-700">
                                {String(row[header] ?? "")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-white to-sky-50 p-5">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Sparkles className="h-4 w-4 text-amber-600" />
                    <h2 className="text-lg font-semibold">Planning note</h2>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    This view is tuned for one tribal nation at a time so CEDS authors can draft one plan section, one narrative, and one set of priorities without cross-tribal noise. The raw table preserves every Census field, while the charts emphasize clean, comparable indicators and flag questionable percent-labeled fields for review.
                  </p>
                </Card>
              </div>
            </main>
          </div>
        </div>
      </div>
    </>
  );
}
