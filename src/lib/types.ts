export type WarningClass =
  | "Normal"
  | "Yellow"
  | "Orange"
  | "Red"
  | "OUT_OF_RANGE_HIGH";

export type UserRole = "official" | "bpso" | "cdrrmo" | "admin";

export type ScenarioId =
  | "normal"
  | "yellow"
  | "orange"
  | "red"
  | "blind_zone"
  | "offline";

export type NavTab = "overview" | "logs" | "rules";

export interface StationInfo {
  stationId: number;
  stationName: string;
  locationDesc: string;
  sensorHeightM: number;
  simCarrier: string;
  status: "online" | "offline" | "maintenance";
  firmwareVersion: string;
}

export interface ThresholdConfig {
  configId: number;
  stationId: number;
  yellowMinM: number;
  orangeMinM: number;
  redMinM: number;
  hysteresisM: number;
  debounceSamples: number;
  cooldownS: number;
  sirenDurationS: number;
  updatedAt: string;
  updatedBy: string;
}

export interface WaterLevelReading {
  readingId: number;
  stationId: number;
  slotIndex: number; // 0..287 (5-minute intervals)
  timeLabel: string; // e.g., "09:45 AM"
  rawDistanceCm: number;
  airTempC: number;
  waterLevelM: number;
  forecastM: number;
  warningClass: WarningClass;
  batteryVoltage: number;
  batterySocPct: number;
  solarHarvestW: number;
  rssiDbm: number;
  rsrqDb: number;
  txAttemptType: "routine_5min" | "class_change" | "buffered_retry";
  deviceTimestamp: string;
}

export interface AlertEvent {
  alertId: number;
  stationId: number;
  readingId: number;
  warningClass: Exclude<WarningClass, "Normal">;
  sirenPattern: string;
  triggerType: "threshold_entry" | "persistent_repeat" | "blind_zone_latch";
  sirenTriggered: boolean;
  deliveryStatus: "logged_live" | "synced_after_retry";
  waterLevelM: number;
  triggeredAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
}

export interface DailySummary {
  dayKey: string;
  dayLabel: string;
  dateLabel: string;
  isToday?: boolean;
  peakWlM: number;
  avgWlM: number;
  minWlM: number;
  sirenCount: number;
  dominantClass: WarningClass;
  solarWh: number;
  uptimePct: number;
}

export interface ScenarioPreset {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  currentWlM: number;
  rawDistanceCm: number;
  warningClass: WarningClass;
  isOffline: boolean;
  silentMinutes: number;
  batterySocPct: number;
  batteryVoltage: number;
  rssiDbm: number;
  rsrqDb: number;
  airTempC: number;
  sirenBurstsToday: number;
  activePatternLabel: string;
  solarHarvestWhToday: number;
  stationLoadWhToday: number;
}
