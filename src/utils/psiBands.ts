import { Pm25BandKey, PsiBandKey } from '../types/airQuality';

export interface PsiBandMeta {
  key: PsiBandKey;
  label: string;
  rangeLabel: string;
  min: number;
  max: number | null;
  textClass: string;
  darkTextClass: string;
  surfaceClass: string;
  darkSurfaceClass: string;
  borderClass: string;
  darkBorderClass: string;
  hex: string;
  generalAdvisory: string;
  vulnerableAdvisory: string;
  maskGuidance: string;
  outdoorActivity: string;
}

export const NEA_PSI_BANDS: PsiBandMeta[] = [
  {
    key: 'good',
    label: 'Good',
    rangeLabel: '0–50',
    min: 0,
    max: 50,
    textClass: 'text-emerald-700',
    darkTextClass: 'dark:text-emerald-400',
    surfaceClass: 'bg-emerald-50',
    darkSurfaceClass: 'dark:bg-emerald-950/40',
    borderClass: 'border-emerald-200',
    darkBorderClass: 'dark:border-emerald-800/70',
    hex: '#16A34A',
    generalAdvisory: 'Normal outdoor activities can proceed without restriction.',
    vulnerableAdvisory: 'Normal outdoor activities for all age groups.',
    maskGuidance: 'No respiratory mask required.',
    outdoorActivity: 'All outdoor sports, school PE, and commutes unrestricted.',
  },
  {
    key: 'moderate',
    label: 'Moderate',
    rangeLabel: '51–100',
    min: 51,
    max: 100,
    textClass: 'text-sky-700',
    darkTextClass: 'dark:text-sky-400',
    surfaceClass: 'bg-sky-50',
    darkSurfaceClass: 'dark:bg-sky-950/40',
    borderClass: 'border-sky-200',
    darkBorderClass: 'dark:border-sky-800/70',
    hex: '#0284C7',
    generalAdvisory: 'Normal activities for the general public.',
    vulnerableAdvisory:
      'Persons with heart or lung conditions should monitor symptoms and keep relief medication nearby.',
    maskGuidance: 'Not generally required for short outdoor commutes.',
    outdoorActivity: 'Normal outdoor exercise; take water breaks during afternoon heat.',
  },
  {
    key: 'unhealthy',
    label: 'Unhealthy',
    rangeLabel: '101–200',
    min: 101,
    max: 200,
    textClass: 'text-amber-700',
    darkTextClass: 'dark:text-amber-400',
    surfaceClass: 'bg-amber-50',
    darkSurfaceClass: 'dark:bg-amber-950/40',
    borderClass: 'border-amber-200',
    darkBorderClass: 'dark:border-amber-800/70',
    hex: '#D97706',
    generalAdvisory: 'Reduce prolonged or strenuous outdoor physical exertion.',
    vulnerableAdvisory:
      'Elderly, pregnant women, children, and heart/lung patients should minimise outdoor exertion.',
    maskGuidance: 'Consider an N95 mask if spending extended hours outdoors.',
    outdoorActivity: 'Shift high-intensity workouts indoors and close street-facing windows.',
  },
  {
    key: 'very_unhealthy',
    label: 'Very Unhealthy',
    rangeLabel: '201–300',
    min: 201,
    max: 300,
    textClass: 'text-rose-700',
    darkTextClass: 'dark:text-rose-400',
    surfaceClass: 'bg-rose-50',
    darkSurfaceClass: 'dark:bg-rose-950/40',
    borderClass: 'border-rose-200',
    darkBorderClass: 'dark:border-rose-800/70',
    hex: '#DC2626',
    generalAdvisory: 'Avoid prolonged or strenuous outdoor physical exertion.',
    vulnerableAdvisory:
      'Minimise all outdoor activity; remain indoors with windows shut and HEPA filtration running.',
    maskGuidance: 'Wear a properly fitted N95 respirator when outdoors.',
    outdoorActivity: 'Cancel outdoor events and move all physical training indoors.',
  },
  {
    key: 'hazardous',
    label: 'Hazardous',
    rangeLabel: '> 300',
    min: 301,
    max: null,
    textClass: 'text-purple-700',
    darkTextClass: 'dark:text-purple-400',
    surfaceClass: 'bg-purple-50',
    darkSurfaceClass: 'dark:bg-purple-950/40',
    borderClass: 'border-purple-200',
    darkBorderClass: 'dark:border-purple-800/70',
    hex: '#7E22CE',
    generalAdvisory: 'Minimise all outdoor activity and remain indoors where possible.',
    vulnerableAdvisory:
      'Avoid all outdoor activity; seek medical attention promptly if breathless or wheezing.',
    maskGuidance: 'N95 mask essential for any unavoidable outdoor exposure.',
    outdoorActivity: 'Suspend outdoor work and outdoor school activities.',
  },
];

export function getPsiBand(psi: number): PsiBandMeta {
  if (psi <= 50) return NEA_PSI_BANDS[0];
  if (psi <= 100) return NEA_PSI_BANDS[1];
  if (psi <= 200) return NEA_PSI_BANDS[2];
  if (psi <= 300) return NEA_PSI_BANDS[3];
  return NEA_PSI_BANDS[4];
}

export interface Pm25BandMeta {
  key: Pm25BandKey;
  label: string;
  rangeLabel: string;
  hex: string;
  textClass: string;
  darkTextClass: string;
}

export function getPm25Band(pm25: number): Pm25BandMeta {
  if (pm25 <= 55) {
    return {
      key: 'normal',
      label: 'Normal',
      rangeLabel: '0–55 µg/m³',
      hex: '#16A34A',
      textClass: 'text-emerald-700',
      darkTextClass: 'dark:text-emerald-400',
    };
  }
  if (pm25 <= 150) {
    return {
      key: 'elevated',
      label: 'Elevated',
      rangeLabel: '56–150 µg/m³',
      hex: '#0284C7',
      textClass: 'text-sky-700',
      darkTextClass: 'dark:text-sky-400',
    };
  }
  if (pm25 <= 250) {
    return {
      key: 'high',
      label: 'High',
      rangeLabel: '151–250 µg/m³',
      hex: '#D97706',
      textClass: 'text-amber-700',
      darkTextClass: 'dark:text-amber-400',
    };
  }
  return {
    key: 'very_high',
    label: 'Very High',
    rangeLabel: '> 250 µg/m³',
    hex: '#DC2626',
    textClass: 'text-rose-700',
    darkTextClass: 'dark:text-rose-400',
  };
}
