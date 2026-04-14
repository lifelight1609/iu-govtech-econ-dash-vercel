import AnalysisPageClient from "./analysis-client";
import { nations, years } from "@/lib/census";
import { agbioYears } from "@/lib/agbio";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<{ mode?: string; nation?: string; geography?: string; year?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const mode = params.mode === "agbio" ? "agbio" : "tribal";
  const selectedName =
    mode === "agbio"
      ? params.geography || "Indiana"
      : params.nation || nations[0] || "";
  const yearParam = Number(
    params.year || (mode === "agbio" ? agbioYears[agbioYears.length - 1] : years[years.length - 1] || 2024)
  );

  return <AnalysisPageClient mode={mode} selectedName={selectedName} yearParam={yearParam} />;
}
