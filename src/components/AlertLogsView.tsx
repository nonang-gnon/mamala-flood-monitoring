"use client";

import React, { useState } from "react";
import { CheckCircle2, Radio, Volume2 } from "lucide-react";
import { AlertEvent, WarningClass, WaterLevelReading } from "@/lib/types";

interface AlertLogsViewProps {
  alerts: AlertEvent[];
  readings: WaterLevelReading[];
  onAcknowledge: (alertId: number) => void;
}

const BADGE_STYLE: Record<WarningClass, string> = {
  Normal: "bg-[#4f845b]/15 text-[#3d6b48]",
  Yellow: "bg-[#dca846]/20 text-[#9c6e14]",
  Orange: "bg-[#d16d2f]/20 text-[#ab4f19]",
  Red: "bg-[#c24136]/18 text-[#9e2c23]",
  OUT_OF_RANGE_HIGH: "bg-[#c24136]/18 text-[#9e2c23]",
};

export function AlertLogsView({
  alerts,
  readings,
  onAcknowledge,
}: AlertLogsViewProps) {
  const [filter, setFilter] = useState<"ALL" | "Yellow" | "Orange" | "Red">("ALL");

  const filteredAlerts =
    filter === "ALL"
      ? alerts
      : alerts.filter((a) => a.warningClass === filter);

  const recentReadings = [...readings].slice(-10).reverse();

  return (
    <div className="space-y-4">
      {/* Alert Events Card */}
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-[#1e1e1c]">
              Threshold Alert Events
            </h2>
            <p className="text-[12.5px] text-[#6f6d66]">
              Autonomous 30-second horn siren &amp; IP65 LED beacon activations (`ALERT_EVENTS`)
            </p>
          </div>

          <div className="inline-flex items-center rounded-full bg-[#e6e2d8]/80 p-1">
            {(["ALL", "Yellow", "Orange", "Red"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilter(lvl)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                  filter === lvl
                    ? "bg-white text-[#1e1e1c] shadow-xs"
                    : "text-[#6f6d66] hover:text-[#1e1e1c]"
                }`}
              >
                {lvl === "ALL" ? "All" : lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] tabular-nums">
            <thead>
              <tr className="border-b border-[#e5e1d7] text-[#6f6d66] text-[12px]">
                <th className="pb-2.5 font-medium">Triggered</th>
                <th className="pb-2.5 font-medium">Stage</th>
                <th className="pb-2.5 font-medium">Level</th>
                <th className="pb-2.5 font-medium">30s Siren Pattern</th>
                <th className="pb-2.5 font-medium">Trigger</th>
                <th className="pb-2.5 font-medium">Sync</th>
                <th className="pb-2.5 font-medium text-right">Acknowledgment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8de]">
              {filteredAlerts.map((alert) => (
                <tr key={alert.alertId} className="hover:bg-white/40 transition-colors">
                  <td className="py-3 pr-3 font-medium text-[#1e1e1c] whitespace-nowrap">
                    {alert.triggeredAt}
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                        BADGE_STYLE[alert.warningClass]
                      }`}
                    >
                      {alert.warningClass}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-semibold text-[#1e1e1c]">
                    {alert.waterLevelM.toFixed(2)} m
                  </td>
                  <td className="py-3 pr-3 text-[#4a4842]">
                    <span className="inline-flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-[#7c7970]" />
                      {alert.sirenPattern.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-[#6f6d66]">
                    {alert.triggerType.replaceAll("_", " ")}
                  </td>
                  <td className="py-3 pr-3">
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#4f845b]">
                      <Radio className="w-3 h-3" />
                      {alert.deliveryStatus === "logged_live" ? "Live" : "Buffered retry"}
                    </span>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    {alert.acknowledgedAt ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#4f845b] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {alert.acknowledgedBy}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert.alertId)}
                        className="px-3 py-1 rounded-full bg-[#1e1e1c] text-white text-[11.5px] font-medium hover:bg-[#353531] transition-colors cursor-pointer"
                      >
                        Acknowledge
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Telemetry Readings Card */}
      <section className="glass-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-[17px] font-semibold tracking-tight text-[#1e1e1c]">
            Recent 5-Minute Telemetry Packets
          </h2>
          <p className="text-[12.5px] text-[#6f6d66]">
            Latest compensated readings (`WATER_LEVEL_READINGS`) from LILYGO T-Call A7670E
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] tabular-nums">
            <thead>
              <tr className="border-b border-[#e5e1d7] text-[#6f6d66] text-[12px]">
                <th className="pb-2.5 font-medium">Timestamp</th>
                <th className="pb-2.5 font-medium">Water Level</th>
                <th className="pb-2.5 font-medium">Raw d</th>
                <th className="pb-2.5 font-medium">DS18B20</th>
                <th className="pb-2.5 font-medium">Class</th>
                <th className="pb-2.5 font-medium">LiFePO4</th>
                <th className="pb-2.5 font-medium text-right">Smart RSRP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8de]">
              {recentReadings.map((r) => (
                <tr key={r.readingId} className="hover:bg-white/40 transition-colors">
                  <td className="py-2.5 pr-3 text-[#1e1e1c] font-medium whitespace-nowrap">
                    {r.deviceTimestamp}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1e1e1c]">
                    {r.waterLevelM.toFixed(2)} m
                  </td>
                  <td className="py-2.5 pr-3 text-[#6f6d66]">{r.rawDistanceCm.toFixed(1)} cm</td>
                  <td className="py-2.5 pr-3 text-[#6f6d66]">{r.airTempC.toFixed(1)} °C</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        BADGE_STYLE[r.warningClass]
                      }`}
                    >
                      {r.warningClass}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-[#4a4842]">{r.batteryVoltage.toFixed(2)} V</td>
                  <td className="py-2.5 text-right text-[#4f845b] font-medium">
                    {r.rssiDbm} dBm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
