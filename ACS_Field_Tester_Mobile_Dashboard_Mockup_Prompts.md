# ACS Field Tester (Model ACS FT-1.0) — Mobile Dashboard Mockup Prompts

Промпты для генерации мокапов мобильного дашборда (iOS / Android Fleet App) для **ACS Field Tester (Model ACS FT-1.0)** — безэкранного анализатора Wiegand + OSDP v2.2 с подключением по BLE.

---

## 1. Фотореалистичный мокап: 2 экрана рядом (Wiegand + OSDP v2.2)
*Рекомендуется для презентаций, лендингов и генераторов изображений (Nano Banana / Gemini / Midjourney / Flux). Показывает глубину обоих протоколов без перегрузки одного экрана.*

```text
High-resolution UI/UX showcase mockup of two modern bezel-less smartphones side-by-side on a matte dark-slate surface next to a rugged matte-black "ACS FIELD TESTER FT-1.0" hardware analyzer (with green, orange, yellow, and black pluggable terminal blocks). Both screens feature an industrial dark-mode interface ("Fluke for Access Control" style, #0B0F14 background, crisp sans-serif + tabular monospace typography, emerald green, electric cyan, and amber accents).

LEFT PHONE — "WIEGAND" TAB ACTIVE:
- Header: "ACS FT-1.0" (Green BLE dot), segmented toggle [WIEGAND (active) | OSDP v2.2], "7D .EBBX REC ●" badge.
- Card 1 — Multi-Format Card Decode:
  • Big monospace HEX readout: "0x1A3F204" (26-bit) with "PARITY: OK" green badge and "Replay" button.
  • Stacked decoded format rows:
    - "H10301 (26-bit): FC 104 · ID 48291"
    - "34-bit Generic: FC 415 · ID 16900"
    - "Corp 1000 (35-bit): N/A (Bit len mismatch)"
- Card 2 — D0 / D1 Signal Timings & Lines:
  • Mini square-wave timing diagram for D0 (cyan) and D1 (emerald).
  • Metrics grid: "D0 Pulse: 50 µs", "D1 Pulse: 52 µs", "Bit Interval: 1.98 ms", "Idle: 4.9V / 4.9V".
  • Line status pills: "D0/D1 Polarity: OK", "Panel LED: GRN", "BUZZ: Active".
- Card 3 — Reader Power Voltmeter & Logger:
  • Live readout: "12.18 VDC" (Min Sag: "11.42V", Max: "12.24V") + real-time voltage trace graph with "Log to .ebbx" toggle ON.

RIGHT PHONE — "OSDP v2.2" TAB ACTIVE:
- Header: "ACS FT-1.0" (Green BLE dot), segmented toggle [WIEGAND | OSDP v2.2 (active)], "120Ω TERM: ON" pill.
- Card 1 — Secure Channel & Key Status:
  • Prominent status badge: "SC MODE: ON (AES-128)" in emerald green (with subtle indicator for Plaintext fallback).
  • Key row: "Key: Custom SCBK (•••• 7F3A)" + "SCBK-D Check" / "Provision" button.
- Card 2 — Discovered Bus Devices ("2 PD Found"):
  • Compact device list:
    - "PD 0x00 · HID Signo 40 · 115200 bps · RTT 2.1ms [ONLINE]"
    - "PD 0x01 · Mullion Reader · 115200 bps · RTT 2.4ms [ONLINE]"
  • Bus health strip: "CRC Err: 0 | NAK: 0 | A/B Polarity: OK".
- Card 3 — OSDP Card Decode (osdp_RAW):
  • Latest credential frame: "osdp_RAW (26-bit) → HEX: 0x1A3F204 | FC: 104 · ID: 48291" + timestamp "14:22:08.19".
- Bottom Sticky Bar (both phones): "Auto-Diagnose (15s)" primary button and "Export PDF" button.

Lighting & Style: Clean studio product photography, sharp legible screen UI, subtle glass reflection, 8k, photorealistic.
```

---

## 2. Чистый 1-экранный UI-макет (для Figma AI / v0 / Stitch / Tailwind)
*Плоский экран 390×844px со сводкой обоих протоколов и активным переключателем вкладок.*

