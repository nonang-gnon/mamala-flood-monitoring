"use client";

import React, { useMemo } from "react";
import { ScenarioPreset, WaterLevelReading } from "@/lib/types";

interface StationPowerCardProps {
  scenario: ScenarioPreset;
  readings: WaterLevelReading[];
}

export function StationPowerCard({ scenario, readings }: StationPowerCardProps) {
  const usableWh = 122.9; // 12.8V 12Ah LiFePO4 @ 80% DoD
  const currentWh = Number(((scenario.batterySocPct / 100) * usableWh).toFixed(1));
  const autonomyDays = Number((currentWh / Math.max(12.24, scenario.stationLoadWhToday)).toFixed(1));

  // Build smooth 24h SoC sparkline matching the inspo's sage green Battery curve
  const { linePath, areaPath } = useMemo(() => {
    const W = 280;
    const H = 54;
    if (readings.length === 0) return { linePath: "", areaPath: "" };
    const step = Math.max(1, Math.floor(readings.length / 48));
    const sampled = readings.filter((_, i) => i % step === 0 || i === readings.length - 1);
    const pts = sampled.map((r) => {
      const x = (r.slotIndex / 287) * W;
      const y = H - 6 - (r.batterySocPct / 100) * (H - 14);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const lastX = ((sampled[sampled.length - 1].slotIndex / 287) * W).toFixed(1);
    return {
      linePath: `M ${pts.join(" L ")}`,
      areaPath: `M 0,${H} L ${pts.join(" L ")} L ${lastX},${H} Z`,
    };
  }, [readings]);

  const statusText = scenario.isOffline
    ? "No LTE (>15m)"
    : scenario.batterySocPct >= 75
    ? "Solar Charging"
    : "Discharging";

  return (
    <section className="glass-card p-4 sm:p-5 flex-[1.05] min-h-0 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold tracking-tight text-[#1e1e1c]">
          Battery
        </h2>
        <span className="text-[12.5px] text-[#6f6d66]">{statusText}</span>
      </div>

      {/* Hero SoC + Voltage */}
      <div className="mt-1.5 flex items-baseline gap-2.5 tabular-nums">
        <span className="text-[36px] xl:text-[42px] leading-none font-semibold tracking-tight text-[#1e1e1c]">
          {scenario.batterySocPct}%
        </span>
        <span className="text-[15px] xl:text-[17px] font-medium text-[#5c5952]">
          {scenario.batteryVoltage.toFixed(2)} V
        </span>
      </div>

      {/* Sage Progress Bar */}
      <div className="mt-2 h-1.5 w-full rounded-full bg-[#e0ddd4] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${scenario.batterySocPct}%`,
            backgroundColor: scenario.batterySocPct <= 35 ? "#d16d2f" : "#4f845b",
          }}
        />
      </div>

      <p className="mt-1.5 text-[12px] text-[#6f6d66] tabular-nums">
        {currentWh} of {usableWh} Wh · {autonomyDays} d autonomy
      </p>

      {/* 24h Sparkline */}
      <div className="mt-2 flex-1 min-h-[42px] flex flex-col justify-center">
        <svg viewBox="0 0 280 54" className="w-full h-11 xl:h-14 overflow-visible">
          <defs>
            <linearGradient id="battSparkGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f845b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#4f845b" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1="0" y1="53" x2="280" y2="53" stroke="#dcd8ce" strokeWidth="1" />
          {areaPath && <path d={areaPath} fill="url(#battSparkGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#4f845b"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}
        </svg>
        <div className="mt-1 flex justify-between text-[10.5px] text-[#7c7970] tabular-nums">
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>12am</span>
        </div>
      </div>

      {/* Bottom 3 Metrics matching inspo */}
      <div className="mt-2.5 pt-2.5 border-t border-[#e5e1d7] space-y-1.5 text-[12.5px] tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">Solar harvest today</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.solarHarvestWhToday.toFixed(1)} Wh
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">Station load today</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.stationLoadWhToday.toFixed(1)} Wh
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">Temp · Smart LTE</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.airTempC.toFixed(1)} °C · {scenario.rssiDbm} dBm
          </span>
        </div>
      </div>
    </section>
  );
}
