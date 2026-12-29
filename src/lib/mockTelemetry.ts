import {
  AlertEvent,
  DailySummary,
  ScenarioId,
  ScenarioPreset,
  StationInfo,
  ThresholdConfig,
  WarningClass,
  WaterLevelReading,
} from "./types";

export const STATION_INFO: StationInfo = {
  stationId: 1,
  stationName: "Mamala Bridge Station 1",
  locationDesc: "Mamala Bridge, Brgy. Casisang, Malaybalay City (8.1419° N, 125.1342° E)",
  sensorHeightM: 5.0,
  simCarrier: "Smart 4G LTE (Primary)",
  status: "online",
  firmwareVersion: "v2.4.1-A7670E",
};

export const DEFAULT_THRESHOLDS: ThresholdConfig = {
  configId: 1,
  stationId: 1,
  yellowMinM: 2.0,
  orangeMinM: 3.13,
  redMinM: 4.0,
  hysteresisM: 0.05,
  debounceSamples: 3,
  cooldownS: 300,
  sirenDurationS: 30,
  updatedAt: "2026-12-27 08:00 PST",
  updatedBy: "Brgy. Admin (Casisang)",
};

export const SCENARIO_PRESETS: Record<ScenarioId, ScenarioPreset> = {
  normal: {
    id: "normal",
    label: "Normal Flow (1.42 m)",
    shortLabel: "Normal",
    description: "Dry-weather baseline. Routine 5-minute LTE telemetry; siren silent.",
    currentWlM: 1.42,
    rawDistanceCm: 358.0,
    warningClass: "Normal",
    isOffline: false,
    silentMinutes: 2,
    batterySocPct: 86,
    batteryVoltage: 13.34,
    rssiDbm: -93,
    rsrqDb: -9.5,
    airTempC: 26.4,
    sirenBurstsToday: 0,
    activePatternLabel: "Silent · Routine 5-min LTE",
    solarHarvestWhToday: 68.4,
    stationLoadWhToday: 12.2,
  },
  yellow: {
    id: "yellow",
    label: "Yellow Alert (2.35 m)",
    shortLabel: "Yellow Alert",
    description: "Initial creek rise above 2.00 m. 30s Pattern 1 (2s ON / 3s OFF ×6) triggered.",
    currentWlM: 2.35,
    rawDistanceCm: 265.0,
    warningClass: "Yellow",
    isOffline: false,
    silentMinutes: 1,
    batterySocPct: 78,
    batteryVoltage: 13.18,
    rssiDbm: -95,
    rsrqDb: -9.8,
    airTempC: 24.8,
    sirenBurstsToday: 2,
    activePatternLabel: "2s ON / 3s OFF ×6 (40% duty)",
    solarHarvestWhToday: 54.1,
    stationLoadWhToday: 13.4,
  },
  orange: {
    id: "orange",
    label: "Orange Alarm (3.42 m)",
    shortLabel: "Orange Alarm",
    description: "Bank-approach stage >= 3.13 m. 30s Pattern 2 repeats every 5 min while active.",
    currentWlM: 3.42,
    rawDistanceCm: 158.0,
    warningClass: "Orange",
    isOffline: false,
    silentMinutes: 1,
    batterySocPct: 68,
    batteryVoltage: 13.02,
    rssiDbm: -97,
    rsrqDb: -10.4,
    airTempC: 23.6,
    sirenBurstsToday: 6,
    activePatternLabel: "4s ON / 2s OFF ×5 (5-min repeat)",
    solarHarvestWhToday: 38.2,
    stationLoadWhToday: 15.1,
  },
  red: {
    id: "red",
    label: "Red Critical (4.18 m)",
    shortLabel: "Red Critical",
    description: "Near-soffit critical crest >= 4.00 m. 30s Pattern 3 (8s ON / 2s OFF ×3) + LED beacon.",
    currentWlM: 4.18,
    rawDistanceCm: 82.0,
    warningClass: "Red",
    isOffline: false,
    silentMinutes: 0,
    batterySocPct: 58,
    batteryVoltage: 12.88,
    rssiDbm: -99,
    rsrqDb: -11.2,
    airTempC: 22.9,
    sirenBurstsToday: 11,
    activePatternLabel: "8s ON / 2s OFF ×3 (80% duty)",
    solarHarvestWhToday: 24.5,
    stationLoadWhToday: 17.0,
  },
  blind_zone: {
    id: "blind_zone",
    label: "Blind-Zone Latch (<20 cm)",
    shortLabel: "Blind-Zone",
    description: "Measured d = 16.4 cm (<20 cm sensor blind zone). Latched OUT_OF_RANGE_HIGH fail-safe.",
    currentWlM: 4.84,
    rawDistanceCm: 16.4,
    warningClass: "OUT_OF_RANGE_HIGH",
    isOffline: false,
    silentMinutes: 0,
    batterySocPct: 52,
    batteryVoltage: 12.79,
    rssiDbm: -101,
    rsrqDb: -11.8,
    airTempC: 22.4,
    sirenBurstsToday: 14,
    activePatternLabel: "8s ON / 2s OFF ×3 (Red Latch)",
    solarHarvestWhToday: 19.8,
    stationLoadWhToday: 17.8,
  },
  offline: {
    id: "offline",
    label: "Station Offline (>15 min)",
    shortLabel: "Offline",
    description: "No LTE packet received for 22 minutes. Local siren remains autonomous.",
    currentWlM: 2.18,
    rawDistanceCm: 282.0,
    warningClass: "Yellow",
    isOffline: true,
    silentMinutes: 22,
    batterySocPct: 36,
    batteryVoltage: 12.56,
    rssiDbm: -111,
    rsrqDb: -14.2,
    airTempC: 24.1,
    sirenBurstsToday: 3,
    activePatternLabel: "Last known: 2s ON / 3s OFF ×6",
    solarHarvestWhToday: 28.0,
    stationLoadWhToday: 14.6,
  },
};

