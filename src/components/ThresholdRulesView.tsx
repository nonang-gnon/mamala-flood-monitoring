"use client";

import React from "react";
import { RotateCcw, ShieldAlert, Volume2 } from "lucide-react";
import { ThresholdConfig, UserRole } from "@/lib/types";

interface ThresholdRulesViewProps {
  thresholds: ThresholdConfig;
  userRole: UserRole;
  onUpdateThresholds: (next: ThresholdConfig) => void;
  onResetThresholds: () => void;
  onAuditionStage: (stage: "yellow" | "orange" | "red") => void;
}

export function ThresholdRulesView({
  thresholds,
  userRole,
  onUpdateThresholds,
  onResetThresholds,
  onAuditionStage,
}: ThresholdRulesViewProps) {
  const isAdmin = userRole === "admin";

  const sirenPatterns = [
    {
      scenarioKey: "yellow" as const,
      stage: "Yellow Alert (Level 1)",
      range: `>= ${thresholds.yellowMinM.toFixed(2)} m to < ${thresholds.orangeMinM.toFixed(2)} m`,
      pattern: "2 s ON / 3 s OFF · 6 cycles (30 s total)",
      duty: "40% duty · Once on entry",
      color: "#c89428",
      blocks: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3],
    },
    {
      scenarioKey: "orange" as const,
      stage: "Orange Alarm (Level 2)",
      range: `>= ${thresholds.orangeMinM.toFixed(2)} m to < ${thresholds.redMinM.toFixed(2)} m`,
      pattern: "4 s ON / 2 s OFF · 5 cycles (30 s total)",
      duty: "67% duty · Repeats every 5 min",
      color: "#d16d2f",
      blocks: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
    },
    {
      scenarioKey: "red" as const,
      stage: "Red Critical (Level 3)",
      range: `>= ${thresholds.redMinM.toFixed(2)} m or d < 20 cm`,
      pattern: "8 s ON / 2 s OFF · 3 cycles (30 s total)",
      duty: "80% duty · Repeats every 5 min",
      color: "#c24136",
      blocks: [8, 2, 8, 2, 8, 2],
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: 30-Second Rhythmic Siren Pattern Visualizers */}
      <section className="glass-card p-5 sm:p-6 lg:col-span-7 space-y-4">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight text-[#1e1e1c]">
            Autonomous 30-Second Siren &amp; LED Beacon Rules
          </h2>
          <p className="text-[12.5px] text-[#6f6d66]">
            12 V 115–120 dB IP65 electronic horn + flashing beacon triggered locally on ESP32 without internet
          </p>
        </div>

        <div className="space-y-3.5">
          {sirenPatterns.map((sp) => (
            <div
              key={sp.stage}
              className="rounded-2xl bg-white/60 border border-white/80 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4" style={{ color: sp.color }} />
                  <span className="font-semibold text-[14px] text-[#1e1e1c]">
                    {sp.stage}
                  </span>
                </div>
                <span
                  className="text-[12px] font-semibold tabular-nums"
                  style={{ color: sp.color }}
                >
                  {sp.range}
                </span>
              </div>

              {/* 30-second timeline bar */}
              <div className="flex h-3.5 w-full rounded-full overflow-hidden bg-[#e4e0d6] gap-[2px] p-[2px]">
                {sp.blocks.map((sec, idx) => {
                  const isOn = idx % 2 === 0;
                  return (
                    <div
                      key={idx}
                      style={{
                        flexGrow: sec,
                        backgroundColor: isOn ? sp.color : "transparent",
                      }}
                      className="h-full rounded-full"
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between text-[12px] text-[#6f6d66] tabular-nums gap-2">
                <span>{sp.pattern}</span>
                <div className="flex items-center gap-3">
                  <span className="font-medium text-[#1e1e1c]">{sp.duty}</span>
                  <button
                    type="button"
                    onClick={() => onAuditionStage(sp.scenarioKey)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white cursor-pointer hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: sp.color }}
                  >
                    Test 30s Pattern
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Fail-safe engineering rules */}
        <div className="rounded-2xl bg-[#ece8de]/70 p-4 flex items-start gap-3 text-[12.5px] text-[#4a4842]">
          <ShieldAlert className="w-4 h-4 text-[#c24136] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#1e1e1c]">
              Sensing &amp; Fail-Safe State Machine
            </p>
            <p>
              7-ping median filter every 5 s · DS18B20 compensation (27.0 °C fault fallback) ·
              ±{thresholds.hysteresisM.toFixed(2)} m hysteresis ·{" "}
              {thresholds.debounceSamples * 5} s debounce · Blind-zone{" "}
              <code className="font-mono text-[11.5px]">d &lt; 20 cm</code> latches{" "}
              <code className="font-mono text-[11.5px]">OUT_OF_RANGE_HIGH</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Right: Provisional Threshold Configuration (Admin editable in demo) */}
      <section className="glass-card p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-[17px] font-semibold tracking-tight text-[#1e1e1c]">
              Threshold Config
            </h2>
            <button
              type="button"
              onClick={onResetThresholds}
              className="inline-flex items-center gap-1 text-[12px] text-[#6f6d66] hover:text-[#1e1e1c] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset defaults
            </button>
          </div>
          <p className="text-[12.5px] text-[#6f6d66] mb-5">
            {isAdmin
              ? "Admin role active: adjust provisional Mamala Bridge thresholds (demo)."
              : "Read-only for current role. Switch to Barangay Admin in Menu → Account to edit."}
          </p>

          <div className="space-y-5 tabular-nums">
            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <span className="font-medium text-[#1e1e1c]">Yellow Alert (Level 1)</span>
                <span className="font-semibold text-[#c89428]">
                  {thresholds.yellowMinM.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={1.2}
                max={2.8}
                step={0.05}
                disabled={!isAdmin}
                value={thresholds.yellowMinM}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    yellowMinM: Number(e.target.value),
                  })
                }
                className="w-full accent-[#c89428] disabled:opacity-50 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <span className="font-medium text-[#1e1e1c]">Orange Alarm (Level 2)</span>
                <span className="font-semibold text-[#d16d2f]">
                  {thresholds.orangeMinM.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={2.6}
                max={3.7}
                step={0.01}
                disabled={!isAdmin}
                value={thresholds.orangeMinM}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    orangeMinM: Number(e.target.value),
                  })
                }
                className="w-full accent-[#d16d2f] disabled:opacity-50 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <span className="font-medium text-[#1e1e1c]">Red Critical (Level 3)</span>
                <span className="font-semibold text-[#c24136]">
                  {thresholds.redMinM.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={3.5}
                max={4.5}
                step={0.05}
                disabled={!isAdmin}
                value={thresholds.redMinM}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    redMinM: Number(e.target.value),
                  })
                }
                className="w-full accent-[#c24136] disabled:opacity-50 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#e5e1d7] space-y-1.5 text-[12.5px] text-[#6f6d66] tabular-nums">
          <div className="flex justify-between">
            <span>Sensor mount height (H)</span>
            <span className="font-semibold text-[#1e1e1c]">5.00 m (0.50 m Red clearance)</span>
          </div>
          <div className="flex justify-between">
            <span>Offline watchdog</span>
            <span className="font-semibold text-[#1e1e1c]">&gt; 15 min silent</span>
          </div>
          <div className="flex justify-between">
            <span>Last updated</span>
            <span className="font-medium text-[#1e1e1c]">{thresholds.updatedAt}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
