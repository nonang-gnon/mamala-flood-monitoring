"use client";

import React from "react";
import { ScenarioPreset, ThresholdConfig, WarningClass } from "@/lib/types";

interface TodaySummaryCardProps {
  scenario: ScenarioPreset;
  thresholds: ThresholdConfig;
  peakTodayM: number;
  lastPacketLabel: string;
}

const CLASS_ACCENT: Record<WarningClass, string> = {
  Normal: "#4f845b",
  Yellow: "#c89428",
  Orange: "#d16d2f",
  Red: "#c24136",
  OUT_OF_RANGE_HIGH: "#c24136",
};

export function TodaySummaryCard({
  scenario,
  thresholds,
  peakTodayM,
  lastPacketLabel,
}: TodaySummaryCardProps) {
  const nextStageText = (() => {
    if (scenario.warningClass === "OUT_OF_RANGE_HIGH") return "Blind-zone latch active";
    if (scenario.currentWlM >= thresholds.redMinM) return "Red Critical active";
    if (scenario.currentWlM >= thresholds.orangeMinM) {
      return `+${(thresholds.redMinM - scenario.currentWlM).toFixed(2)} m to Red`;
    }
    if (scenario.currentWlM >= thresholds.yellowMinM) {
      return `+${(thresholds.orangeMinM - scenario.currentWlM).toFixed(2)} m to Orange`;
    }
    return `+${(thresholds.yellowMinM - scenario.currentWlM).toFixed(2)} m to Yellow`;
  })();

  const cadenceText = scenario.isOffline
    ? `Silent ${scenario.silentMinutes} min`
    : "5s poll · 5m LTE";

  return (
    <section className="glass-card p-4 sm:p-5 flex-1 min-h-0 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[16px] font-semibold tracking-tight text-[#1e1e1c]">
          Today
        </h2>
        <span
          className="text-[12px] font-medium"
          style={{ color: CLASS_ACCENT[scenario.warningClass] }}
        >
          {scenario.warningClass === "OUT_OF_RANGE_HIGH"
            ? "Red Latch"
            : `${scenario.warningClass} Stage`}
        </span>
      </div>

      {/* Primary Key-Value Rows matching inspo */}
      <div className="space-y-1.5 text-[12.5px] xl:text-[13px] tabular-nums">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#6f6d66]">Water level</span>
          <span className="text-[#1e1e1c]">
            <strong className="font-semibold text-[13.5px] xl:text-[14px]">
              {scenario.currentWlM.toFixed(2)} m
            </strong>{" "}
            <span className="text-[#6f6d66] text-[12px]">of 5.00 m H</span>
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">Raw ultrasonic d</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.rawDistanceCm.toFixed(1)} cm
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">Peak today</span>
          <span className="font-semibold text-[#1e1e1c]">{peakTodayM.toFixed(2)} m</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">DS18B20 temp</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.airTempC.toFixed(1)} °C
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#6f6d66]">30s siren bursts</span>
          <span className="font-semibold text-[#1e1e1c]">
            {scenario.sirenBurstsToday} today
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#6f6d66] shrink-0">Siren pattern</span>
          <span className="font-medium text-[#1e1e1c] text-right truncate">
            {scenario.activePatternLabel}
          </span>
        </div>
      </div>

      {/* Divider + Highlighted Footer Rows matching inspo */}
      <div className="mt-2.5 pt-2.5 border-t border-[#e5e1d7] space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] text-[#6f6d66]">Next threshold</span>
          <span
            className="text-[14.5px] xl:text-[15.5px] font-semibold tracking-tight"
            style={{ color: CLASS_ACCENT[scenario.warningClass] }}
          >
            {nextStageText}
          </span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-[#6f6d66]">Telemetry · Last sync</span>
          <span className="font-semibold text-[#1e1e1c]">
            {cadenceText} ({lastPacketLabel})
          </span>
        </div>
      </div>
    </section>
  );
}
