import rawData from "@/data/agbio-data.json";
import { changeSince, formatValue, type FormatKind, type CensusRow } from "@/lib/census";

export type AgbioRow = CensusRow;

export const agbioRows = rawData as AgbioRow[];
export const agbioGeographies = Array.from(new Set(agbioRows.map((row) => String(row.Geography))));
export const agbioYears = Array.from(new Set(agbioRows.map((row) => Number(row.Year)))).sort((a, b) => a - b);

export type AgbioMetricDefinition = {
  key: string;
  label: string;
  kind: FormatKind;
  section: string;
  inverse?: boolean;
  helper?: string;
};

const agbioDisplayLabels: Record<string, string> = {
  GDP_Billion: "GDP (in billions)",
  AgGDP_Billion: "Agribioscience GDP (in billions)",
  Total_Employment_M: "Total Employment (in millions)",
  Ag_Employment_M: "Agribioscience Employment (in millions)",
  Ag_Productivity_$perWorker: "Ag Productivity per Worker",
  Net_Farm_Income_Billion: "Net Farm Income (in billions)",
  Farm_Production_Expenses_Billion: "Farm Production Expenses (in billions)",
  Total_Farm_CashReceipts_Billion: "Farm Cash Receipts (in billions)",
  Crop_Sales_Billion: "Crop Sales (in billions)",
  Livestock_Sales_Billion: "Livestock Sales (in billions)",
  Corn_Receipts_Billion: "Corn Receipts (in billions)",
  Soybean_Receipts_Billion: "Soybean Receipts (in billions)",
  Ag_Exports_Billion: "Agribioscience Exports (in billions)",
  Ag_Land_M_Acres: "Agricultural Land (in acres)",
  Farms_Count: "Farms",
  AgGDP_Share_Pct: "Agribioscience Share of GDP (%)",
};

export const agbioMetricDefinitions: AgbioMetricDefinition[] = [
  { key: "GDP_Billion", label: "GDP", kind: "currency", section: "Scale" },
  { key: "AgGDP_Billion", label: "Agribioscience GDP", kind: "currency", section: "Scale" },
  { key: "AgGDP_Share_Pct", label: "Agribioscience Share of GDP", kind: "percent", section: "Scale" },
  { key: "Total_Employment_M", label: "Total Employment", kind: "compact", section: "Workforce" },
  { key: "Ag_Employment_M", label: "Agribioscience Employment", kind: "compact", section: "Workforce" },
  { key: "Ag_Productivity_$perWorker", label: "Ag Productivity per Worker", kind: "currency", section: "Workforce" },
  { key: "Net_Farm_Income_Billion", label: "Net Farm Income", kind: "currency", section: "Farm Finance" },
  { key: "Farm_Production_Expenses_Billion", label: "Production Expenses", kind: "currency", section: "Farm Finance", inverse: true },
  { key: "Total_Farm_CashReceipts_Billion", label: "Farm Cash Receipts", kind: "currency", section: "Farm Finance" },
  { key: "Crop_Sales_Billion", label: "Crop Sales", kind: "currency", section: "Markets" },
  { key: "Livestock_Sales_Billion", label: "Livestock Sales", kind: "currency", section: "Markets" },
  { key: "Corn_Receipts_Billion", label: "Corn Receipts", kind: "currency", section: "Markets" },
  { key: "Soybean_Receipts_Billion", label: "Soybean Receipts", kind: "currency", section: "Markets" },
  { key: "Ag_Exports_Billion", label: "Agribioscience Exports", kind: "currency", section: "Markets" },
  { key: "Ag_Land_M_Acres", label: "Agricultural Land", kind: "compact", section: "Land" },
  { key: "Farms_Count", label: "Farms", kind: "compact", section: "Land" },
];

function getAgbioDisplayLabel(key: string, fallback: string) {
  return agbioDisplayLabels[key] ?? fallback;
}

export function formatAgbioMetricLabel(key: string, label: string) {
  return getAgbioDisplayLabel(key, label);
}

