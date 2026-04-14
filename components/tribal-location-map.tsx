"use client";

import LocationMap from "./location-map";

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
  "Navajo Nation, AZ": {
    label: "Navajo Nation",
    subtitle: "Window Rock, Arizona",
    address: "Office of the President, 100 Parkway, Window Rock, AZ 86515",
    coords: { lat: 35.6752, lon: -109.0538 },
  },
  "Chikasaw OTSA, OK": {
    label: "Chickasaw Nation",
    subtitle: "Ada, Oklahoma",
    address: "Chickasaw Nation Headquarters, 520 E. Arlington, Ada, OK 74820",
    coords: { lat: 34.7745, lon: -96.6669 },
  },
  "Chickasaw OTSA, OK": {
    label: "Chickasaw Nation",
    subtitle: "Ada, Oklahoma",
    address: "Chickasaw Nation Headquarters, 520 E. Arlington, Ada, OK 74820",
    coords: { lat: 34.7745, lon: -96.6669 },
  },
  "Red Lake Reservation, MN": {
    label: "Red Lake Nation",
    subtitle: "Red Lake, Minnesota",
    address: "Red Lake Nation Government Center, 15484 Migizi Drive, Red Lake, MN 56671",
    coords: { lat: 47.878, lon: -95.025 },
  },
  "Nez Perce Reservation, ID": {
    label: "Nez Perce Tribe",
    subtitle: "Lapwai, Idaho",
    address: "Nez Perce Tribal Court, 222 Wildcat Avenue, Lapwai, ID 83540",
    coords: { lat: 46.403, lon: -116.804 },
  },
};

export function getNationLocation(nation: string) {
  return nationLocations[nation] ?? nationLocations["Cherokee Nation, OK"];
}

export default function TribalLocationMap({ selectedNation }: { selectedNation: string }) {
  const info = getNationLocation(selectedNation);

  return (
    <LocationMap
      title="Selected tribal location"
      label={info.label}
      subtitle={info.subtitle}
      address={info.address}
      coords={info.coords}
    />
  );
}
