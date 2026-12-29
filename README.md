# Mamala Bridge Flood Monitoring Dashboard

Web-based monitoring dashboard for the **IoT-Based Water-Level Monitoring System with Threshold-Based Siren Warning at Mamala Bridge, Barangay Casisang, Malaybalay City, Bukidnon**.

## System Specifications
- **Station MCU & Modem**: LILYGO T-Call A7670E (ESP32-WROVER + 4G LTE Cat-1, Smart primary SIM)
- **Sensors**: JSN-SR04T V3.0 waterproof ultrasonic (`WL = H - d`, `H = 5.00 m`) + shaded DS18B20 temperature compensation (`Vs = 331.3 + 0.6T`)
- **Provisional Warning Thresholds & 30s Siren Patterns**:
  - **Normal** (`< 2.00 m`): Silent, 5-minute routine LTE telemetry
  - **Yellow Alert** (`>= 2.00 m`): `2s ON / 3s OFF × 6` (40% duty, 30s)
  - **Orange Alarm** (`>= 3.13 m`): `4s ON / 2s OFF × 5` (67% duty, 30s, 5-min repeat)
  - **Red Critical** (`>= 4.00 m` or `OUT_OF_RANGE_HIGH` `d < 20 cm`): `8s ON / 2s OFF × 3` (80% duty, 30s, 5-min repeat)
- **Power Bank**: 50 W monocrystalline solar + True MPPT + 12.8 V 12 Ah LiFePO4 (`122.9 Wh` usable @ 80% DoD, 7.2–10.0 days autonomy)
- **Offline Watchdog**: Flags station `OFFLINE` when silent for `> 15 min`

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Use the scenario selector in the top bar to preview **Normal**, **Yellow Alert**, **Orange Alarm**, **Red Critical**, **Blind-Zone Latch**, and **Station Offline (>15 min)** states.
