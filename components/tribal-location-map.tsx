"use client";

import { useMemo } from "react";
import { ExternalLink, MapPinned } from "lucide-react";

type LocationInfo = {
  label: string;
  subtitle: string;
  address: string;
  coords: { lat: number; lon: number };
};

const nationLocations: Record<string, LocationInfo> = {
  "Cherokee Nation, OK": {
    label: "Cherokee Nation",
    subtitle: "Tahlequah, Oklahoma",
    address: "W.W. Keeler Tribal Complex, 17675 S Muskogee Ave, Tahlequah, OK 74464",
    coords: { lat: 35.9139, lon: -94.9613 },
  },
  "Cherokee OTSA, OK": {
    label: "Cherokee Nation",
    subtitle: "Tahlequah, Oklahoma",
    address: "W.W. Keeler Tribal Complex, 17675 S Muskogee Ave, Tahlequah, OK 74464",
    coords: { lat: 35.9139, lon: -94.9613 },
  },
  "White Earth Nation, MN": {
    label: "White Earth Nation",
    subtitle: "Ogema, Minnesota",
    address: "White Earth Tribal Headquarters, 35500 Eagle View Road, Ogema, MN 56569",
    coords: { lat: 47.0859, lon: -95.8602 },
  },
};

function buildEmbedUrl(lat: number, lon: number) {
  const bbox = [-125, 24, -66, 50];
  const [west, south, east, north] = bbox;
  const params = new URLSearchParams({
    bbox: `${west},${south},${east},${north}`,
    layer: "mapnik",
    marker: `${lat},${lon}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;
}

export function getNationLocation(nation: string) {
  return nationLocations[nation] ?? nationLocations["Cherokee Nation, OK"];
}

export default function TribalLocationMap({ selectedNation }: { selectedNation: string }) {
  const info = useMemo(() => getNationLocation(selectedNation), [selectedNation]);
  const src = useMemo(() => buildEmbedUrl(info.coords.lat, info.coords.lon), [info.coords.lat, info.coords.lon]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-[0_14px_36px_rgba(15,23,42,0.08)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-cyan-50 px-3.5 py-2.5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-slate-500">Selected tribal location</p>
          <div className="mt-1 flex items-center gap-2 text-slate-900">
            <MapPinned className="h-4 w-4 text-cyan-600" />
            <p className="text-sm font-semibold">{info.label}</p>
          </div>
        </div>
        <a
          href={`https://www.openstreetmap.org/?mlat=${info.coords.lat}&mlon=${info.coords.lon}#map=5/${info.coords.lat}/${info.coords.lon}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          Open map
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="flex-1 bg-slate-100 p-1.5">
        <div className="flex h-full flex-col overflow-hidden rounded-[1rem] border border-slate-200 bg-white">
          <iframe
            title={`${info.label} map`}
            src={src}
            className="h-[170px] w-full flex-none md:h-[180px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>

      <div className="space-y-1 px-3.5 py-2.5 text-sm text-slate-600">
        <p className="font-medium text-slate-800">{info.subtitle}</p>
        <p className="leading-6">{info.address}</p>
      </div>
    </div>
  );
}
