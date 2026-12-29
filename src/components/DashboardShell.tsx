"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Home,
  LayoutGrid,
  Radio,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  buildDaySeries,
  buildSevenDaySummary,
  DEFAULT_THRESHOLDS,
  INITIAL_ALERT_EVENTS,
  SCENARIO_PRESETS,
  STATION_INFO,
} from "@/lib/mockTelemetry";
import { getSirenPhaseAt, SirenAudioController } from "@/lib/sirenEngine";
import {
  AlertEvent,
  NavTab,
  ScenarioId,
  ThresholdConfig,
  UserRole,
  WarningClass,
} from "@/lib/types";
import { WaterLevelChart } from "./WaterLevelChart";
import { SevenDayChart } from "./SevenDayChart";
import { StationPowerCard } from "./StationPowerCard";
import { TodaySummaryCard } from "./TodaySummaryCard";
import { AlertLogsView } from "./AlertLogsView";
import { ThresholdRulesView } from "./ThresholdRulesView";
import { LoginPreviewModal } from "./LoginPreviewModal";

const ROLE_LABELS: Record<UserRole, string> = {
  official: "Official",
  bpso: "BPSO",
  cdrrmo: "CDRRMO",
  admin: "Admin",
};

const PILL_DOT_COLOR: Record<WarningClass, string> = {
  Normal: "#4f845b",
  Yellow: "#c89428",
  Orange: "#d16d2f",
  Red: "#c24136",
  OUT_OF_RANGE_HIGH: "#c24136",
};

const STAGE_THEME: Record<
  Exclude<WarningClass, "Normal">,
  {
    color: string;
    bgClass: string;
    borderClass: string;
    title: string;
    vignetteShadow: string | null;
  }
> = {
  Yellow: {
    color: "#c89428",
    bgClass: "bg-[#dca846]/14",
    borderClass: "border-[#c89428]/35",
    title: "YELLOW ALERT · LEVEL 1",
    vignetteShadow: null,
  },
  Orange: {
    color: "#d16d2f",
    bgClass: "bg-[#d16d2f]/14",
    borderClass: "border-[#d16d2f]/40",
    title: "ORANGE ALARM · LEVEL 2",
    vignetteShadow: "inset 0 0 70px rgba(209, 109, 47, 0.20)",
  },
  Red: {
    color: "#c24136",
    bgClass: "bg-[#c24136]/14",
    borderClass: "border-[#c24136]/45",
    title: "RED CRITICAL · LEVEL 3",
    vignetteShadow: "inset 0 0 95px rgba(194, 65, 54, 0.30)",
  },
  OUT_OF_RANGE_HIGH: {
    color: "#c24136",
    bgClass: "bg-[#c24136]/16",
    borderClass: "border-[#c24136]/50",
    title: "BLIND-ZONE RED LATCH (OUT_OF_RANGE_HIGH)",
    vignetteShadow: "inset 0 0 100px rgba(194, 65, 54, 0.34)",
  },
};

