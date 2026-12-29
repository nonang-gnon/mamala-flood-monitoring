"use client";

import React, { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { UserRole } from "@/lib/types";

interface LoginPreviewModalProps {
  open: boolean;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onClose: () => void;
}

const ROLES: { id: UserRole; title: string; subtitle: string }[] = [
  {
    id: "official",
    title: "Barangay Official",
    subtitle: "Live water level, warning class, battery, LTE RSSI & historical graphs",
  },
  {
    id: "bpso",
    title: "BPSO Duty Officer",
    subtitle: "Field response, alert acknowledgments & siren verification",
  },
  {
    id: "cdrrmo",
    title: "CDRRMO Coordinator",
    subtitle: "Read-only escalation monitoring & historical flood event logs",
  },
  {
    id: "admin",
    title: "Barangay Administrator",
    subtitle: "Full access including provisional threshold configuration",
  },
];

export function LoginPreviewModal({
  open,
  currentRole,
  onSelectRole,
  onClose,
}: LoginPreviewModalProps) {
  const [email, setEmail] = useState("official@casisang.gov.ph");
  const [password, setPassword] = useState("••••••••••••");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1e1c]/35 backdrop-blur-xs p-4">
      <div className="glass-card w-full max-w-md p-6 relative bg-[#f7f5ef]/95">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-[#6f6d66] hover:bg-black/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-full bg-[#4f845b]/15 text-[#4f845b] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[17px] font-semibold text-[#1e1e1c]">
              Barangay Casisang Portal
            </h3>
            <p className="text-[12px] text-[#6f6d66]">
              Demo Role Switcher · Mamala Bridge Station 1
            </p>
          </div>
        </div>

        {/* Wireframe-aligned login fields */}
        <div className="space-y-2.5 mb-4">
          <div>
            <label className="block text-[11.5px] text-[#6f6d66] mb-1">
              Institutional Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-white/85 border border-[#ddd8cb] px-3 py-2 text-[13px] text-[#1e1e1c] outline-none focus:border-[#4f845b]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#6f6d66] mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-white/85 border border-[#ddd8cb] px-3 py-2 text-[13px] text-[#1e1e1c] outline-none focus:border-[#4f845b]"
            />
          </div>
        </div>

        <p className="text-[11.5px] font-medium text-[#6f6d66] mb-2">
          Select Active Demo Role
        </p>
        <div className="space-y-2">
          {ROLES.map((r) => {
            const active = r.id === currentRole;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRole(r.id);
                  onClose();
                }}
                className={`w-full text-left rounded-2xl px-3.5 py-2.5 border transition-all cursor-pointer ${
                  active
                    ? "bg-white border-[#4f845b] shadow-xs"
                    : "bg-white/55 border-white/80 hover:bg-white/85"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-semibold text-[#1e1e1c]">
                    {r.title}
                  </span>
                  {active && (
                    <span className="text-[11px] font-semibold text-[#4f845b]">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-[#6f6d66] mt-0.5">{r.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
