"use client";

import { useMemo } from "react";
import { ExternalLink, MapPinned } from "lucide-react";

type Coordinates = { lat: number; lon: number };

type LocationMapProps = {
  title?: string;
  label?: string;
  subtitle?: string;
  address?: string;
  coords: Coordinates;
  openMapUrl?: string;
  bbox?: [number, number, number, number];
  compact?: boolean;
};

function buildEmbedUrl(lat: number, lon: number, bbox: [number, number, number, number]) {
  const [west, south, east, north] = bbox;
  const params = new URLSearchParams({
    bbox: `${west},${south},${east},${north}`,
    marker: `${lat},${lon}`,
    layer: "mapnik",
  });
  return `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;
}

export default function LocationMap({
  title,
  label,
  subtitle,
  address,
  coords,
  openMapUrl,
  bbox = [-125, 24, -66, 50],
  compact = false,
}: LocationMapProps) {
  const src = useMemo(() => buildEmbedUrl(coords.lat, coords.lon, bbox), [coords.lat, coords.lon, bbox]);
  const mapHref = openMapUrl ?? `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=5/${coords.lat}/${coords.lon}`;
  const showHeader = !compact && (title || label);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-[0_14px_36px_rgba(15,23,42,0.08)]">
      {showHeader ? (
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-cyan-50 px-3.5 py-2.5">
          <div>
            {title ? <p className="text-[10px] uppercase tracking-[0.3em] text-slate-500">{title}</p> : null}
            {label ? (
              <div className="mt-1 flex items-center gap-2 text-slate-900">
                <MapPinned className="h-4 w-4 text-cyan-600" />
                <p className="text-sm font-semibold">{label}</p>
              </div>
            ) : null}
          </div>

          <a
            href={mapHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            Open map
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}

      <div className={compact ? "relative flex-1 bg-slate-100 p-1.5" : "flex-1 bg-slate-100 p-1.5"}>
        {compact ? (
          <a
            href={mapHref}
            target="_blank"
            rel="noreferrer"
            className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
          >
            Open map
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
        <div className="flex h-full flex-col overflow-hidden rounded-[1rem] border border-slate-200 bg-white">
          <iframe
            title={`${label ?? title ?? "map"} map`}
            src={src}
            className={compact ? "h-[300px] w-full flex-none md:h-[340px]" : "h-[220px] w-full flex-none md:h-[240px]"}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>

      {!compact && subtitle && address ? (
        <div className="space-y-1 px-3.5 py-2.5 text-sm text-slate-600">
          <p className="font-medium text-slate-800">{subtitle}</p>
          <p className="leading-6">{address}</p>
        </div>
      ) : null}
    </div>
  );
}
