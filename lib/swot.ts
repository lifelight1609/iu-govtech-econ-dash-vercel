import { changeSince, formatValue, type CensusRow } from "@/lib/census";

type ComparisonKind = "currency" | "percent" | "compact";

function metricValue(row: CensusRow | null, key: string) {
  return Number(row?.[key] ?? 0);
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

function buildComparisonLinesFromRows(firstRow: CensusRow | null, latestRow: CensusRow | null) {
  if (!firstRow || !latestRow) return [];

  const items: Array<[string, ComparisonKind]> = [
    ["Median Household Income", "currency"],
    ["Unemployment Rate (%)", "percent"],
    ["Poverty Rate (%)", "percent"],
    ["Bachelor's (%)", "percent"],
    ["Broadband (%)", "percent"],
    ["Housing Cost Burden (%)", "percent"],
    ["Total Population", "compact"]
  ];

  return items.map(([key, kind]) => {
    const start = metricValue(firstRow, key);
    const end = metricValue(latestRow, key);
    const change = changeSince(start, end, kind as any);
    const sign = change.delta >= 0 ? "+" : "-";
    return `${key}: ${formatValue(kind as any, start)} to ${formatValue(kind as any, end)} (${sign}${formatDelta(change.delta, kind)})`;
  });
}

export function buildComparisonLines(firstRow: CensusRow | null, latestRow: CensusRow | null) {
  return buildComparisonLinesFromRows(firstRow, latestRow);
}

export function buildSwotPrompt(nation: string, lines: string[]) {
  return `You are an economic development analyst preparing a CEDS-ready strategy memo for ${nation}.

Use the following multi-year indicator changes as the evidence base:
${lines.map((line) => `- ${line}`).join("\n")}

Write a detailed, professional, and practical analysis with this exact structure:

# Executive Summary
Provide a concise overview of the region's economic direction and the most important planning takeaways.

# Strengths
Identify the strongest economic conditions, assets, or positive trends.

# Challenges
Identify the most important weak spots, constraints, or risks.

# Structural Shifts
Describe any meaningful changes in workforce, income, education, housing, transportation, or digital access.

# Strategic Recommendations
Recommend actions that a tribal nation, EDA team, or CEDS author could pursue.

# Priority Actions for the CEDS Plan
List the most actionable next steps in plain language.

Requirements:
- Write in complete paragraphs plus bullets where useful
- Keep it detailed enough to use in a planning document
- Be specific to the indicators in the evidence base
- Highlight trends, not just one-year changes
- Use a clear government-planning tone
- Avoid generic filler and make the recommendations practical and direct`;
}
