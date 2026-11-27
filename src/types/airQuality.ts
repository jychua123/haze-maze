export type RegionId = 'north' | 'south' | 'east' | 'west' | 'central';

export type PsiBandKey =
  | 'good'
  | 'moderate'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export type Pm25BandKey = 'normal' | 'elevated' | 'high' | 'very_high';

export type ScenarioPreset = 'baseline' | 'moderate_haze' | 'severe_haze';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface PollutantReadings {
  psi24h: number;
  pm25Hourly: number; // µg/m³ (1-hour concentration)
  pm25SubIndex: number;
  pm10SubIndex: number;
  pm10_24h: number; // µg/m³
  o3SubIndex: number;
  o3_8hMax: number; // µg/m³
  so2SubIndex: number;
  so2_24h: number; // µg/m³
  no2HourlyMax: number; // µg/m³
  coSubIndex: number;
  co8hMax: number; // mg/m³
}

export interface HourlyPoint {
  hourLabel: string; // e.g. "14:00"
  isoTimestamp: string;
  psi24h: number;
  pm25Hourly: number;
}

export interface RegionStationData {
  id: RegionId;
  name: string;
  planningAreas: string[];
  coordinates: Coordinates;
  mapPosition: { x: number; y: number }; // SVG viewBox 0..800 x 0..480
  current: PollutantReadings;
  delta1h: number;
  dominantPollutant: 'PM2.5' | 'PM10' | 'O3' | 'SO2' | 'CO' | 'NO2';
  hourlyTrend: HourlyPoint[];
}

export interface WindTelemetry {
  directionDegrees: number; // Meteorological direction wind is blowing FROM (e.g. 215 = SSW)
  compassLabel: string; // e.g. "SSW"
  monsoonPhase: string; // e.g. "Southwest Monsoon"
  speedKmh: number;
  visibilityKm: number;
  humidityPct: number;
  temperatureC: number;
}

export interface AirQualitySnapshot {
  sourceMode: 'simulated' | 'api';
  scenario: ScenarioPreset;
  updatedAtIso: string;
  updatedAtSgt: string;
  nationalPsiRange: { min: number; max: number };
  nationalPm25Range: { min: number; max: number };
  wind: WindTelemetry;
  regions: Record<RegionId, RegionStationData>;
}

/**
 * Shape matching Singapore NEA / data.gov.sg v1/environment/psi payload
 * so connecting the live endpoint later requires only swapping the fetcher.
 */
export interface NeaPsiApiResponse {
  region_metadata: Array<{
    name: RegionId | 'national';
    label_location: Coordinates;
  }>;
  items: Array<{
    timestamp: string;
    update_timestamp: string;
    readings: {
      o3_sub_index: Record<RegionId | 'national', number>;
      pm10_twenty_four_hourly: Record<RegionId | 'national', number>;
      pm10_sub_index: Record<RegionId | 'national', number>;
      co_sub_index: Record<RegionId | 'national', number>;
      pm25_twenty_four_hourly: Record<RegionId | 'national', number>;
      so2_sub_index: Record<RegionId | 'national', number>;
      co_eight_hour_max: Record<RegionId | 'national', number>;
      no2_one_hour_max: Record<RegionId | 'national', number>;
      so2_twenty_four_hourly: Record<RegionId | 'national', number>;
      pm25_sub_index: Record<RegionId | 'national', number>;
      psi_twenty_four_hourly: Record<RegionId | 'national', number>;
      o3_eight_hour_max: Record<RegionId | 'national', number>;
    };
  }>;
  api_info: {
    status: string;
  };
}
