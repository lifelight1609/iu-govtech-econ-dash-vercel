import AnalysisPageClient from "./analysis-client";
import { nations, years } from "@/lib/census";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<{ nation?: string; year?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const selectedNation = params.nation || nations[0] || "";
  const yearParam = Number(params.year || years[years.length - 1] || 2024);

  return <AnalysisPageClient selectedNation={selectedNation} yearParam={yearParam} />;
}
