"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Printer, RefreshCcw, Sparkles } from "lucide-react";
import { buildComparisonLines, buildSwotPrompt } from "@/lib/swot";
import { getFirstRow, getLatestRow, getRowForYear } from "@/lib/census";

type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

function parseAnalysis(text: string): Block[] {
  const lines = text.split(/\r?\n/);
  const blocks: Block[] = [];
  let buffer: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    const paragraph = buffer.join(" ").trim();
    if (paragraph) blocks.push({ type: "paragraph", text: paragraph });
    buffer = [];
  };

  const flushList = () => {
    if (listItems.length) blocks.push({ type: "list", items: listItems });
    listItems = [];
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: 3, text: line.slice(4).trim() });
      continue;
    }

    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: 2, text: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith("# ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: 1, text: line.slice(2).trim() });
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      flushParagraph();
      listItems.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }

    if (listItems.length) flushList();
    buffer.push(line);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function SectionCard({ children }: { children: ReactNode }) {
  return <section className="rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)] md:p-7">{children}</section>;
}

function renderBlocks(text: string) {
  const blocks = parseAnalysis(text);
  return (
    <div className="space-y-5">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
          return (
            <div key={`${block.text}-${index}`} className="rounded-[1.35rem] border border-slate-200 bg-slate-50 px-5 py-4 md:px-6">
              <Tag className={block.level === 1 ? "text-2xl font-bold text-slate-900" : block.level === 2 ? "text-xl font-semibold text-slate-900" : "text-lg font-semibold text-slate-900"}>
                {block.text}
              </Tag>
            </div>
          );
        }

        if (block.type === "list") {
          return (
            <SectionCard key={`list-${index}`}>
              <ul className="space-y-3 text-[15px] leading-7 text-slate-700 md:text-[16px]">
                {block.items.map((item, itemIndex) => (
                  <li key={`${item}-${itemIndex}`} className="flex gap-3 rounded-xl bg-slate-50 px-4 py-3">
                    <span className="mt-2 h-2 w-2 flex-none rounded-full bg-blue-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          );
        }

        return (
          <SectionCard key={`p-${index}`}>
            <p className="whitespace-pre-wrap text-[15px] leading-8 text-slate-700 md:text-[16px]">{block.text}</p>
          </SectionCard>
        );
      })}
    </div>
  );
}

function getAnalysisRequestCache() {
  if (typeof window === "undefined") return new Set<string>();
  const globalWindow = window as Window & { __cedsSwotRequestKeys?: Set<string> };
  if (!globalWindow.__cedsSwotRequestKeys) {
    globalWindow.__cedsSwotRequestKeys = new Set<string>();
  }
  return globalWindow.__cedsSwotRequestKeys;
}

export default function AnalysisPageClient({
  selectedNation,
  yearParam,
}: {
  selectedNation: string;
  yearParam: number;
}) {
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [provider, setProvider] = useState("");

  const comparisonLines = useMemo(() => {
    const firstRow = getFirstRow(selectedNation);
    const latestRow = getLatestRow(selectedNation);
    return buildComparisonLines(firstRow, latestRow);
  }, [selectedNation]);

  const snapshotYear = useMemo(() => {
    const row = getRowForYear(selectedNation, yearParam);
    return row ? String(row.Year) : String(yearParam);
  }, [selectedNation, yearParam]);

  useEffect(() => {
    const requestKey = `${selectedNation}:${snapshotYear}`;
    const requestCache = getAnalysisRequestCache();
    if (requestCache.has(requestKey)) return;
    requestCache.add(requestKey);

    async function run() {
      if (!selectedNation || !comparisonLines.length) {
        setError("No analysis data is available for the selected tribal nation.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setText("");
      setProvider("");

      try {
        const prompt = buildSwotPrompt(selectedNation, comparisonLines);
        const response = await fetch("/api/swot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt })
        });
        const providerHeader = response.headers.get("x-llm-provider") || "";
        const payload = (await response.json().catch(() => ({}))) as { text?: string; error?: string };

        if (!response.ok) {
          throw new Error(payload.error || `Request failed with status ${response.status}`);
        }
        if (!payload.text) {
          throw new Error("No analysis text was returned.");
        }

        setText(payload.text);
        setProvider(providerHeader);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to generate analysis.");
      } finally {
        setLoading(false);
      }
    }

    void run();
  }, [comparisonLines, selectedNation, snapshotYear]);

  const blocks = useMemo(() => (text ? renderBlocks(text) : null), [text]);

  function handleExportPdf() {
    window.print();
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_15%_8%,rgba(59,130,246,0.12),transparent_24%),radial-gradient(circle_at_85%_8%,rgba(16,185,129,0.1),transparent_22%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-4 text-slate-900 md:px-6 lg:px-8 xl:px-10">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
        <header className="rounded-[2rem] border border-slate-200 bg-white/92 p-5 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  <Bot className="h-3.5 w-3.5" />
                  AI Powered Analysis
                </span>
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {provider ? provider : "Generating"}
                </span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-5xl">
                {selectedNation} CEDS Economic Dashboard Analysis
              </h1>
              <p className="max-w-4xl text-sm leading-7 text-slate-600 md:text-base">
                Detailed strategy narrative for {selectedNation}, prepared from the indicator evidence below and tailored for CEDS drafting. Snapshot year: {snapshotYear}.
              </p>
            </div>

            <div className="no-print flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Export PDF
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to dashboard
              </Link>
            </div>
          </div>
        </header>

        <section className="analysis-layout grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] print:block">
          <article className="analysis-article min-h-[78vh] rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)] md:p-8 lg:p-10">
            {loading ? (
              <div className="flex h-full min-h-[68vh] items-center justify-center rounded-[1.75rem] border border-blue-100 bg-gradient-to-br from-blue-50 to-violet-50 p-8 text-center">
                <div>
                  <RefreshCcw className="mx-auto h-7 w-7 animate-spin text-blue-600" />
                  <p className="mt-4 text-lg font-semibold text-slate-900">Generating analysis...</p>
                  <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
                    The dashboard is preparing a longer CEDS-style narrative. The analysis page is designed to hold a fuller response without truncation.
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="rounded-[1.75rem] border border-rose-200 bg-rose-50 p-6 text-rose-900">
                <p className="text-lg font-semibold text-slate-900">Could not generate analysis</p>
                <p className="mt-2 text-sm leading-7 text-rose-900/90">{error}</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-[1.75rem] border border-slate-200 bg-gradient-to-r from-blue-50 via-white to-violet-50 p-5 md:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Strategic narrative</p>
                      <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-600 md:text-base">
                        A longer, CEDS-ready summary designed for stakeholder review, board decks, and planning documents.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm">
                      <Sparkles className="h-4 w-4 text-violet-600" />
                      Full-page analysis view
                    </div>
                  </div>
                </div>
                {blocks}
              </div>
            )}
          </article>

          <aside className="no-print space-y-4 xl:sticky xl:top-6 xl:self-start">
            <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">How to use</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Use this analysis directly in narrative sections of a CEDS plan, stakeholder briefing, or board memo.
              </p>
            </div>

            <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Evidence basis</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {comparisonLines.slice(0, 5).map((line) => (
                  <li key={line} className="rounded-xl bg-slate-50 px-3 py-2">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
