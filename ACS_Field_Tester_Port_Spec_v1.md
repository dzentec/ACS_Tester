# ACS Field Tester (Model ACS FT-1.0) — Hardware Port & Enclosure Spec v1.2

**Prepared for:** Faseen (OEM / R&D Partner)  
**Date:** December 2026  
**Architecture:** Screenless, Battery-Free, 13-Pin / 4-Block Hybrid Analyzer (Parallel Wiegand + Single-Port OSDP v2.2 + Differential Lock Sense)

![ACS Field Tester — 13-Pin Hybrid Enclosure](ACS_Tester_v3.jpeg)

---

## 1. Connector & Port Matrix (13 Terminal Pins Total)

All field wiring blocks are **pluggable terminal blocks, 5.0 mm pitch** (confirm `5.0 mm` vs `5.08 mm` exact part number before PCB layout).

| Enclosure Edge | Port Label | Connector | Color | Pinout (Left → Right) | Primary Function |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Top** | **`WG`** | 6-pin Pluggable TB, 5.0 mm | Green | `D0`, `D1`, `LED`, `BUZZ`, `GND`, `VDC` | Parallel Wiegand tap (`≥100 kΩ` Hi-Z) + Open-Drain TX card emulation & `LED`/`BUZZ` control + reader `VDC` monitor (`V_reader`) |
| **Bottom** *(Left)* | **`PWR`** | 2-pin Pluggable TB, 5.0 mm | Orange | `PWR+`, `PWR-` | Wide-range `5–48V DC` tester power input & rail monitor |
| **Bottom** *(Center-Left)* | **`LOCK`** | 2-pin Pluggable TB, 5.0 mm | Yellow | `LOCK+`, `LOCK-` | Independent pluggable differential `0–30V AC/DC` Lock Sense (`V_lock`, RMS/sag capture, isolated from `GND`) — unplugs without dropping tester power |
| **Top** *(Right)* | **`OSDP`** | 3-pin Pluggable TB, 5.0 mm | Black | `A`, `B`, `GND` | Isolated RS-485 single port (`Sniff (Hi-Z)`, `ACU / CP` emulation, or `PD` emulation) with software-switched `120 Ω` termination |
| **Bottom** *(Right)* | **`USB-C`** | Recessed USB Type-C | Metal | `USB-C` (5V PWR / Data) | Power bank supply for passive tests; firmware update & log export (moved from side edge to bottom-right edge in place of removed lower OSDP block) |

**Total field terminal pins:** `6 + 2 + 2 + 3 = 13 pins` across 4 independent pluggable terminal blocks (+ recessed `USB-C` on bottom edge).

---

## 2. Front Panel Indicators & Controls

- **3× RGB LEDs:**
  - `PWR / BLE` *(Green / Bluetooth icon)* — power rail status & BLE connection state
  - `WG / OSDP` *(Blue / Bus icon)* — active Wiegand or OSDP v2.2 bus telemetry / error indicator
  - `LOG / ERR` *(White/Amber / Lock icon)* — 7-day `.ebbx` recording & fault / Secure Channel status
- **Buzzer:** Recessed grille slots for hands-free pass/fail/sag tones
- **Button:** Single tactile push button `PAIR / DIAGNOSE`
- **Enclosure Features:** Matte-black rugged housing with clean molded side walls (no side-edge ports), chamfered corner bumpers, 4 corner hex/Torx screws, bottom-left metal keyring/lanyard loop
- **Silkscreen Text:**
  - `ACS` / `FIELD TESTER`
  - `WIEGAND • OSDP v2.2 • DIAGNOSTICS`
  - `MODEL ACS FT-1.0 | DESIGNED FOR FASEEN`
  - `SCREENLESS & BATTERY-FREE | 5-48V DC & USB-C`
  - `7D .EBBX` badge

---

## 3. Operating Modes Enabled by 13-Pin / 4-Block Layout

