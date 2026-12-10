import { getDb } from '../db/schema.js';

export interface LocationTimeResult {
  locationScore: number;
  timeScore: number;
  explanation: string;
  hasDiscrepancy: boolean;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function runLocationTimeInvestigator(params: {
  lostLocation: string;
  foundLocation: string;
  lostDate: string;
  lostTime?: string | null;
  foundDate: string;
  foundTime?: string | null;
}): LocationTimeResult {
  const db = getDb();
  let locationScore = 40;
  let locReason = '';
  let hasDiscrepancy = false;

  if (params.lostLocation.toLowerCase() === params.foundLocation.toLowerCase()) {
    locationScore = 98;
    locReason = `Exact location match (${params.lostLocation})`;
  } else {
    const locA = db.prepare(`SELECT * FROM campus_locations WHERE LOWER(name) = LOWER(?)`).get(params.lostLocation) as any;
    const locB = db.prepare(`SELECT * FROM campus_locations WHERE LOWER(name) = LOWER(?)`).get(params.foundLocation) as any;

    if (locA && locB) {
      const nearbyA: string[] = JSON.parse(locA.nearby_locations || '[]');
      if (nearbyA.some((n) => n.toLowerCase() === locB.name.toLowerCase())) {
        locationScore = 78;
        locReason = `Adjacent campus zones (${locA.name} ↔ ${locB.name})`;
      } else if (locA.latitude && locB.latitude) {
        const dist = Math.round(haversineMeters(locA.latitude, locA.longitude, locB.latitude, locB.longitude));
        locationScore = Math.max(20, Math.min(85, Math.round(100 - dist / 6)));
        locReason = `${dist}m apart (${locA.name} vs ${locB.name})`;
        if (dist > 200) hasDiscrepancy = true;
      } else {
        locationScore = 35;
        locReason = `Distant campus locations (${params.lostLocation} vs ${params.foundLocation})`;
        hasDiscrepancy = true;
      }
    } else {
      locationScore = 35;
      locReason = `Different locations (${params.lostLocation} vs ${params.foundLocation})`;
      hasDiscrepancy = true;
    }
  }

  // Time calculation
  let timeScore = 50;
  let timeReason = '';
  try {
    const lostDt = new Date(`${params.lostDate}T${params.lostTime || '12:00'}:00`);
    const foundDt = new Date(`${params.foundDate}T${params.foundTime || '12:00'}:00`);
    const diffHours = (foundDt.getTime() - lostDt.getTime()) / (1000 * 60 * 60);

    if (diffHours < -12) {
      // Found significantly before reported lost
      timeScore = 20;
      timeReason = `Found ${Math.abs(Math.round(diffHours))}h before reported lost date`;
      hasDiscrepancy = true;
    } else {
      const absHours = Math.abs(diffHours);
      if (absHours <= 2) {
        timeScore = 96;
        timeReason = `Within ${Math.max(10, Math.round(absHours * 60))} minutes`;
      } else if (absHours <= 12) {
        timeScore = 84;
        timeReason = `Same day (${Math.round(absHours)}h apart)`;
      } else if (absHours <= 48) {
        timeScore = 62;
        timeReason = `${Math.round(absHours)}h time gap`;
      } else {
        const days = Math.round(absHours / 24);
        timeScore = Math.max(15, 55 - days * 6);
        timeReason = `${days} days apart`;
        hasDiscrepancy = true;
      }
    }
  } catch {
    timeScore = 50;
    timeReason = 'Approximate date comparison';
  }

  return {
    locationScore: Math.round(locationScore * 10) / 10,
    timeScore: Math.round(timeScore * 10) / 10,
    explanation: `${locReason}; ${timeReason}.`,
    hasDiscrepancy,
  };
}
