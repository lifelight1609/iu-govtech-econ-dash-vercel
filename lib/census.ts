import rawData from "@/data/census-data.json";

export type CensusRow = Record<string, string | number>;

export const censusRows = rawData as CensusRow[];
export const nations = Array.from(new Set(censusRows.map((row) => String(row.NAME))));
export const years = Array.from(new Set(censusRows.map((row) => Number(row.Year)))).sort((a, b) => a - b);

export type FormatKind = "currency" | "number" | "compact" | "percent" | "decimal";

export type MetricDefinition = {
  key: string;
  label: string;
  kind: FormatKind;
  helper?: string;
  section: string;
  inverse?: boolean;
};

export const metricDefinitions: MetricDefinition[] = [
  { key: "Total Population", label: "Total Population", kind: "compact", section: "Demographics" },
  { key: "Median Age", label: "Median Age", kind: "decimal", section: "Demographics" },
  { key: "Population Under 18 (%)", label: "Population Under 18", kind: "percent", section: "Demographics" },
  { key: "Population 65+ (%)", label: "Population 65+", kind: "percent", section: "Demographics" },
  { key: "Children (%)", label: "Children", kind: "percent", section: "Demographics" },
  { key: "Female Population (%)", label: "Female Population", kind: "percent", section: "Demographics" },
  { key: "Veteran (%)", label: "Veteran", kind: "percent", section: "Demographics" },
  { key: "Disability (%)", label: "Disability", kind: "percent", section: "Demographics" },

  { key: "Labor Force Participation (%)", label: "Labor Force Participation", kind: "percent", section: "Workforce", inverse: false },
  { key: "Unemployment Rate (%)", label: "Unemployment Rate", kind: "percent", section: "Workforce", inverse: true },
  { key: "Female Labor Force Participation (%)", label: "Female Labor Force Participation", kind: "percent", section: "Workforce" },
  { key: "Work From Home (%)", label: "Work From Home", kind: "compact", section: "Workforce" },

  { key: "Median Household Income", label: "Median Household Income", kind: "currency", section: "Income", inverse: false },
  { key: "Mean Household Income", label: "Mean Household Income", kind: "currency", section: "Income" },
  { key: "Per Capita Income", label: "Per Capita Income", kind: "currency", section: "Income" },
  { key: "Poverty Rate (%)", label: "Poverty Rate", kind: "percent", section: "Income", inverse: true },
  { key: "Public Assistance (%)", label: "Public Assistance", kind: "percent", section: "Income", inverse: true },
  { key: "Child Poverty (%)", label: "Child Poverty", kind: "percent", section: "Income", inverse: true },
  { key: "No Insurance (%)", label: "No Insurance", kind: "percent", section: "Income", inverse: true },

  { key: "High School (%)", label: "High School Attainment", kind: "percent", section: "Education", inverse: false },
  { key: "Bachelor's (%)", label: "Bachelor's Attainment", kind: "percent", section: "Education", inverse: false },
  { key: "Computer (%)", label: "Computer Access", kind: "percent", section: "Digital" },
  { key: "Broadband (%)", label: "Broadband Access", kind: "percent", section: "Digital" },

  { key: "Total Housing Units", label: "Total Housing Units", kind: "compact", section: "Housing" },
  { key: "Owner Occupied (%)", label: "Owner Occupied", kind: "percent", section: "Housing" },
  { key: "Median Home Value", label: "Median Home Value", kind: "currency", section: "Housing" },
  { key: "Median Rent", label: "Median Rent", kind: "currency", section: "Housing" },
  { key: "Housing Cost Burden (%)", label: "Housing Cost Burden", kind: "percent", section: "Housing", inverse: true },
  { key: "Severe Cost Burden (%)", label: "Severe Cost Burden", kind: "percent", section: "Housing", inverse: true },
  { key: "No Vehicle (%)", label: "No Vehicle", kind: "percent", section: "Transportation", inverse: true },
  { key: "Transit (%)", label: "Transit", kind: "percent", section: "Transportation" },
  { key: "Drive Alone (%)", label: "Drive Alone", kind: "percent", section: "Transportation" },
  { key: "Carpool (%)", label: "Carpool", kind: "percent", section: "Transportation" },
  { key: "Wholesale (%)", label: "Wholesale", kind: "percent", section: "Industry" },
  { key: "Transportation (%)", label: "Transportation Industry", kind: "percent", section: "Industry" },
  { key: "Information (%)", label: "Information Industry", kind: "percent", section: "Industry" },
  { key: "Agriculture (%)", label: "Agriculture", kind: "percent", section: "Industry" },
  { key: "Construction (%)", label: "Construction", kind: "percent", section: "Industry" },
  { key: "Manufacturing (%)", label: "Manufacturing", kind: "percent", section: "Industry" },
  { key: "Retail (%)", label: "Retail", kind: "percent", section: "Industry" },
  { key: "Education & Health (%)", label: "Education & Health", kind: "percent", section: "Industry" },
  { key: "Public Administration (%)", label: "Public Administration", kind: "percent", section: "Industry" },
  { key: "Married (%)", label: "Married Households", kind: "percent", section: "Household" },
  { key: "Retirement Income (%)", label: "Retirement Income", kind: "percent", section: "Household" },
  { key: "Social Security (%)", label: "Social Security", kind: "compact", section: "Household" }
];

export const rawPercentFields = metricDefinitions
  .filter((metric) => metric.kind === "percent")
  .map((metric) => metric.key)
  .filter((key) => {
    const values = censusRows.map((row) => Number(row[key] ?? 0));
    return values.some((value) => value > 100);
  });

export const chartMetrics = metricDefinitions.filter(
  (metric) => !(rawPercentFields.includes(metric.key)) && (metric.kind !== "compact" || metric.key === "Total Population" || metric.key === "Total Housing Units")
);

export function getLatestRows() {
  return nations.map((name) => {
    const rows = censusRows
      .filter((row) => String(row.NAME) === name)
      .sort((a, b) => Number(a.Year) - Number(b.Year));
    return rows[rows.length - 1];
  });
}

export function getRowForYear(name: string, year: number) {
  const row = censusRows.find((entry) => String(entry.NAME) === name && Number(entry.Year) === year);
  return row ?? null;
}

export function getFirstRow(name: string) {
  const rows = censusRows
    .filter((row) => String(row.NAME) === name)
    .sort((a, b) => Number(a.Year) - Number(b.Year));
  return rows[0] ?? null;
}

export function getLatestRow(name: string) {
  const rows = censusRows
    .filter((row) => String(row.NAME) === name)
    .sort((a, b) => Number(a.Year) - Number(b.Year));
  return rows[rows.length - 1] ?? null;
}

export function formatValue(kind: FormatKind, value: number | string | undefined | null) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "—";

  switch (kind) {
    case "currency":
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(num);
    case "compact":
      return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(num);
    case "percent":
      return `${num.toFixed(1)}%`;
    case "decimal":
      return num.toFixed(1);
    case "number":
    default:
      return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(num);
  }
}

export function changeSince(start: number, end: number, kind: FormatKind) {
  const delta = end - start;
  const pct = start !== 0 ? (delta / start) * 100 : null;
  return {
    delta,
    deltaLabel: kind === "currency" ? formatValue(kind, Math.abs(delta)) : formatValue(kind === "percent" ? "decimal" : "number", Math.abs(delta)),
    pctLabel: pct === null ? null : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`
  };
}

export function getMetricDefinition(key: string) {
  return metricDefinitions.find((metric) => metric.key === key) ?? metricDefinitions[0];
}
