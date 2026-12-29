"use client";

import React, { useState } from "react";
import { DailySummary } from "@/lib/types";

interface SevenDayChartProps {
  days: DailySummary[];
}

export function SevenDayChart({ days }: SevenDayChartProps) {
  const [selectedKey, setSelectedKey] = useState<string>("sun");
  const selectedDay = days.find((d) => d.dayKey === selectedKey) ?? days[days.length - 1];

  const maxM = 5.0;

  return (
    <section className="glass-card p-4 sm:p-5 flex-1 min-h-0 flex flex-col justify-between">
      {/* Header + Legend */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[16px] font-semibold tracking-tight text-[#1e1e1c]">
            Last 7 days
          </h2>
          <span className="text-[12px] text-[#7c7970]">· m · tap a day</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#5c5952]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#dca846]" />
            Peak WL
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#262624]" />
            Avg WL
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#7d8a94]" />
            Min WL
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#4f845b]" />
            Solar Wh/15
          </span>
        </div>
      </div>

      {/* Grouped Bar Chart */}
      <div className="relative flex-1 min-h-0 flex gap-2.5 items-stretch">
        {/* Y-Axis Labels */}
        <div className="flex flex-col justify-between text-[10.5px] text-[#7c7970] pb-6 pt-1 tabular-nums text-right w-7 shrink-0">
          <span>5 m</span>
          <span>4</span>
          <span>3</span>
          <span>2</span>
          <span>1</span>
          <span>0</span>
        </div>

        {/* Bars Grid */}
        <div className="relative flex-1 min-h-0 grid grid-cols-7 gap-1.5 sm:gap-2 items-stretch pt-1">
          {/* Subtle horizontal gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`w-full border-t ${
                  idx === 5 ? "border-[#c7c2b6]" : "border-[#e6e2d8]"
                }`}
              />
            ))}
          </div>

          {days.map((d) => {
            const isSelected = d.dayKey === selectedKey;
            const peakPct = Math.min(100, (d.peakWlM / maxM) * 100);
            const avgPct = Math.min(100, (d.avgWlM / maxM) * 100);
            const minPct = Math.min(100, (d.minWlM / maxM) * 100);
            const solarScaledPct = Math.min(100, (d.solarWh / 15 / maxM) * 100);

            return (
              <button
                key={d.dayKey}
                type="button"
                onClick={() => setSelectedKey(d.dayKey)}
                className={`relative z-10 flex flex-col items-center justify-end rounded-2xl px-1.5 pt-1.5 pb-1 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#e7e2d6]/85 ring-1 ring-[#d6d0c1]"
                    : d.isToday
                    ? "bg-[#ece8dd]/55 hover:bg-[#e7e2d6]/70"
                    : "hover:bg-[#ece8dd]/45"
                }`}
              >
                <div className="w-full flex-1 min-h-[76px] max-h-[130px] flex items-end justify-center gap-[3px] sm:gap-1 px-0.5">
                  <div
                    className="w-2 sm:w-2.5 rounded-t-[4px] bg-[#dca846] transition-all duration-300"
                    style={{ height: `${peakPct}%` }}
                  />
                  <div
                    className="w-2 sm:w-2.5 rounded-t-[4px] bg-[#262624] transition-all duration-300"
                    style={{ height: `${avgPct}%` }}
                  />
                  <div
                    className="w-2 sm:w-2.5 rounded-t-[4px] bg-[#7d8a94] transition-all duration-300"
                    style={{ height: `${minPct}%` }}
                  />
                  <div
                    className="w-2 sm:w-2.5 rounded-t-[4px] bg-[#4f845b] transition-all duration-300"
                    style={{ height: `${solarScaledPct}%` }}
                  />
                </div>
                <span
                  className={`mt-2 text-[11px] tabular-nums ${
                    d.isToday || isSelected
                      ? "font-semibold text-[#1e1e1c]"
                      : "text-[#6f6d66]"
                  }`}
                >
                  {d.dayLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Strip */}
      {selectedDay && (
        <div className="shrink-0 mt-2 pt-2 border-t border-[#e5e1d7] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5c5952] tabular-nums">
          <div>
            <span className="font-semibold text-[#1e1e1c]">{selectedDay.dateLabel}:</span>{" "}
            Peak <strong className="text-[#1e1e1c]">{selectedDay.peakWlM.toFixed(2)} m</strong> · Avg{" "}
            {selectedDay.avgWlM.toFixed(2)} m · Min {selectedDay.minWlM.toFixed(2)} m
          </div>
          <div className="flex items-center gap-3">
            <span>
              Siren bursts:{" "}
              <strong className="text-[#1e1e1c]">{selectedDay.sirenCount}</strong>
            </span>
            <span>
              LTE uptime:{" "}
              <strong className="text-[#4f845b]">{selectedDay.uptimePct.toFixed(1)}%</strong>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