export function formatAgbioColumnHeader(header: string) {
  if (header === "Year" || header === "Geography") return header;
  return getAgbioDisplayLabel(
    header,
    header
      .replace(/_/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

export const agbioChartMetrics = agbioMetricDefinitions.map((metric) => ({
  ...metric,
  label: formatAgbioMetricLabel(metric.key, metric.label),
}));

export function getAgbioRowsForGeography(geography: string) {
  return agbioRows
    .filter((row) => String(row.Geography) === geography)
    .sort((a, b) => Number(a.Year) - Number(b.Year));
}

export function getAgbioRowForYear(geography: string, year: number) {
  return agbioRows.find((row) => String(row.Geography) === geography && Number(row.Year) === year) ?? null;
}

export function getFirstAgbioRow(geography: string) {
  const rows = getAgbioRowsForGeography(geography);
  return rows[0] ?? null;
}

export function getLatestAgbioRow(geography: string) {
  const rows = getAgbioRowsForGeography(geography);
  return rows[rows.length - 1] ?? null;
}

export function formatAgbioValue(kind: FormatKind, value: number | string | undefined | null) {
  return formatValue(kind, value);
}

function metricValue(row: AgbioRow | null, key: string) {
  return Number(row?.[key] ?? 0);
}

function formatDelta(delta: number, kind: FormatKind) {
  if (kind === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.abs(delta));
  }
  if (kind === "compact") {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(delta));
  }
  return `${Math.abs(delta).toFixed(1)}${kind === "percent" ? " pts" : ""}`;
}

export function buildAgbioComparisonLines(geography = "Indiana", year?: number) {
  const firstRow = getFirstAgbioRow(geography);
  const latestRow = year ? getAgbioRowForYear(geography, year) ?? getLatestAgbioRow(geography) : getLatestAgbioRow(geography);
  const usRow = year ? getAgbioRowForYear("United States", year) ?? getLatestAgbioRow("United States") : getLatestAgbioRow("United States");

  if (!firstRow || !latestRow || !usRow) return [];

  const items: Array<[string, FormatKind, string]> = [
    ["AgGDP_Billion", "currency", "Agribioscience GDP"],
    ["AgGDP_Share_Pct", "percent", "Agribioscience share of total GDP"],
    ["Ag_Productivity_$perWorker", "currency", "Productivity per worker"],
    ["Net_Farm_Income_Billion", "currency", "Net farm income"],
    ["Total_Farm_CashReceipts_Billion", "currency", "Farm cash receipts"],
    ["Ag_Exports_Billion", "currency", "Agribioscience exports"],
  ];

  const latestComparisons = items.map(([key, kind, label]) => {
    const localValue = metricValue(latestRow, key);
    const usValue = metricValue(usRow, key);
    const delta = localValue - usValue;
    const leader = delta === 0 ? "matched" : delta > 0 ? geography : "United States";
    return `${formatAgbioMetricLabel(key, label)} in ${latestRow.Year}: ${formatValue(kind, localValue)} in ${geography} versus ${formatValue(kind, usValue)} in the United States (${leader} ahead by ${formatDelta(delta, kind)}).`;
  });

  const trendItems: Array<[string, FormatKind, string]> = [
    ["AgGDP_Billion", "currency", "Agribioscience GDP changed"],
    ["Ag_Productivity_$perWorker", "currency", "Productivity per worker changed"],
    ["Farms_Count", "compact", "Farm count changed"],
    ["Ag_Land_M_Acres", "compact", "Agricultural land changed"],
    ["AgGDP_Share_Pct", "percent", "GDP share changed"],
  ];

  const trendLines = trendItems.map(([key, kind, label]) => {
    const start = metricValue(firstRow, key);
    const end = metricValue(latestRow, key);
    const change = changeSince(start, end, kind);
    return `${label} from ${firstRow.Year} to ${latestRow.Year}: ${formatValue(kind, start)} to ${formatValue(kind, end)} (${change.delta >= 0 ? "+" : "-"}${formatDelta(change.delta, kind)}).`;
  });

  return [
    `Selected geography: ${geography}. Latest available year: ${latestRow.Year}.`,
    ...latestComparisons,
    ...trendLines,
  ];
}

export function buildAgbioPrompt(geography: string, lines: string[]) {
  return `You are an economic development analyst preparing a concise but substantive agribioscience strategy memo for ${geography}.

Use the following evidence base:
${lines.map((line) => `- ${line}`).join("\n")}

Write the response in this exact structure:

# Executive Summary
Give a clear summary of the agribioscience picture for ${geography} and the most important planning takeaway.

# Strengths
Identify the strongest indicators and positive trends.

# Challenges
Identify the most important risks, weak spots, or bottlenecks.

# Indiana vs. United States
Explain how ${geography} compares with the United States on scale, productivity, income, receipts, exports, and agricultural land.

# Strategic Recommendations
List practical economic development actions that would strengthen agribioscience growth and competitiveness.

# Priority Actions
Provide a short action list suitable for a planning memo.

Requirements:
- Ground every claim in the evidence base above.
- Keep the tone professional and policy-oriented.
- Emphasize trends over isolated numbers.
- Be specific to agribioscience, agriculture, and rural economic development.
- Avoid generic filler.`;
}
