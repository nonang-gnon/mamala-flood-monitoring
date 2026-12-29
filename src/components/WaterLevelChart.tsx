"use client";

import React, { useMemo, useRef, useState } from "react";
import { ThresholdConfig, WarningClass, WaterLevelReading } from "@/lib/types";

interface WaterLevelChartProps {
  day: "today" | "yesterday";
  onDayChange: (day: "today" | "yesterday") => void;
  readings: WaterLevelReading[];
  nowSlot: number;
  thresholds: ThresholdConfig;
}

const CLASS_BADGE_COLOR: Record<WarningClass, string> = {
  Normal: "#4f845b",
  Yellow: "#c89428",
  Orange: "#d16d2f",
  Red: "#c24136",
  OUT_OF_RANGE_HIGH: "#c24136",
};

export function WaterLevelChart({
  day,
  onDayChange,
  readings,
  nowSlot,
  thresholds,
}: WaterLevelChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // SVG coordinate geometry (compact dual-panel for single-screen bento fit)
  const W = 780;
  const H = 300;
  const padL = 42;
  const padR = 46;
  const upperTop = 22;
  const upperBot = 176;
  const lowerTop = 202;
  const lowerBot = 274;
  const plotW = W - padL - padR;

  const maxWl = 5.0; // Sensor height H = 5.00 m
  const totalSlots = 287; // 0..287 (12am .. 12am)

  const xForSlot = (slot: number) => padL + (slot / totalSlots) * plotW;
  const yForWl = (wl: number) =>
    upperBot - (Math.max(0, Math.min(maxWl, wl)) / maxWl) * (upperBot - upperTop);

  // Lower sub-chart: RSRP (-115 dBm .. -65 dBm) & Temp (18°C .. 36°C)
  const yForRssi = (rssi: number) => {
    const norm = (Math.max(-115, Math.min(-65, rssi)) - -115) / 50;
    return lowerBot - norm * (lowerBot - lowerTop);
  };
  const yForTemp = (temp: number) => {
    const norm = (Math.max(18, Math.min(36, temp)) - 18) / 18;
    return lowerBot - norm * (lowerBot - lowerTop);
  };

  const { wlPath, wlAreaPath, forecastPath, tempPath } = useMemo(() => {
    if (readings.length === 0) {
      return { wlPath: "", wlAreaPath: "", forecastPath: "", tempPath: "" };
    }
    const wlPts = readings.map((r) => `${xForSlot(r.slotIndex).toFixed(1)},${yForWl(r.waterLevelM).toFixed(1)}`);
    const fcPts = readings.map((r) => `${xForSlot(r.slotIndex).toFixed(1)},${yForWl(r.forecastM).toFixed(1)}`);
    const tPts = readings.map((r) => `${xForSlot(r.slotIndex).toFixed(1)},${yForTemp(r.airTempC).toFixed(1)}`);

    const firstX = xForSlot(readings[0].slotIndex).toFixed(1);
    const lastX = xForSlot(readings[readings.length - 1].slotIndex).toFixed(1);

    return {
      wlPath: `M ${wlPts.join(" L ")}`,
      wlAreaPath: `M ${firstX},${upperBot} L ${wlPts.join(" L ")} L ${lastX},${upperBot} Z`,
      forecastPath: `M ${fcPts.join(" L ")}`,
      tempPath: `M ${tPts.join(" L ")}`,
    };
  }, [readings]);

  // Sample every 2nd slot for crisp RSRP bars in the lower sub-chart
  const rssiBars = useMemo(() => {
    return readings.filter((_, idx) => idx % 2 === 0);
  }, [readings]);

  const handlePointer = (clientX: number) => {
    if (!svgRef.current || readings.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(padL, Math.min(xForSlot(nowSlot), relX));
    const ratio = (clampedX - padL) / plotW;
    const targetSlot = Math.round(ratio * totalSlots);
    const idx = Math.min(readings.length - 1, Math.max(0, targetSlot));
    setHoverIdx(idx);
  };

  const activeReading = hoverIdx !== null ? readings[hoverIdx] : null;
  const nowX = xForSlot(nowSlot);

  const timeTicks = [
    { slot: 0, label: "12am" },
    { slot: 36, label: "3am" },
    { slot: 72, label: "6am" },
    { slot: 108, label: "9am" },
    { slot: 144, label: "12pm" },
    { slot: 180, label: "3pm" },
    { slot: 216, label: "6pm" },
    { slot: nowSlot, label: day === "today" ? "now" : "9pm" },
    { slot: 287, label: "12am" },
  ];

  return (
    <section className="glass-card p-4 sm:p-5 flex-1 min-h-0 flex flex-col justify-between">
      {/* Top Controls + Legend */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center rounded-full bg-[#e6e2d8]/80 p-1">
            <button
              type="button"
              onClick={() => {
                onDayChange("yesterday");
                setHoverIdx(null);
              }}
              className={`px-3.5 py-1 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                day === "yesterday"
                  ? "bg-white text-[#1e1e1c] shadow-xs"
                  : "text-[#6f6d66] hover:text-[#1e1e1c]"
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => {
                onDayChange("today");
                setHoverIdx(null);
              }}
              className={`px-3.5 py-1 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                day === "today"
                  ? "bg-white text-[#1e1e1c] shadow-xs"
                  : "text-[#6f6d66] hover:text-[#1e1e1c]"
              }`}
            >
              Today
            </button>
          </div>
          <span className="text-[12.5px] text-[#7c7970]">
            Drag to see details · H = 5.00 m datum
          </span>
        </div>

        {/* Legend matching inspo */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#5c5952]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#dca846]" />
            Water Level
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-[2px] bg-[#262624]" />
            DS18B20 °C
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#4f845b]" />
            Smart LTE
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t-[1.5px] border-dashed border-[#c24136]" />
            Red 4.00m
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t-[1.5px] border-dashed border-[#dca846]" />
            Trend
          </span>
        </div>
      </div>

      {/* Main Dual-Panel SVG */}
      <div className="relative flex-1 min-h-0 w-full select-none flex items-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-full overflow-visible touch-none"
          onPointerDown={(e) => {
            setIsDragging(true);
            handlePointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDragging || e.pointerType === "mouse") {
              handlePointer(e.clientX);
            }
          }}
          onPointerUp={() => setIsDragging(false)}
          onPointerLeave={() => {
            setIsDragging(false);
            setHoverIdx(null);
          }}
        >
          <defs>
            <linearGradient id="wlFillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dca846" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#dca846" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* Subtitle inside upper chart */}
          <text x={padL + 4} y={14} fontSize="10.5" fill="#7c7970">
            WL = H - d · Yellow {thresholds.yellowMinM.toFixed(2)}m · Orange{" "}
            {thresholds.orangeMinM.toFixed(2)}m · Red {thresholds.redMinM.toFixed(2)}m
          </text>

          {/* Upper horizontal gridlines (0m .. 5m) */}
          {[0, 1, 2, 3, 4, 5].map((m) => {
            const y = yForWl(m);
            return (
              <g key={m}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={m === 0 ? "#b8b4a9" : "#e3dfd5"}
                  strokeWidth={m === 0 ? 1.1 : 0.9}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="#7c7970"
                >
                  {m === 5 ? "5 m" : m}
                </text>
              </g>
            );
          })}

          {/* Threshold reference lines */}
          {[
            { val: thresholds.yellowMinM, color: "#c89428", label: "Yellow" },
            { val: thresholds.orangeMinM, color: "#d16d2f", label: "Orange" },
            { val: thresholds.redMinM, color: "#c24136", label: "Red" },
          ].map((th) => {
            const y = yForWl(th.val);
            return (
              <g key={th.label}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={th.color}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  opacity={0.78}
                />
                <text
                  x={W - padR + 5}
                  y={y + 3}
                  fontSize="9.5"
                  fontWeight="500"
                  fill={th.color}
                >
                  {th.val.toFixed(2)}m
                </text>
              </g>
            );
          })}

          {/* Forecast / Trend dashed amber line */}
          {forecastPath && (
            <path
              d={forecastPath}
              fill="none"
              stroke="#dca846"
              strokeWidth={1.3}
              strokeDasharray="4 3"
              opacity={0.75}
            />
          )}

          {/* Water level area + solid amber/charcoal curve */}
          {wlAreaPath && <path d={wlAreaPath} fill="url(#wlFillGrad)" />}
          {wlPath && (
            <path
              d={wlPath}
              fill="none"
              stroke="#c98e27"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          )}

          {/* Lower sub-chart header & frame */}
          <text x={padL + 4} y={lowerTop - 8} fontSize="10.5" fill="#6f6d66" fontWeight="500">
            Smart 4G LTE RSRP &amp; DS18B20 temp
          </text>
          <text x={padL - 8} y={lowerTop + 6} textAnchor="end" fontSize="10" fill="#7c7970">
            -65
          </text>
          <text x={padL - 8} y={lowerBot + 3} textAnchor="end" fontSize="10" fill="#7c7970">
            -115
          </text>
          <text x={W - padR + 5} y={lowerTop + 6} fontSize="10" fill="#7c7970">
            36°C
          </text>
          <text x={W - padR + 5} y={lowerBot + 3} fontSize="10" fill="#7c7970">
            18°C
          </text>

          <line
            x1={padL}
            y1={lowerTop}
            x2={W - padR}
            y2={lowerTop}
            stroke="#e3dfd5"
            strokeWidth={0.9}
          />
          <line
            x1={padL}
            y1={lowerBot}
            x2={W - padR}
            y2={lowerBot}
            stroke="#c9c5ba"
            strokeWidth={1}
          />

          {/* RSRP bars (sage green when >= -98 dBm, muted slate when weaker) */}
          {rssiBars.map((r) => {
            const bx = xForSlot(r.slotIndex);
            const by = yForRssi(r.rssiDbm);
            const bh = Math.max(2, lowerBot - by);
            const good = r.rssiDbm >= -98;
            return (
              <rect
                key={r.slotIndex}
                x={bx - 1.5}
                y={by}
                width={3}
                height={bh}
                rx={1}
                fill={good ? "#4f845b" : "#9aa3a9"}
                opacity={good ? 0.55 : 0.45}
              />
            );
          })}

          {/* Shaded DS18B20 temperature line */}
          {tempPath && (
            <path
              d={tempPath}
              fill="none"
              stroke="#262624"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          )}

          {/* Vertical "now" line */}
          <line
            x1={nowX}
            y1={upperTop - 6}
            x2={nowX}
            y2={lowerBot}
            stroke="#9a6e43"
            strokeWidth={1.3}
            opacity={0.75}
          />

          {/* Hover scrub vertical cursor & dots */}
          {activeReading && (
            <g>
              <line
                x1={xForSlot(activeReading.slotIndex)}
                y1={upperTop - 6}
                x2={xForSlot(activeReading.slotIndex)}
                y2={lowerBot}
                stroke="#1e1e1c"
                strokeWidth={1}
                strokeDasharray="2 2"
                opacity={0.55}
              />
              <circle
                cx={xForSlot(activeReading.slotIndex)}
                cy={yForWl(activeReading.waterLevelM)}
                r={4.5}
                fill={CLASS_BADGE_COLOR[activeReading.warningClass]}
                stroke="#ffffff"
                strokeWidth={1.8}
              />
              <circle
                cx={xForSlot(activeReading.slotIndex)}
                cy={yForTemp(activeReading.airTempC)}
                r={3.2}
                fill="#262624"
                stroke="#ffffff"
                strokeWidth={1.4}
              />
            </g>
          )}

          {/* X-axis time labels */}
          {timeTicks.map((t, idx) => (
            <text
              key={`${t.label}-${idx}`}
              x={xForSlot(t.slot)}
              y={lowerBot + 17}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={t.label === "now" ? "600" : "400"}
              fill={t.label === "now" ? "#7a532e" : "#7c7970"}
            >
              {t.label}
            </text>
          ))}
        </svg>

        {/* Floating scrub tooltip */}
        {activeReading && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-2xl bg-[#1e1e1c]/92 text-white px-3.5 py-2.5 text-[12px] shadow-lg backdrop-blur-sm tabular-nums"
            style={{
              left: `${Math.min(72, Math.max(4, (activeReading.slotIndex / totalSlots) * 86))}%`,
            }}
          >
            <div className="flex items-center gap-2 font-medium mb-1">
              <span>{activeReading.timeLabel}</span>
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold text-white"
                style={{ backgroundColor: CLASS_BADGE_COLOR[activeReading.warningClass] }}
              >
                {activeReading.warningClass}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-white/85">
              <span>Water Level:</span>
              <span className="font-semibold text-white text-right">
                {activeReading.waterLevelM.toFixed(2)} m
              </span>
              <span>Raw Distance:</span>
              <span className="text-right">{activeReading.rawDistanceCm.toFixed(1)} cm</span>
              <span>DS18B20 Temp:</span>
              <span className="text-right">{activeReading.airTempC.toFixed(1)} °C</span>
              <span>Smart RSRP:</span>
              <span className="text-right">{activeReading.rssiDbm} dBm</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
