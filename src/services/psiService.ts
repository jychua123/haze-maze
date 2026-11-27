import {
  AirQualitySnapshot,
  HourlyPoint,
  RegionId,
  RegionStationData,
  ScenarioPreset,
  ServerlessPsiApiPayload,
} from '../types/airQuality';

export const REGION_ORDER: RegionId[] = ['north', 'central', 'east', 'west', 'south'];

interface RegionStaticConfig {
  id: RegionId;
  name: string;
  planningAreas: string[];
  coordinates: { latitude: number; longitude: number };
  mapPosition: { x: number; y: number };
}

export const SINGAPORE_REGIONS: Record<RegionId, RegionStaticConfig> = {
  north: {
    id: 'north',
    name: 'North',
    planningAreas: ['Woodlands', 'Yishun', 'Sembawang', 'Mandai'],
    coordinates: { latitude: 1.41803, longitude: 103.82 },
    mapPosition: { x: 412, y: 120 },
  },
  south: {
    id: 'south',
    name: 'South',
    planningAreas: ['Marina South', 'Sentosa', 'Bukit Merah', 'HarbourFront'],
    coordinates: { latitude: 1.29587, longitude: 103.82 },
    mapPosition: { x: 405, y: 318 },
  },
  east: {
    id: 'east',
    name: 'East',
    planningAreas: ['Tampines', 'Bedok', 'Pasir Ris', 'Changi'],
    coordinates: { latitude: 1.35735, longitude: 103.94 },
    mapPosition: { x: 604, y: 212 },
  },
  west: {
    id: 'west',
    name: 'West',
    planningAreas: ['Jurong West', 'Jurong East', 'Choa Chu Kang', 'Tuas'],
    coordinates: { latitude: 1.35735, longitude: 103.7 },
    mapPosition: { x: 204, y: 224 },
  },
  central: {
    id: 'central',
    name: 'Central',
    planningAreas: ['Bishan', 'Toa Payoh', 'Novena', 'Orchard'],
    coordinates: { latitude: 1.35735, longitude: 103.82 },
    mapPosition: { x: 420, y: 224 },
  },
};