1. **Wiegand Parallel Tap & TX Emulation (`WG` 6-pin):**
   - **Hi-Z Parallel Monitor (`≥100 kΩ`):** Sniffs `D0`/`D1`/`LED`/`BUZZ` and measures reader `VDC` without breaking the door loop (door stays live if tester loses power — no Wiegand bypass relays needed).
   - **Auto-Invert `D0/D1` Swap Decode:** When `D0`/`D1` are physically reversed, detects parity/format mismatch, automatically decodes the inverted bitstream, and flags `D0/D1 Swapped`.
   - **Open-Drain TX & `LED`/`BUZZ` Control:** Transmits emulated credentials in 26/34/37-bit (and custom) formats directly onto the parallel bus (with optional `TX Swap D0↔D1` to verify controller input even before rewiring) and drives `LED`/`BUZZ` active-low.
   - **Standalone Reader Bench Test:** Switchable internal `5V` pull-ups on `D0`/`D1` when testing a reader disconnected from a panel.
2. **OSDP v2.2 Single-Port Analyzer & Emulator (`OSDP` 3-pin: `A`, `B`, `GND`):**
   - **`Sniff (Hi-Z)` Mode:** Passive parallel RS-485 monitor without breaking the door loop (door stays live if tester loses power — no NC bypass relays needed).
   - **`ACU / CP` Mode:** Emulates an access control unit / controller to poll, scan, and test a reader (`PD`).
   - **`PD` Mode:** Emulates a peripheral device / reader toward the controller.
   - Plaintext & known-SCBK sessions can be decoded/injected. Unknown custom `SCBK` sessions fall back to passive `Sniff (Hi-Z)` electrical & timing diagnostics (`A/B` polarity, baud, `Poll→ACK RTT`, `CRC %`).
3. **Simultaneous Reader & Lock Power Diagnostics (Separate `PWR` 2-pin + `LOCK` 2-pin):**
   - **US Split-Power Support (Altronix / LifeSafety Power):** Measures `V_lock` (`LOCK+`/`LOCK-`) independently from `V_reader` (`WG VDC`), capturing `50–200 ms` lock strike inrush sags, blown `ACM8` PTC fuses, and `FACP` fire-alarm disconnects.
   - **Differential `0–30V AC/DC` Input:** `LOCK+`/`LOCK-` uses a high-impedance differential divider (never tied to `PWR-` / `GND`) to prevent ground loops between separate panel and lock power supplies, with automatic `DC` vs `24VAC (60 Hz)` RMS detection.

---

## 4. Open Engineering TBDs to Freeze with Faseen

- [ ] **Exact TB Pitch:** Confirm `5.0 mm` vs `5.08 mm` (US/TW Phoenix/Degson standard) and mating plug part numbers.
- [ ] **Power & Lock Sense Scope:** Confirm `5–48V DC` input on `PWR+`/`PWR-` and differential `0–30V AC/DC` (including `24VAC 60 Hz` RMS detection) on `LOCK+`/`LOCK-` without tying `LOCK-` to `GND`.
- [x] **No Bypass Relays Required:** Both `WG` (6P) and `OSDP` (3P) use parallel `Sniff (Hi-Z)` taps, so live doors stay operational if tester power is lost during 7-day `.ebbx` logging — no NC bypass relays are required on PCB.
- [ ] **OSDP Termination:** Single software-switched `120 Ω` terminator on the `OSDP` 3P port (`A`/`B`, default OFF in `Sniff (Hi-Z)`).
- [ ] **Isolation & Protection Ratings:** Specify RS-485 galvanic isolation voltage (e.g., 1–2.5 kVrms), ESD/TVS levels, switchable `5V` Wiegand pull-ups, and unpowered high-Z clamping on `D0`/`D1` (no phantom back-powering).
- [ ] **Previous Vision Docs Alignment:** Clarify that `V_lock` sense (`FR-15`) is now integrated via `LOCK+`/`LOCK-` on the 13-pin / 4-block FT-1.0 enclosure, while dedicated `REX / DPS` dry-contact inputs and `Current Clamp` port remain excluded from v1.0 (or scheduled as a separate BLE accessory).
- [ ] **Wi-Fi Hardware Readiness:** If Phase 2 `100 kS/s` Wi-Fi Scope-View stays on the same PCB, specify a BLE + Wi-Fi SoC (e.g., ESP32-S3 class) in the BOM.
