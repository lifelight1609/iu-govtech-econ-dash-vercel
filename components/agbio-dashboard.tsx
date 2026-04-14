"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, BarChart3, ArrowUpRight, Factory, Leaf, Sparkles, Table2, TrendingUp } from "lucide-react";
import LocationMap from "./location-map";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { changeSince, formatValue } from "@/lib/census";
import {
  agbioChartMetrics,
  agbioYears,
  buildAgbioComparisonLines,
  formatAgbioColumnHeader,
  formatAgbioMetricLabel,
  formatAgbioValue,
  getAgbioRowForYear,
  getAgbioRowsForGeography,
  getFirstAgbioRow,
  getLatestAgbioRow,
} from "@/lib/agbio";

const chartPalette = ["#2563eb", "#0f766e", "#7c3aed", "#ea580c", "#db2777", "#16a34a", "#0891b2"];
const geography = "Indiana";

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.08)] ${className}`}>{children}</section>;
}

function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "blue" | "green" | "amber" | "violet" }) {
  const toneClass = {
    slate: "border-slate-200 bg-slate-50 text-slate-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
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

function metricValue(row: Record<string, string | number>, key: string) {
  return Number(row[key] ?? 0);
}

function metricScore(rows: Record<string, string | number>[], key: string, value: number, invert = false) {
  const values = rows.map((row) => metricValue(row, key)).filter((n) => Number.isFinite(n));
  if (!values.length) return 50;
  return normalizeTo100(value, Math.min(...values), Math.max(...values), invert);
}

function formatDelta(delta: number, kind: "currency" | "percent" | "compact") {
  if (kind === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.abs(delta));
  }
  if (kind === "compact") {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(delta));
  }
  return `${Math.abs(delta).toFixed(1)} pts`;
}

type AgbioDashboardProps = {
  onBackToTribal?: () => void;
};

export default function AgbioDashboard({ onBackToTribal }: AgbioDashboardProps) {
  const [selectedMetric, setSelectedMetric] = useState("AgGDP_Billion");
  const [selectedYear, setSelectedYear] = useState<number>(agbioYears[agbioYears.length - 1] ?? 2023);

  useEffect(() => {
    document.title = "Indiana Agbioscience Analysis";
  }, []);

  useEffect(() => {
    if (!agbioYears.includes(selectedYear)) {
      setSelectedYear(agbioYears[agbioYears.length - 1] ?? selectedYear);
    }
  }, [selectedYear]);

  const rows = useMemo(() => getAgbioRowsForGeography(geography), []);
  const latestIndiana = rows[rows.length - 1] ?? null;
  const firstIndiana = rows[0] ?? null;
  const latestUS = getLatestAgbioRow("United States");
  const snapshotRow = getAgbioRowForYear(geography, selectedYear) ?? latestIndiana;
  const comparisonLines = useMemo(() => buildAgbioComparisonLines(geography, selectedYear), [selectedYear]);

  const trendRows = useMemo(
    () => rows.map((row) => ({ year: Number(row.Year), value: metricValue(row, selectedMetric) })),
    [rows, selectedMetric],
  );

  const radarData = useMemo(() => {
    if (!snapshotRow) return [];
    return [
      { area: "Scale", score: metricScore(rows, "AgGDP_Billion", metricValue(snapshotRow, "AgGDP_Billion")) },
      { area: "Workforce", score: metricScore(rows, "Ag_Productivity_$perWorker", metricValue(snapshotRow, "Ag_Productivity_$perWorker")) },
      { area: "Income", score: metricScore(rows, "Net_Farm_Income_Billion", metricValue(snapshotRow, "Net_Farm_Income_Billion")) },
      { area: "Receipts", score: metricScore(rows, "Total_Farm_CashReceipts_Billion", metricValue(snapshotRow, "Total_Farm_CashReceipts_Billion")) },
      { area: "Exports", score: metricScore(rows, "Ag_Exports_Billion", metricValue(snapshotRow, "Ag_Exports_Billion")) },
      { area: "Land", score: metricScore(rows, "Ag_Land_M_Acres", metricValue(snapshotRow, "Ag_Land_M_Acres")) },
    ];
  }, [rows, snapshotRow]);

  const momentumRows = useMemo(() => {
    return rows.map((row) => ({
      year: Number(row.Year),
      AgGDP: metricScore(rows, "AgGDP_Billion", metricValue(row, "AgGDP_Billion")),
      Productivity: metricScore(rows, "Ag_Productivity_$perWorker", metricValue(row, "Ag_Productivity_$perWorker")),
      Receipts: metricScore(rows, "Total_Farm_CashReceipts_Billion", metricValue(row, "Total_Farm_CashReceipts_Billion")),
      Exports: metricScore(rows, "Ag_Exports_Billion", metricValue(row, "Ag_Exports_Billion")),
      Land: metricScore(rows, "Ag_Land_M_Acres", metricValue(row, "Ag_Land_M_Acres")),
    }));
  }, [rows]);

  const selectedUSRow = getAgbioRowForYear('United States', selectedYear) ?? latestUS;

  const comparisonMetrics = useMemo(() => {
    if (!snapshotRow || !selectedUSRow) return [];
    const items: Array<[string, "currency" | "percent" | "compact", string]> = [
      ['GDP_Billion', 'currency', 'GDP'],
      ['AgGDP_Billion', 'currency', 'Agribioscience GDP'],
      ['AgGDP_Share_Pct', 'percent', 'Ag GDP share'],
      ['Ag_Employment_M', 'compact', 'Ag employment'],
      ['Ag_Productivity_$perWorker', 'currency', 'Productivity per worker'],
      ['Ag_Exports_Billion', 'currency', 'Exports'],
    ];

    return items.map(([key, kind, label]) => {
      const localValue = metricValue(snapshotRow, key);
      const usValue = metricValue(selectedUSRow, key);
      const delta = localValue - usValue;
      const leader = delta === 0 ? 'Tie' : delta > 0 ? geography : 'United States';
      return { key, kind, label: formatAgbioMetricLabel(key, label), localValue, usValue, delta, leader };
    });
  }, [selectedUSRow, snapshotRow]);

  const summaryCards = useMemo(() => {
    if (!snapshotRow || !firstIndiana) return [];
    const cards = [
      {
        label: formatAgbioMetricLabel('AgGDP_Billion', 'Agribioscience GDP'),
        value: formatAgbioValue('currency', snapshotRow.AgGDP_Billion),
        detail: `Up from ${formatAgbioValue('currency', firstIndiana.AgGDP_Billion)} in ${firstIndiana.Year}.`,
      },
      {
        label: 'Productivity per worker',
        value: formatAgbioValue('currency', snapshotRow['Ag_Productivity_$perWorker']),
        detail: `From ${formatAgbioValue('currency', firstIndiana['Ag_Productivity_$perWorker'])} in ${firstIndiana.Year}.`,
      },
      {
        label: formatAgbioMetricLabel('AgGDP_Share_Pct', 'Ag GDP share'),
        value: formatAgbioValue('percent', snapshotRow.AgGDP_Share_Pct),
        detail: `Share changed by ${formatDelta(changeSince(Number(firstIndiana.AgGDP_Share_Pct), Number(snapshotRow.AgGDP_Share_Pct), 'percent').delta, 'percent')}.`,
      },
      {
        label: 'Farms count',
        value: formatAgbioValue('compact', snapshotRow.Farms_Count),
        detail: `Down from ${formatAgbioValue('compact', firstIndiana.Farms_Count)} in ${firstIndiana.Year}.`,
      },
    ];
    return cards;
  }, [firstIndiana, snapshotRow]);

  const selectedMetricDefinition = agbioChartMetrics.find((metric) => metric.key === selectedMetric) ?? agbioChartMetrics[0];
  const latestYear = latestIndiana ? String(latestIndiana.Year) : "-";
  const snapshotYear = snapshotRow ? String(snapshotRow.Year) : "-";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_12%_8%,rgba(16,185,129,0.12),transparent_24%),radial-gradient(circle_at_88%_10%,rgba(37,99,235,0.12),transparent_22%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-4 text-slate-900 md:px-6 lg:px-8 xl:px-10">
      <div className="mx-auto flex w-full max-w-[1800px] flex-col gap-6">
        <header className="rounded-[2rem] border border-slate-200 bg-white/92 p-5 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="green">Indiana Agbioscience Analysis</Badge>
                <Badge tone="blue">Compared with the United States</Badge>
              </div>
              <h1 className="text-[clamp(1.55rem,2.6vw,3rem)] font-bold leading-tight tracking-tight text-slate-900 lg:whitespace-nowrap">
                Indiana Agbioscience Analysis
              </h1>
              <p className="max-w-5xl text-sm leading-7 text-slate-600 md:text-base">
                A data-driven view of Indiana agribioscience scale, productivity, receipts, exports, land, and farm structure, with a built-in comparison to the United States.
              </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.82fr)] xl:items-start">
              <div className="flex h-full min-h-[360px] flex-col rounded-[1.8rem] border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-emerald-50 p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block space-y-2">
                    <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Year</span>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    >
                      {agbioYears.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs uppercase tracking-[0.22em] text-slate-500">Metric</span>
                    <select
                      value={selectedMetric}
                      onChange={(e) => setSelectedMetric(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-0 transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                    >
                      {agbioChartMetrics.map((metric) => (
                        <option key={metric.key} value={metric.key}>
                          {metric.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {summaryCards.map((card) => (
                    <div key={card.label} className="rounded-[1.5rem] border border-slate-200 bg-white/90 px-4 py-4 shadow-sm">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">{card.label}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-900">{card.value}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{card.detail}</p>
                    </div>
                  ))}
                </div>

                <Card className="mt-4 p-4 md:p-5">
                  <div className="flex flex-col gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">AI ready prompt</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        Click the button to open the agribioscience analysis page. The prompt is built from Indiana values and the United States comparison.
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => {
                          const url = new URL("/analysis", window.location.origin);
                          url.searchParams.set("mode", "agbio");
                          url.searchParams.set("geography", geography);
                          url.searchParams.set("year", String(selectedYear));
                          const opened = window.open(url.toString(), "_blank", "noopener,noreferrer");
                          if (!opened) {
                            console.warn("[agbio-dashboard] Analysis tab was blocked by the browser popup blocker.");
                          }
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:translate-y-[-1px] hover:shadow-xl sm:flex-1"
                      >
                        <Sparkles className="h-4 w-4" />
                        AI Powered Analysis
                      </button>
                      <button
                        type="button"
                        onClick={() => onBackToTribal?.()}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-slate-50 sm:flex-none"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Tribal dashboard
                      </button>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="flex h-full flex-col self-start">
                <Card className="h-full overflow-hidden p-0">
                  <div className="border-b border-slate-200 bg-gradient-to-r from-blue-50 via-white to-emerald-50 px-5 py-5">
                    <div className="inline-flex items-center rounded-full border border-blue-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700 shadow-sm">
                      Indiana Agbioscience
                    </div>
                    <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                      <p className="text-base font-semibold text-slate-900">
                        Indiana Agbioscience is the strategic convergence of agriculture, biology, and technology.
                      </p>
                      <p className="max-w-xl">
                        It drives innovation across food production, life sciences, and advanced bio-based industries.
                      </p>
                    </div>
                  </div>
                  <div className="p-3 md:p-4">
                    <LocationMap
                      compact
                      title=""
                      label=""
                      subtitle=""
                      address=""
                      coords={{ lat: 39.7684, lon: -86.1581 }}
                      bbox={[-88.2, 37.7, -84.7, 41.9]}
                    />
                  </div>
                </Card>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Latest year" value={latestYear} detail="Latest Indiana observation in the dataset." accent="active view" />
              <MetricCard label="Selected year" value={snapshotYear} detail="Updates the cards, charts, comparison, and analysis prompt." accent="selected" />
              <MetricCard label="Data rows" value={String(rows.length)} detail="Indiana rows in the agribioscience dataset." accent="filtered data" />
              <MetricCard label="Evidence lines" value={String(comparisonLines.length)} detail="Used to generate the AI summary." accent="analysis input" />
            </div>
          </div>
        </header>

        <div className="grid gap-6 2xl:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle icon={<TrendingUp className="h-4 w-4 text-blue-600" />} title="Trend view" subtitle={`${selectedMetricDefinition.label} across Indiana over time.`} />
              <Badge tone="slate">{selectedMetricDefinition.section}</Badge>
            </div>
            <div className="mt-4 h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendRows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                  <XAxis dataKey="year" tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} />
                  <YAxis tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.28)" }} tickFormatter={(value) => formatValue(selectedMetricDefinition.kind, value)} />
                  <Tooltip
                    contentStyle={{
                      background: "#ffffff",
                      border: "1px solid rgba(148,163,184,0.25)",
                      borderRadius: 16,
                      color: "#0f172a",
                      boxShadow: "0 20px 60px rgba(15,23,42,0.12)",
                    }}
                    formatter={(value: number) => formatValue(selectedMetricDefinition.kind, value)}
                  />
                  <Line type="monotone" dataKey="value" stroke={chartPalette[0]} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle icon={<ArrowUpRight className="h-4 w-4 text-violet-600" />} title="Agribioscience profile" subtitle="A normalized 0-100 snapshot for the selected year." />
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
            <SectionTitle icon={<BarChart3 className="h-4 w-4 text-emerald-600" />} title="Agribioscience momentum" subtitle="Normalized trend lines for key Indiana agribioscience measures." />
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
                <Area type="monotone" dataKey="AgGDP" stroke="#2563eb" fill="#2563eb" fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="Productivity" stroke="#0f766e" fill="#0f766e" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="Receipts" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="Exports" stroke="#ea580c" fill="#ea580c" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="Land" stroke="#db2777" fill="#db2777" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle icon={<Leaf className="h-4 w-4 text-blue-600" />} title="Indiana vs. United States" subtitle={`Comparison for ${snapshotYear} across the key agribioscience indicators in the CSV.`} />
            <Badge tone="violet">Selected year {snapshotYear}</Badge>
          </div>

          <div className="mt-4 grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Small analysis</p>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                {comparisonLines.slice(0, 4).map((line, index) => (
                  <p key={`${index}-${line}`}>{line}</p>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="blue">Indiana leads in {comparisonMetrics.filter((item) => item.leader === geography).length}</Badge>
                <Badge tone="green">United States leads in {comparisonMetrics.filter((item) => item.leader === "United States").length}</Badge>
                <Badge tone="slate">{comparisonMetrics.filter((item) => item.leader === "Tie").length} ties</Badge>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {comparisonMetrics.map((metric) => (
                <div key={metric.key} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">{metric.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{snapshotYear}</p>
                    </div>
                    <Badge tone={metric.leader === geography ? "blue" : metric.leader === "United States" ? "green" : "slate"}>
                      {metric.leader}
                    </Badge>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50 px-3 py-3">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Indiana</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{formatValue(metric.kind, metric.localValue)}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 px-3 py-3">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">United States</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{formatValue(metric.kind, metric.usValue)}</p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    {metric.leader === "Tie"
                      ? "Both are level on this measure."
                      : `${metric.leader} has the edge by ${formatDelta(metric.delta, metric.kind)}.`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,0.95fr)]">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle icon={<Table2 className="h-4 w-4 text-cyan-600" />} title="Raw dataset explorer" subtitle="Indiana rows from the CSV for document preparation and stakeholder review." />
              <Badge tone="slate">Scrollable table</Badge>
            </div>
            <div className="table-scrollbar mt-4 overflow-auto rounded-2xl border border-slate-200">
              <table className="min-w-max border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr>
                    {Object.keys(rows[0] ?? {}).map((header) => (
                      <th key={header} className="whitespace-nowrap border-b border-slate-200 px-4 py-3 font-semibold text-slate-700">
                        {formatAgbioColumnHeader(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={`${row.Geography}-${row.Year}`} className={index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                      {Object.keys(rows[0] ?? {}).map((header) => (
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
              <Factory className="h-4 w-4 text-amber-600" />
              <h2 className="text-lg font-semibold">Planning note</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              This view is tuned for Indiana agribioscience and compares the state against the United States using the same CSV. The visuals emphasize scale, productivity, receipts, exports, and farm structure so the AI analysis can reflect the selected year and the broader trend.
            </p>
          </Card>
        </div>
      </div>
    </main>
  );
}