function formatSgtTime(date: Date): string {
  return new Intl.DateTimeFormat('en-SG', {
    timeZone: 'Asia/Singapore',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function formatSgtHour(date: Date): string {
  const sgt = new Intl.DateTimeFormat('en-SG', {
    timeZone: 'Asia/Singapore',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${sgt.slice(0, 2)}:00`;
}

function build24hSeries(
  now: Date,
  currentPsi: number,
  currentPm25: number,
  curveOffsets: number[]
): HourlyPoint[] {
  const points: HourlyPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const pointDate = new Date(now.getTime() - i * 3600 * 1000);
    const idx = 23 - i;
    const offset = curveOffsets[idx] ?? 0;
    const psiVal = Math.max(12, Math.round(currentPsi + offset));
    const pm25Val = Math.max(4, Math.round(currentPm25 + offset * 0.65));

    points.push({
      hourLabel: formatSgtHour(pointDate),
      isoTimestamp: pointDate.toISOString(),
      psi24h: psiVal,
      pm25Hourly: pm25Val,
    });
  }
  return points;
}

const SCENARIO_CURVES: Record<Exclude<ScenarioPreset, 'live'>, Record<RegionId, number[]>> = {
  baseline: {
    north: [-4, -5, -4, -3, -2, -2, 0, 2, 3, 2, 1, 0, -1, -2, -1, 1, 2, 3, 2, 1, 1, 0, 0, 0],
    central: [-3, -4, -4, -3, -2, -1, 0, 1, 2, 2, 1, 1, 0, -1, 0, 1, 2, 2, 1, 1, 0, 0, 0, 0],
    east: [-5, -6, -5, -4, -3, -2, -1, 0, 1, 1, 0, -1, -2, -2, -1, 0, 1, 2, 1, 1, 0, 0, 0, 0],
    west: [-3, -3, -2, -1, 0, 1, 2, 3, 4, 3, 2, 1, 1, 0, 1, 2, 3, 2, 2, 1, 1, 0, 0, 0],
    south: [-4, -4, -3, -3, -2, -1, 0, 1, 2, 1, 1, 0, -1, -1, 0, 1, 2, 1, 1, 0, 0, 0, 0, 0],
  },
  moderate_haze: {
    north: [-26, -24, -22, -20, -18, -16, -15, -12, -10, -8, -7, -6, -5, -5, -4, -3, -2, -1, -1, 0, 1, 0, 0, 0],
    central: [-30, -28, -25, -23, -20, -18, -15, -13, -11, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 0, 1, 1, 0, 0],
    east: [-24, -22, -20, -18, -17, -15, -13, -11, -10, -8, -7, -6, -5, -4, -3, -2, -2, -1, 0, 0, 0, 0, 0, 0],
    west: [-34, -31, -28, -25, -22, -19, -16, -14, -12, -10, -9, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 1, 0, 0],
    south: [-32, -29, -27, -24, -21, -18, -16, -13, -11, -9, -8, -7, -6, -4, -3, -2, -1, -1, 0, 1, 1, 0, 0, 0],
  },
  severe_haze: {
    north: [-72, -68, -64, -58, -52, -46, -40, -35, -30, -26, -22, -19, -16, -14, -12, -10, -8, -6, -4, -3, -2, -1, 0, 0],
    central: [-78, -73, -68, -62, -55, -48, -42, -37, -32, -27, -23, -19, -16, -14, -12, -10, -7, -5, -3, -2, -1, 0, 0, 0],
    east: [-66, -62, -58, -53, -48, -43, -38, -33, -28, -24, -20, -17, -14, -12, -10, -8, -6, -4, -3, -2, -1, 0, 0, 0],
    west: [-84, -79, -74, -67, -60, -53, -46, -40, -35, -30, -25, -21, -18, -15, -12, -9, -6, -4, -2, -1, 0, 1, 0, 0],
    south: [-80, -75, -70, -64, -57, -50, -44, -38, -33, -28, -24, -20, -17, -14, -11, -8, -6, -4, -2, -1, 0, 0, 0, 0],
  },
};

export function createSimulatedSnapshot(
  scenario: Exclude<ScenarioPreset, 'live'>,
  jitterSeed = 0
): AirQualitySnapshot {
  const now = new Date();
  const jitter = (idx: number) => ((jitterSeed * 7 + idx * 3) % 5) - 2;

  const presets: Record<
    Exclude<ScenarioPreset, 'live'>,
    {
      wind: AirQualitySnapshot['wind'];
      readings: Record<
        RegionId,
        {
          psi24h: number;
          pm25Hourly: number;
          pm10_24h: number;
          o3_8hMax: number;
          so2_24h: number;
          no2HourlyMax: number;
          co8hMax: number;
          delta1h: number;
          dominantPollutant: RegionStationData['dominantPollutant'];
        }
      >;
    }
  > = {
    baseline: {
      wind: {
        directionDegrees: 38,
        compassLabel: 'NE',
        monsoonPhase: 'Northeast Monsoon',
        speedKmh: 16,
        visibilityKm: 18.4,
        humidityPct: 78,
        temperatureC: 29.8,
      },
      readings: {
        north: { psi24h: 46, pm25Hourly: 14, pm10_24h: 26, o3_8hMax: 62, so2_24h: 6, no2HourlyMax: 28, co8hMax: 0.42, delta1h: -1, dominantPollutant: 'PM2.5' },
        central: { psi24h: 44, pm25Hourly: 13, pm10_24h: 24, o3_8hMax: 58, so2_24h: 5, no2HourlyMax: 31, co8hMax: 0.45, delta1h: 0, dominantPollutant: 'PM2.5' },
        east: { psi24h: 41, pm25Hourly: 11, pm10_24h: 22, o3_8hMax: 54, so2_24h: 5, no2HourlyMax: 24, co8hMax: 0.36, delta1h: -1, dominantPollutant: 'O3' },
        west: { psi24h: 53, pm25Hourly: 18, pm10_24h: 33, o3_8hMax: 66, so2_24h: 9, no2HourlyMax: 35, co8hMax: 0.51, delta1h: 2, dominantPollutant: 'PM2.5' },
        south: { psi24h: 48, pm25Hourly: 15, pm10_24h: 28, o3_8hMax: 60, so2_24h: 7, no2HourlyMax: 29, co8hMax: 0.44, delta1h: 1, dominantPollutant: 'PM2.5' },
      },
    },
    moderate_haze: {
      wind: {
        directionDegrees: 214,
        compassLabel: 'SW',
        monsoonPhase: 'Southwest Monsoon',
        speedKmh: 11,
        visibilityKm: 6.2,
        humidityPct: 71,
        temperatureC: 31.4,
      },
      readings: {
        north: { psi24h: 94, pm25Hourly: 52, pm10_24h: 82, o3_8hMax: 86, so2_24h: 11, no2HourlyMax: 39, co8hMax: 0.88, delta1h: 4, dominantPollutant: 'PM2.5' },
        central: { psi24h: 108, pm25Hourly: 64, pm10_24h: 94, o3_8hMax: 92, so2_24h: 12, no2HourlyMax: 44, co8hMax: 0.96, delta1h: 6, dominantPollutant: 'PM2.5' },
        east: { psi24h: 89, pm25Hourly: 48, pm10_24h: 76, o3_8hMax: 81, so2_24h: 10, no2HourlyMax: 36, co8hMax: 0.81, delta1h: 3, dominantPollutant: 'PM2.5' },
        west: { psi24h: 124, pm25Hourly: 79, pm10_24h: 112, o3_8hMax: 98, so2_24h: 16, no2HourlyMax: 48, co8hMax: 1.12, delta1h: 8, dominantPollutant: 'PM2.5' },
        south: { psi24h: 115, pm25Hourly: 71, pm10_24h: 103, o3_8hMax: 94, so2_24h: 14, no2HourlyMax: 45, co8hMax: 1.04, delta1h: 5, dominantPollutant: 'PM2.5' },
      },
    },
    severe_haze: {
      wind: {
        directionDegrees: 226,
        compassLabel: 'SW',
        monsoonPhase: 'Southwest Monsoon (Stagnant)',
        speedKmh: 6,
        visibilityKm: 1.8,
        humidityPct: 65,
        temperatureC: 32.6,
      },
      readings: {
        north: { psi24h: 196, pm25Hourly: 164, pm10_24h: 182, o3_8hMax: 114, so2_24h: 19, no2HourlyMax: 52, co8hMax: 1.62, delta1h: 9, dominantPollutant: 'PM2.5' },
        central: { psi24h: 214, pm25Hourly: 186, pm10_24h: 204, o3_8hMax: 121, so2_24h: 21, no2HourlyMax: 58, co8hMax: 1.78, delta1h: 12, dominantPollutant: 'PM2.5' },
        east: { psi24h: 182, pm25Hourly: 149, pm10_24h: 168, o3_8hMax: 108, so2_24h: 17, no2HourlyMax: 49, co8hMax: 1.48, delta1h: 7, dominantPollutant: 'PM2.5' },
        west: { psi24h: 238, pm25Hourly: 212, pm10_24h: 229, o3_8hMax: 129, so2_24h: 26, no2HourlyMax: 63, co8hMax: 1.94, delta1h: 14, dominantPollutant: 'PM2.5' },
        south: { psi24h: 226, pm25Hourly: 198, pm10_24h: 216, o3_8hMax: 124, so2_24h: 23, no2HourlyMax: 60, co8hMax: 1.85, delta1h: 11, dominantPollutant: 'PM2.5' },
      },
    },
  };

  const selected = presets[scenario];
  const regions = {} as Record<RegionId, RegionStationData>;

  let minPsi = Infinity;
  let maxPsi = -Infinity;
  let minPm25 = Infinity;
  let maxPm25 = -Infinity;

  REGION_ORDER.forEach((regionId, index) => {
    const cfg = SINGAPORE_REGIONS[regionId];
    const base = selected.readings[regionId];
    const adj = jitterSeed === 0 ? 0 : jitter(index);
    const psi24h = Math.max(10, base.psi24h + adj);
    const pm25Hourly = Math.max(4, base.pm25Hourly + adj);

    minPsi = Math.min(minPsi, psi24h);
    maxPsi = Math.max(maxPsi, psi24h);
    minPm25 = Math.min(minPm25, pm25Hourly);
    maxPm25 = Math.max(maxPm25, pm25Hourly);

    regions[regionId] = {
      id: regionId,
      name: cfg.name,
      planningAreas: cfg.planningAreas,
      coordinates: cfg.coordinates,
      mapPosition: cfg.mapPosition,
      delta1h: base.delta1h,
      dominantPollutant: base.dominantPollutant,
      current: {
        psi24h,
        pm25Hourly,
        pm25SubIndex: psi24h,
        pm10SubIndex: Math.round(base.pm10_24h * 0.72),
        pm10_24h: base.pm10_24h,
        o3SubIndex: Math.round(base.o3_8hMax * 0.45),
        o3_8hMax: base.o3_8hMax,
        so2SubIndex: Math.round(base.so2_24h * 0.65),
        so2_24h: base.so2_24h,
        no2HourlyMax: base.no2HourlyMax,
        coSubIndex: Math.round(base.co8hMax * 10),
        co8hMax: base.co8hMax,
      },
      hourlyTrend: build24hSeries(
        now,
        psi24h,
        pm25Hourly,
        SCENARIO_CURVES[scenario][regionId]
      ),
    };
  });

  return {
    sourceMode: 'simulated',
    scenario,
    updatedAtIso: now.toISOString(),
    updatedAtSgt: `${formatSgtTime(now)} SGT`,
    nationalPsiRange: { min: minPsi, max: maxPsi },
    nationalPm25Range: { min: minPm25, max: maxPm25 },
    wind: selected.wind,
    regions,
  };
}

function resolveDominantPollutant(
  readings: Record<string, Record<RegionId, number>>,
  regionId: RegionId
): RegionStationData['dominantPollutant'] {
  const candidates: Array<{
    key: RegionStationData['dominantPollutant'];
    value: number;
  }> = [
    { key: 'PM2.5', value: readings.pm25_sub_index?.[regionId] ?? 0 },
    { key: 'PM10', value: readings.pm10_sub_index?.[regionId] ?? 0 },
    { key: 'O3', value: readings.o3_sub_index?.[regionId] ?? 0 },
    { key: 'SO2', value: readings.so2_sub_index?.[regionId] ?? 0 },
    { key: 'CO', value: readings.co_sub_index?.[regionId] ?? 0 },
  ];

  candidates.sort((a, b) => b.value - a.value);
  return candidates[0]?.key ?? 'PM2.5';
}

export function mapServerlessPsiPayload(
  payload: ServerlessPsiApiPayload
): AirQualitySnapshot {
  const r = payload.latestItem.readings;
  const updatedDate = new Date(
    payload.updatedTimestamp || payload.timestamp || Date.now()
  );

  const metaByRegion = new Map(
    payload.regionMetadata.map((item) => [item.name, item.labelLocation])
  );

  const regions = {} as Record<RegionId, RegionStationData>;
  let minPsi = Infinity;
  let maxPsi = -Infinity;
  let minPm25 = Infinity;
  let maxPm25 = -Infinity;

  const history =
    payload.hourlyHistory.length > 0 ? payload.hourlyHistory : [payload.latestItem];

  for (const regionId of REGION_ORDER) {
    const cfg = SINGAPORE_REGIONS[regionId];
    const psi24h = r.psi_twenty_four_hourly?.[regionId] ?? 0;
    const pm25Hourly = r.pm25_twenty_four_hourly?.[regionId] ?? 0;

    minPsi = Math.min(minPsi, psi24h);
    maxPsi = Math.max(maxPsi, psi24h);
    minPm25 = Math.min(minPm25, pm25Hourly);
    maxPm25 = Math.max(maxPm25, pm25Hourly);

    const hourlyTrend: HourlyPoint[] = history.map((item) => {
      const dt = new Date(item.timestamp);
      return {
        hourLabel: formatSgtHour(dt),
        isoTimestamp: item.timestamp,
        psi24h: item.readings.psi_twenty_four_hourly?.[regionId] ?? psi24h,
        pm25Hourly: item.readings.pm25_twenty_four_hourly?.[regionId] ?? pm25Hourly,
      };
    });

    const latestTrendVal =
      hourlyTrend[hourlyTrend.length - 1]?.psi24h ?? psi24h;
    const prevTrendVal =
      hourlyTrend.length >= 2
        ? hourlyTrend[hourlyTrend.length - 2].psi24h
        : latestTrendVal;

    regions[regionId] = {
      id: regionId,
      name: cfg.name,
      planningAreas: cfg.planningAreas,
      coordinates: metaByRegion.get(regionId) ?? cfg.coordinates,
      mapPosition: cfg.mapPosition,
      delta1h: latestTrendVal - prevTrendVal,
      dominantPollutant: resolveDominantPollutant(r, regionId),
      current: {
        psi24h,
        pm25Hourly,
        pm25SubIndex: r.pm25_sub_index?.[regionId] ?? psi24h,
        pm10SubIndex: r.pm10_sub_index?.[regionId] ?? 0,
        pm10_24h: r.pm10_twenty_four_hourly?.[regionId] ?? 0,
        o3SubIndex: r.o3_sub_index?.[regionId] ?? 0,
        o3_8hMax: r.o3_eight_hour_max?.[regionId] ?? 0,
        so2SubIndex: r.so2_sub_index?.[regionId] ?? 0,
        so2_24h: r.so2_twenty_four_hourly?.[regionId] ?? 0,
        no2HourlyMax: r.no2_one_hour_max?.[regionId] ?? 0,
        coSubIndex: r.co_sub_index?.[regionId] ?? 0,
        co8hMax: r.co_eight_hour_max?.[regionId] ?? 0,
      },
      hourlyTrend,
    };
  }

  return {
    sourceMode: 'api',
    scenario: 'live',
    updatedAtIso: updatedDate.toISOString(),
    updatedAtSgt: `${formatSgtTime(updatedDate)} SGT`,
    nationalPsiRange: { min: minPsi, max: maxPsi },
    nationalPm25Range: { min: minPm25, max: maxPm25 },
    wind: {
      directionDegrees: 38,
      compassLabel: 'NE',
      monsoonPhase: 'Live data.gov.sg Feed',
      speedKmh: 15,
      visibilityKm: maxPsi > 150 ? 3.2 : maxPsi > 100 ? 7.5 : 16.0,
      humidityPct: 76,
      temperatureC: 30.2,
    },
    regions,
  };
}

export async function fetchLivePsiSnapshot(): Promise<AirQualitySnapshot> {
  const response = await fetch('/api/psi', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let message = `Unable to reach /api/psi (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(message);
  }

  const payload = (await response.json()) as ServerlessPsiApiPayload;
  return mapServerlessPsiPayload(payload);
}

export async function fetchAirQualitySnapshot(
  scenario: ScenarioPreset,
  jitterSeed = 0
): Promise<AirQualitySnapshot> {
  if (scenario === 'live') {
    return fetchLivePsiSnapshot();
  }
  await new Promise((resolve) => setTimeout(resolve, 140));
  return createSimulatedSnapshot(scenario, jitterSeed);
}