export function classifyWaterLevel(
  wlM: number,
  rawDistanceCm: number,
  thresholds: ThresholdConfig
): WarningClass {
  if (rawDistanceCm < 20) return "OUT_OF_RANGE_HIGH";
  if (wlM >= thresholds.redMinM) return "Red";
  if (wlM >= thresholds.orangeMinM) return "Orange";
  if (wlM >= thresholds.yellowMinM) return "Yellow";
  return "Normal";
}

function formatSlotTime(slotIndex: number): string {
  const totalMinutes = slotIndex * 5;
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const period = h24 >= 12 ? "pm" : "am";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

/**
 * Generates deterministic 24-hour (288 x 5-min slots) telemetry for Today or Yesterday,
 * anchored up to "nowSlot" for Today (default 261 = 9:45 PM) and scaled smoothly to the active scenario.
 */
export function buildDaySeries(
  day: "today" | "yesterday",
  scenario: ScenarioPreset,
  thresholds: ThresholdConfig
): { readings: WaterLevelReading[]; nowSlot: number } {
  const totalSlots = 288;
  const nowSlot = day === "today" ? 261 : 287; // 9:45 pm for Today
  const readings: WaterLevelReading[] = [];

  const targetPeak =
    day === "yesterday"
      ? 1.78
      : Math.max(scenario.currentWlM, scenario.id === "normal" ? 1.68 : scenario.currentWlM);

  for (let i = 0; i <= nowSlot; i++) {
    const t = i / 287;
    // Realistic Mamala Creek hydrograph: calm overnight, afternoon convective rain rise, evening tail
    const wave1 = Math.sin(t * Math.PI * 2.2 - 1.1) * 0.16;
    const stormPulse =
      day === "yesterday"
        ? Math.exp(-Math.pow((i - 185) / 28, 2)) * 0.62
        : Math.exp(-Math.pow((i - 220) / 36, 2)) * (targetPeak - 1.12);
    const microRipple = Math.sin(i * 0.57) * 0.03 + Math.cos(i * 1.13) * 0.02;

    let wl = 1.12 + wave1 + stormPulse + microRipple;

    // Smoothly converge the final 10 slots of Today toward scenario.currentWlM
    if (day === "today" && i > nowSlot - 14) {
      const blend = (i - (nowSlot - 14)) / 14;
      wl = wl * (1 - blend) + scenario.currentWlM * blend;
    }

    wl = Number(Math.max(0.55, Math.min(4.92, wl)).toFixed(2));
    const rawDistanceCm =
      day === "today" && i === nowSlot
        ? scenario.rawDistanceCm
        : Number(((STATION_INFO.sensorHeightM - wl) * 100).toFixed(1));

    // Shaded below-deck DS18B20 temperature (22°C night -> 31°C midday)
    const tempBase =
      24.2 + 5.4 * Math.exp(-Math.pow((i - 165) / 55, 2)) + Math.sin(i * 0.25) * 0.25;
    const airTempC =
      day === "today" && i === nowSlot
        ? scenario.airTempC
        : Number(tempBase.toFixed(1));

    // Smart 4G LTE RSRP (-103 to -86 dBm, matching Mamala Bridge survey)
    const rssiBase =
      -96.5 +
      4.5 * Math.sin(t * Math.PI * 1.5 - 0.6) +
      Math.cos(i * 0.42) * 2.4;
    const rssiDbm =
      day === "today" && i === nowSlot
        ? scenario.rssiDbm
        : Math.round(Math.max(-111, Math.min(-84, rssiBase)));
    const rsrqDb = Number((-9.8 + Math.sin(i * 0.31) * 1.1).toFixed(1));

    // LiFePO4 battery SoC: gentle discharge overnight, solar charge 7am-4pm, evening discharge
    const solarCurve = Math.max(0, Math.sin(((i - 80) / 115) * Math.PI));
    const socBase =
      day === "today"
        ? scenario.batterySocPct - 8 + solarCurve * 14 - (i / 287) * 4
        : 78 - 6 + solarCurve * 16 - (i / 287) * 5;
    const soc =
      day === "today" && i === nowSlot
        ? scenario.batterySocPct
        : Math.round(Math.max(25, Math.min(99, socBase)));
    const batteryVoltage = Number((12.4 + (soc / 100) * 1.08).toFixed(2));

    const forecastM = Number(
      Math.min(4.9, Math.max(0.7, wl + 0.14 * Math.sin(t * 4) + 0.08)).toFixed(2)
    );

    const wClass = classifyWaterLevel(wl, rawDistanceCm, thresholds);

    readings.push({
      readingId: (day === "yesterday" ? 1000 : 2000) + i,
      stationId: 1,
      slotIndex: i,
      timeLabel: formatSlotTime(i),
      rawDistanceCm,
      airTempC,
      waterLevelM: wl,
      forecastM,
      warningClass: wClass,
      batteryVoltage,
      batterySocPct: soc,
      solarHarvestW: Number((solarCurve * 44).toFixed(1)),
      rssiDbm,
      rsrqDb,
      txAttemptType:
        i > 0 && wClass !== readings[i - 1]?.warningClass
          ? "class_change"
          : "routine_5min",
      deviceTimestamp: `${day === "yesterday" ? "2026-12-26" : "2026-12-27"} ${formatSlotTime(i)}`,
    });
  }

  // Ensure total length is 288 slots for full-day x-axis projection
  void totalSlots;
  return { readings, nowSlot };
}

export function buildSevenDaySummary(scenario: ScenarioPreset): DailySummary[] {
  return [
    {
      dayKey: "mon",
      dayLabel: "Mon 21",
      dateLabel: "Dec 21",
      peakWlM: 2.48,
      avgWlM: 1.62,
      minWlM: 1.15,
      sirenCount: 2,
      dominantClass: "Yellow",
      solarWh: 61.2,
      uptimePct: 100,
    },
    {
      dayKey: "tue",
      dayLabel: "Tue 22",
      dateLabel: "Dec 22",
      peakWlM: 3.31,
      avgWlM: 2.04,
      minWlM: 1.28,
      sirenCount: 5,
      dominantClass: "Orange",
      solarWh: 42.8,
      uptimePct: 99.3,
    },
    {
      dayKey: "wed",
      dayLabel: "Wed 23",
      dateLabel: "Dec 23",
      peakWlM: 1.84,
      avgWlM: 1.38,
      minWlM: 1.04,
      sirenCount: 0,
      dominantClass: "Normal",
      solarWh: 71.5,
      uptimePct: 100,
    },
    {
      dayKey: "thu",
      dayLabel: "Thu 24",
      dateLabel: "Dec 24",
      peakWlM: 1.62,
      avgWlM: 1.24,
      minWlM: 0.98,
      sirenCount: 0,
      dominantClass: "Normal",
      solarWh: 74.0,
      uptimePct: 100,
    },
    {
      dayKey: "fri",
      dayLabel: "Fri 25",
      dateLabel: "Dec 25",
      peakWlM: 2.12,
      avgWlM: 1.49,
      minWlM: 1.06,
      sirenCount: 1,
      dominantClass: "Yellow",
      solarWh: 58.6,
      uptimePct: 100,
    },
    {
      dayKey: "sat",
      dayLabel: "Sat 26",
      dateLabel: "Dec 26",
      peakWlM: 1.78,
      avgWlM: 1.34,
      minWlM: 1.02,
      sirenCount: 0,
      dominantClass: "Normal",
      solarWh: 66.9,
      uptimePct: 100,
    },
    {
      dayKey: "sun",
      dayLabel: "Today",
      dateLabel: "Dec 27",
      isToday: true,
      peakWlM: Math.max(1.68, scenario.currentWlM),
      avgWlM: Number((1.18 + scenario.currentWlM * 0.28).toFixed(2)),
      minWlM: 1.08,
      sirenCount: scenario.sirenBurstsToday,
      dominantClass: scenario.warningClass,
      solarWh: scenario.solarHarvestWhToday,
      uptimePct: scenario.isOffline ? 94.8 : 99.7,
    },
  ];
}

export const INITIAL_ALERT_EVENTS: AlertEvent[] = [
  {
    alertId: 408,
    stationId: 1,
    readingId: 2261,
    warningClass: "Red",
    sirenPattern: "8s_ON_2s_OFF_x3",
    triggerType: "threshold_entry",
    sirenTriggered: true,
    deliveryStatus: "logged_live",
    waterLevelM: 4.18,
    triggeredAt: "Dec 27 · 9:15 pm",
    acknowledgedAt: null,
    acknowledgedBy: null,
  },
  {
    alertId: 407,
    stationId: 1,
    readingId: 2255,
    warningClass: "Orange",
    sirenPattern: "4s_ON_2s_OFF_x5",
    triggerType: "persistent_repeat",
    sirenTriggered: true,
    deliveryStatus: "logged_live",
    waterLevelM: 3.42,
    triggeredAt: "Dec 27 · 8:45 pm",
    acknowledgedAt: "Dec 27 · 8:47 pm",
    acknowledgedBy: "BPSO Duty Officer",
  },
  {
    alertId: 406,
    stationId: 1,
    readingId: 2248,
    warningClass: "Yellow",
    sirenPattern: "2s_ON_3s_OFF_x6",
    triggerType: "threshold_entry",
    sirenTriggered: true,
    deliveryStatus: "synced_after_retry",
    waterLevelM: 2.35,
    triggeredAt: "Dec 27 · 8:10 pm",
    acknowledgedAt: "Dec 27 · 8:13 pm",
    acknowledgedBy: "Brgy. Captain",
  },
  {
    alertId: 405,
    stationId: 1,
    readingId: 1840,
    warningClass: "Yellow",
    sirenPattern: "2s_ON_3s_OFF_x6",
    triggerType: "threshold_entry",
    sirenTriggered: true,
    deliveryStatus: "logged_live",
    waterLevelM: 2.12,
    triggeredAt: "Dec 25 · 4:20 pm",
    acknowledgedAt: "Dec 25 · 4:24 pm",
    acknowledgedBy: "CDRRMO Desk",
  },
  {
    alertId: 404,
    stationId: 1,
    readingId: 1412,
    warningClass: "Orange",
    sirenPattern: "4s_ON_2s_OFF_x5",
    triggerType: "threshold_entry",
    sirenTriggered: true,
    deliveryStatus: "logged_live",
    waterLevelM: 3.31,
    triggeredAt: "Dec 22 · 6:50 pm",
    acknowledgedAt: "Dec 22 · 6:52 pm",
    acknowledgedBy: "BPSO Duty Officer",
  },
];