```text
Design a crisp, high-contrast dark-mode mobile app UI screen (390x844px) for "ACS Field Tester (Model FT-1.0)" — an industrial BLE diagnostic dashboard for access control engineers.

Style: Deep obsidian background (#0B0F14), card surfaces (#141A22) with 1px slate borders (#242E3D), tabular monospace font for all hex, timings, and voltages, high-legibility emerald (#10B981), cyan (#06B6D4), and amber (#F59E0B) status indicators.

Layout:
1. Top Bar: "ACS FT-1.0 ● BLE" | Segmented Tab Switcher: [Wiegand] [OSDP v2.2] | ".ebbx REC ● 14h" badge.
2. Wiegand Card Decoder & Timings Section:
   - Full HEX: "0x1A3F204 (26-bit)" + "Parity: OK" + "Emulate" button.
   - Format table: "26-bit H10301: FC 104 / ID 48291" | "34-bit: FC 415 / ID 16900" | "37-bit: —".
   - D0/D1 Timings row: "D0 Width: 50µs" | "D1 Width: 52µs" | "Interval: 2.0ms" | "LED/BUZZ: OK".
3. Reader PSU Voltmeter & Logger Card:
   - "12.18 VDC" (Min: 9.4V Sag Alert) + compact sparkline voltage graph + "Logger: ON".
4. OSDP v2.2 Bus & Security Section:
   - Status pills: "SC: ON (AES-128)" | "Key: Custom SCBK (••••7F3A)" | "Devices: 2 PD Found (0x00, 0x01)" | "120Ω: ON".
   - Decoded OSDP Card row: "osdp_RAW → 0x1A3F204 | FC 104 · ID 48291 | CRC Err: 0".
5. Bottom Action Bar: "Run 15s Auto-Diagnose" (primary CTA) + "PDF Report".
```

---

## 3. Общий продуктовый мокап (1 смартфон рядом с прибором FT-1.0)
*Фокус на «15-секундном тесте здоровья двери» и общем позиционировании «Fluke for Access Control».*

```text
High-resolution product photography mockup of a modern bezel-less smartphone lying on a matte dark-slate workbench next to a rugged matte-black hardware diagnostic analyzer ("ACS FIELD TESTER FT-1.0" with green, orange, yellow, and black pluggable terminal blocks). The smartphone screen displays a sleek, ultra-crisp dark-mode mobile app UI for access control field diagnostics.

UI Design on the smartphone screen:
- Aesthetic: Industrial dark mode ("Fluke for Access Control" precision instrument style), obsidian charcoal background (#0D1117), subtle 1px card borders, high-contrast typography (Inter + monospace telemetry), electric cyan/blue, emerald green, and amber warning accents.
- Top Status Bar: "ACS FT-1.0" with a green BLE connected dot, signal strength icon, and a pill badge "SNIFF (HI-Z): OSDP v2.2".
- Hero Card ("15-SECOND AUTO-DIAGNOSE"): Prominent emerald green "PASS" status badge with 4 compact check chips: "D0/D1 Polarity: OK", "120Ω Term: ON", "OSDP SCBK: Valid", "Inrush Sag: None". A clean primary button "Run 15s Test".
- Power Rail & Sag Monitor Card: Large monospace readout "12.2 VDC" with "Min Sag: 11.4V" in crisp text, paired with a smooth glowing cyan-and-amber real-time oscilloscope voltage sparkline graph.
- Live Bus Telemetry Card: Compact decoded packet stream showing "OSDP v2.2 · 115200 bps · Addr 0x00" and recent log rows: "POLL → ACK (2ms)", "CARD READ: Wiegand 26-bit | FC: 104 | ID: 48291", "LED/BUZZ: Verified".
- Bottom Action Bar: "7D .EBBX LOG (REC ●)" status indicator, "Emulate Card" button, and "PDF Report" export button.

Lighting & Composition: Studio-quality soft directional lighting, shallow depth of field, sharp focus on the smartphone screen UI, realistic glass reflections, clean industrial engineering aesthetic, 8k, photorealistic.
```