export function DashboardShell() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("normal");
  const [day, setDay] = useState<"today" | "yesterday">("today");
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>("official");
  const [thresholds, setThresholds] = useState<ThresholdConfig>(DEFAULT_THRESHOLDS);
  const [alerts, setAlerts] = useState<AlertEvent[]>(INITIAL_ALERT_EVENTS);
  const [liveJitter, setLiveJitter] = useState(0);
  const [clockLabel, setClockLabel] = useState("Sunday 27 December · 9:45 pm");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [sirenElapsedSec, setSirenElapsedSec] = useState(0);
  const audioRef = useRef<SirenAudioController | null>(null);

  // Hydration-safe client clock + subtle 5-second ultrasonic sample jitter
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      const timeStr = now
        .toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
        .toLowerCase();
      setClockLabel(`${formatted} · ${timeStr}`);
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 30_000);
    const sampleTimer = setInterval(() => {
      setLiveJitter((prev) => (prev === 0 ? 0.01 : prev === 0.01 ? -0.01 : 0));
    }, 5_000);
    return () => {
      clearInterval(clockTimer);
      clearInterval(sampleTimer);
    };
  }, []);

  const baseScenario = SCENARIO_PRESETS[scenarioId];
  const activeScenario = useMemo(() => {
    if (baseScenario.isOffline || baseScenario.id === "blind_zone") {
      return baseScenario;
    }
    const wl = Number((baseScenario.currentWlM + liveJitter).toFixed(2));
    return {
      ...baseScenario,
      currentWlM: wl,
      rawDistanceCm: Number(((STATION_INFO.sensorHeightM - wl) * 100).toFixed(1)),
    };
  }, [baseScenario, liveJitter]);

  const isWarningActive =
    activeScenario.warningClass !== "Normal" && !activeScenario.isOffline;

  // Reset 30-second siren timeline whenever scenario changes
  useEffect(() => {
    setSirenElapsedSec(0);
  }, [scenarioId]);

  // 200 ms precision tick for the 30-second rhythmic siren & LED beacon
  useEffect(() => {
    if (!isWarningActive) return;
    const isRepeating = activeScenario.warningClass !== "Yellow";
    const timer = setInterval(() => {
      setSirenElapsedSec((prev) => {
        const next = Number((prev + 0.2).toFixed(1));
        if (next >= 30) {
          return isRepeating ? 0 : 30;
        }
        return next;
      });
    }, 200);
    return () => clearInterval(timer);
  }, [isWarningActive, activeScenario.warningClass]);

  const sirenPhase = useMemo(
    () => getSirenPhaseAt(activeScenario.warningClass, sirenElapsedSec),
    [activeScenario.warningClass, sirenElapsedSec]
  );

  // Sync Web Audio horn synthesizer with siren phase and mute toggle
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new SirenAudioController();
    }
    const shouldPlay = soundEnabled && isWarningActive && sirenPhase.isOn;
    audioRef.current.setTone(
      shouldPlay,
      shouldPlay ? activeScenario.warningClass : null
    );
  }, [soundEnabled, isWarningActive, sirenPhase.isOn, activeScenario.warningClass]);

  // Clean up AudioContext on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    if (!audioRef.current) {
      audioRef.current = new SirenAudioController();
    }
    if (!soundEnabled) {
      audioRef.current.unlock();
      if (activeScenario.warningClass === "Yellow" && sirenElapsedSec >= 30) {
        setSirenElapsedSec(0);
      }
      setSoundEnabled(true);
    } else {
      audioRef.current.stop();
      setSoundEnabled(false);
    }
  };

  const handleAuditionStage = (stage: "yellow" | "orange" | "red") => {
    if (!audioRef.current) {
      audioRef.current = new SirenAudioController();
    }
    audioRef.current.unlock();
    setScenarioId(stage);
    setSirenElapsedSec(0);
    setSoundEnabled(true);
    setActiveTab("overview");
  };

  const { readings, nowSlot } = useMemo(
    () => buildDaySeries(day, activeScenario, thresholds),
    [day, activeScenario, thresholds]
  );

  const sevenDays = useMemo(
    () => buildSevenDaySummary(activeScenario),
    [activeScenario]
  );

  const peakTodayM = useMemo(() => {
    if (readings.length === 0) return activeScenario.currentWlM;
    return Math.max(...readings.map((r) => r.waterLevelM), activeScenario.currentWlM);
  }, [readings, activeScenario.currentWlM]);

  const lastPacketLabel =
    readings[readings.length - 1]?.timeLabel ?? "9:45 pm";

  const lteQuality =
    activeScenario.rssiDbm >= -95
      ? { text: "Good", color: "#4f845b" }
      : activeScenario.rssiDbm >= -104
      ? { text: "Fair", color: "#c89428" }
      : { text: "Weak", color: "#c24136" };

  const handleAcknowledge = (alertId: number) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.alertId === alertId
          ? {
              ...a,
              acknowledgedAt: "Just now",
              acknowledgedBy: `${ROLE_LABELS[userRole]} (Casisang)`,
            }
          : a
      )
    );
  };

  const stageTheme =
    activeScenario.warningClass !== "Normal"
      ? STAGE_THEME[activeScenario.warningClass]
      : null;

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col px-4 py-3.5 sm:px-6 sm:py-4 max-w-[1440px] mx-auto">
      {/* WCAG-safe screen-edge emergency vignette synced to siren ON phase */}
      {isWarningActive && stageTheme?.vignetteShadow && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-500 ${
            sirenPhase.isOn ? "opacity-100 animate-vignette-breathe" : "opacity-0"
          }`}
          style={{ boxShadow: stageTheme.vignetteShadow }}
        />
      )}

      {/* Top Header Bar matching inspo */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-[#1e1e1c] leading-none">
            Mamala Bridge
          </h1>
          <p className="text-[12.5px] text-[#6f6d66] mt-1">
            {clockLabel} · Brgy. Casisang, Malaybalay City
          </p>
        </div>

        {/* Right Header Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Pill 1: Now · Warning Class */}
          <div className="glass-pill rounded-full px-3 py-1.5 text-[12px] flex items-center gap-1.5 tabular-nums">
            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
              {isWarningActive && sirenPhase.isOn && (
                <span
                  className="absolute inline-flex h-full w-full rounded-full animate-beacon-ring"
                  style={{ backgroundColor: PILL_DOT_COLOR[activeScenario.warningClass] }}
                />
              )}
              <span
                className="relative inline-flex h-2 w-2 rounded-full"
                style={{ backgroundColor: PILL_DOT_COLOR[activeScenario.warningClass] }}
              />
            </span>
            <span className="text-[#6f6d66]">Now ·</span>
            <strong className="font-semibold text-[#1e1e1c]">
              {activeScenario.warningClass === "OUT_OF_RANGE_HIGH"
                ? "Red Latch"
                : activeScenario.warningClass}
            </strong>
          </div>

          {/* Status Pill 2: Smart LTE Signal */}
          <div className="glass-pill rounded-full px-3 py-1.5 text-[12px] flex items-center gap-1.5 tabular-nums">
            <span className="text-[#6f6d66]">Smart LTE ·</span>
            <span className="font-semibold" style={{ color: lteQuality.color }}>
              {lteQuality.text}
            </span>
            <span className="text-[#1e1e1c] font-medium">
              · {activeScenario.rssiDbm} dBm
            </span>
          </div>

          {/* Siren Audio Toggle Pill */}
          <button
            type="button"
            onClick={toggleSound}
            title="Toggle simulated 30-second horn siren audio"
            className={`glass-pill rounded-full px-3 py-1.5 text-[12px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              soundEnabled
                ? isWarningActive
                  ? "ring-1 ring-[#c24136]/40 text-[#9e2c23]"
                  : "ring-1 ring-[#4f845b]/40 text-[#3d6b48]"
                : "text-[#5c5952] hover:text-[#1e1e1c]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? "Siren: On" : "Siren: Muted"}</span>
          </button>

          {/* Demo Scenario Selector Pill */}
          <div className="glass-pill rounded-full px-3 py-1 text-[12px] flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6f6d66]" />
            <select
              aria-label="Select demo scenario"
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value as ScenarioId)}
              className="bg-transparent text-[12px] font-medium text-[#1e1e1c] outline-none cursor-pointer pr-1"
            >
              {Object.values(SCENARIO_PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  Demo: {preset.label}
                </option>
              ))}
            </select>
          </div>

          {/* Home Pill */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("overview");
              setMenuOpen(false);
            }}
            className={`glass-pill rounded-full px-3 py-1.5 text-[12px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "overview"
                ? "text-[#1e1e1c] ring-1 ring-[#1e1e1c]/15"
                : "text-[#5c5952] hover:text-[#1e1e1c]"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </button>

          {/* Menu Dropdown Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`glass-pill rounded-full px-3 py-1.5 text-[12px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab !== "overview" || menuOpen
                  ? "text-[#1e1e1c] ring-1 ring-[#1e1e1c]/15"
                  : "text-[#5c5952] hover:text-[#1e1e1c]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Menu
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#fbfaf6]/96 backdrop-blur-md border border-white shadow-xl p-1.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("overview");
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium text-[#1e1e1c] hover:bg-[#ece8dd]/80 cursor-pointer"
                >
                  Overview Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("logs");
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium text-[#1e1e1c] hover:bg-[#ece8dd]/80 cursor-pointer"
                >
                  Alert &amp; Telemetry Logs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("rules");
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium text-[#1e1e1c] hover:bg-[#ece8dd]/80 cursor-pointer"
                >
                  Thresholds &amp; Siren Rules
                </button>
                <div className="my-1 border-t border-[#e5e1d7]" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setLoginOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[13px] text-[#5c5952] hover:bg-[#ece8dd]/80 flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#4f845b]" />
                    Role: {ROLE_LABELS[userRole]}
                  </span>
                  <span className="text-[11px] text-[#7c7970]">Switch</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Station Offline (>15 min) Watchdog Banner */}
      {activeScenario.isOffline && (
        <div className="shrink-0 mb-3 rounded-[18px] bg-[#c24136]/12 border border-[#c24136]/30 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#7e221b]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#c24136] shrink-0" />
            <span>
              <strong>STATION OFFLINE ({activeScenario.silentMinutes} min silent):</strong>{" "}
              Last LTE telemetry at {lastPacketLabel}. Local 30s siren &amp; LED beacon remain autonomous.
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold">
            <Radio className="w-3.5 h-3.5" />
            Retrying Smart 4G LTE
          </span>
        </div>
      )}

      {/* Synchronized Live Siren & IP65 LED Beacon Banner (Yellow / Orange / Red / Blind-Zone) */}
      {isWarningActive && stageTheme && (
        <div
          className={`shrink-0 mb-3 rounded-[18px] border px-3.5 py-2 backdrop-blur-md transition-all duration-300 ${stageTheme.bgClass} ${stageTheme.borderClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {/* Pulsing IP65 Visual LED Beacon */}
              <div className="relative flex h-6 w-6 items-center justify-center shrink-0">
                {sirenPhase.isOn && (
                  <span
                    className="absolute inset-0 rounded-full animate-beacon-ring"
                    style={{ backgroundColor: stageTheme.color }}
                  />
                )}
                <span
                  className="relative flex h-3.5 w-3.5 rounded-full border-2 border-white shadow-sm transition-all duration-300"
                  style={{
                    backgroundColor: sirenPhase.isOn ? stageTheme.color : "#b6b1a6",
                    boxShadow: sirenPhase.isOn
                      ? `0 0 12px ${stageTheme.color}`
                      : "none",
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
                <span
                  className="text-[12px] font-bold tracking-wide"
                  style={{ color: stageTheme.color }}
                >
                  {stageTheme.title}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold transition-colors duration-200 ${
                    sirenPhase.isOn
                      ? "text-white"
                      : "bg-white/70 text-[#6f6d66]"
                  }`}
                  style={
                    sirenPhase.isOn
                      ? { backgroundColor: stageTheme.color }
                      : undefined
                  }
                >
                  {sirenPhase.isOn ? "HORN ON" : "HORN OFF"}
                </span>
                <span className="text-[12px] text-[#4a4842]">
                  WL {activeScenario.currentWlM.toFixed(2)} m ·{" "}
                  {activeScenario.activePatternLabel} ·{" "}
                  {sirenPhase.elapsedSec.toFixed(1)}s / 30.0s
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeScenario.warningClass === "Yellow" &&
                sirenElapsedSec >= 30 && (
                  <button
                    type="button"
                    onClick={() => setSirenElapsedSec(0)}
                    className="glass-pill rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[#1e1e1c] inline-flex items-center gap-1 cursor-pointer hover:bg-white"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Replay
                  </button>
                )}

              <button
                type="button"
                onClick={toggleSound}
                className="rounded-full px-3 py-1 text-[11.5px] font-semibold text-white inline-flex items-center gap-1.5 shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: stageTheme.color }}
              >
                {soundEnabled ? (
                  <>
                    <VolumeX className="w-3 h-3" />
                    Mute Siren
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3 h-3" />
                    Play Siren
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 30-second live progress bar */}
          <div className="mt-1.5 h-1 w-full rounded-full bg-white/55 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${sirenPhase.progressPct}%`,
                backgroundColor: stageTheme.color,
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Views */}
      {activeTab === "overview" && (
        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* Left Column (approx 68% -> 8/12 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-3.5 min-h-0">
            <div
              className="flex-[1.55] min-h-0 flex flex-col rounded-[24px] transition-shadow duration-300"
              style={
                isWarningActive && sirenPhase.isOn && stageTheme
                  ? { boxShadow: `0 0 0 2px ${stageTheme.color}55` }
                  : undefined
              }
            >
              <WaterLevelChart
                day={day}
                onDayChange={setDay}
                readings={readings}
                nowSlot={nowSlot}
                thresholds={thresholds}
              />
            </div>
            <SevenDayChart days={sevenDays} />
          </div>

          {/* Right Column (approx 32% -> 4/12 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-3.5 min-h-0">
            <StationPowerCard scenario={activeScenario} readings={readings} />
            <TodaySummaryCard
              scenario={activeScenario}
              thresholds={thresholds}
              peakTodayM={peakTodayM}
              lastPacketLabel={lastPacketLabel}
            />
          </div>
        </main>
      )}

      {activeTab === "logs" && (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <AlertLogsView
            alerts={alerts}
            readings={readings}
            onAcknowledge={handleAcknowledge}
          />
        </div>
      )}

      {activeTab === "rules" && (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <ThresholdRulesView
            thresholds={thresholds}
            userRole={userRole}
            onUpdateThresholds={setThresholds}
            onResetThresholds={() => setThresholds(DEFAULT_THRESHOLDS)}
            onAuditionStage={handleAuditionStage}
          />
        </div>
      )}

      {/* Subtle Footer */}
      <footer className="shrink-0 mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7c7970] px-1">
        <span>
          {STATION_INFO.stationName} · {STATION_INFO.firmwareVersion} · JSN-SR04T V3.0 + DS18B20
        </span>
        <span>
          Demo Mode (Simulated Mamala Bridge Telemetry) · Role: {ROLE_LABELS[userRole]}
        </span>
      </footer>

      <LoginPreviewModal
        open={loginOpen}
        currentRole={userRole}
        onSelectRole={setUserRole}
        onClose={() => setLoginOpen(false)}
      />
    </div>
  );
}
