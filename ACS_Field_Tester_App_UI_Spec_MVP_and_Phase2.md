# ACS Field Tester (Model ACS FT-1.0) — Спецификация UI/UX мобильного приложения (iOS / Android Fleet App)

**Версия документа:** 1.0  
**Дата:** Декабрь 2026  
**Устройство:** ACS Field Tester (Model ACS FT-1.0) — безэкранный, безбатарейный 13-пиновый гибридный анализатор (4 клеммных блока: параллельный Wiegand + однопортовый OSDP v2.2 `3P` + дифференциальный канал `LOCK SENSE` + `PWR` и нижний `USB-C`, «Fluke for Access Control»)  
**Покрытие:** Часть 1 — МВП (Phase 1: BLE Launch, `FR-01`–`FR-26`) · Часть 2 — Этап 2 (Phase 2: OTA v2 Pro Expansion на той же PCB, `NFR-08`)

---

## 0. Дизайн-система и архитектура навигации

### 0.1. Философия интерфейса: «Precision Field Instrument»
Мобильное приложение является единственным экраном для аппаратного анализатора `ACS FT-1.0` (который оснащён только 3 RGB-светодиодами, зуммером и кнопкой `PAIR / DIAGNOSE`). Интерфейс проектируется для работы:
- в тёмных серверных и слаботочных шкафах (отсутствие засветки глаз);
- под прямым солнечным светом на уличных точках прохода (максимальный контраст `≥ 7:1` для ключевой телеметрии);
- одной рукой в перчатках или с инструментом в другой руке (крупные touch-targets `≥ 44×44 px`, нижняя зона основных действий).

### 0.2. Цветовая палитра (Dark-Mode Industrial Tokens)
Все семантические цвета напрямую синхронизированы с 3 аппаратными RGB-светодиодами на корпусе `ACS FT-1.0`:

| Токен | Hex | Назначение и привязка к LED прибора |
| :--- | :--- | :--- |
| `--bg-obsidian` | `#0B0F14` | Основной фон экрана (глубокий обсидиан, экономия OLED-батареи смартфона) |
| `--bg-surface` | `#121821` | Фон карточек телеметрии и панелей инструментов |
| `--bg-elevated` | `#18202B` | Вложенные блоки, активные сегменты, модальные окна |
| `--border-subtle` | `#263244` | Чёткие `1px` разделители приборной сетки (без размытых теней) |
| `--text-primary` | `#F1F5F9` | Основной текст, крупные значения вольтметра и HEX-фреймов |
| `--text-secondary` | `#94A3B8` | Подписи полей, единицы измерения, вторичные метаданные |
| `--led-green` (`PWR/BLE`) | `#10B981` | **LED 1 `PWR/BLE`:** Питание в норме, BLE подключён, `PASS`, `SC ON`, `PARITY: OK` |
| `--led-cyan` (`WG/OSDP`) | `#06B6D4` | **LED 2 `WG/OSDP`:** Активный обмен по шине, D0/D1 импульсы, OSDP Poll/ACK, Wi-Fi Scope |
| `--led-amber` (`LOG/ERR`) | `#F59E0B` | **LED 3 `LOG/ERR` (Warn):** `WARN`, `PSU-Sag`, запись `.ebbx`, отсутствует `120Ω` |
| `--status-fault` | `#EF4444` | **LED 3 `LOG/ERR` (Fault):** `FAIL`, перепутаны `D0/D1` или `A/B`, КЗ, `Unknown SCBK`, высокий `CRC Err` |

> **Правило доступности (WCAG 2.1 AA):** Цвет никогда не является единственным индикатором состояния. Каждый статус сопровождается текстовой меткой (`PASS`, `WARN`, `FAIL`, `SWAP`) и иконкой/символом (`✓`, `▲`, `✕`).

### 0.3. Типографика и сетка
- **UI-шрифт:** `Inter` / `SF Pro Text` / `Roboto` (размеры: `12px` micro-label uppercase, `14px` body, `16px` section title).
- **Телеметрия (числа, HEX, вольтаж, тайминги):** `JetBrains Mono` / `SF Mono` / `Roboto Mono` с обязательным `font-variant-numeric: tabular-nums`, чтобы цифры не «прыгали» при обновлении в реальном времени.
- **Скругления:** Строгая приборная геометрия: `4px` для бейджей и кнопок, `8px` для карточек, `6px` для сегментных переключателей.
- **Сетка:** Базовый шаг `4px` (`8px` / `12px` / `16px`).

### 0.4. Архитектура навигации

#### Постоянный верхний статус-бар (Hardware Telemetry Header)
Присутствует на всех экранах и зеркалирует физическое состояние подключённого прибора:
1. **Идентификатор донгла и BLE:** `ACS FT10-0482` + уровень сигнала `RSSI -54 dBm` (кнопка быстрого переключения в `Fleet`).
2. **Виртуальные LED-индикаторы:** 3 компактных индикатора `PWR/BLE`, `WG/OSDP`, `LOG/ERR`, повторяющие цвет и мигание светодиодов на корпусе.
3. **Индикатор автономности:** Бейдж `ZERO-CLOUD` / `AIRPLANE OK` (`FR-25`, `NFR-11`).
4. **Индикатор чёрного ящика:** Пилюля `.ebbx REC ●` с длительностью текущей сессии (например, `14h 22m`).

#### Нижняя панель навигации (Bottom Tab Bar)
- **В Phase 1 (MVP):** 5 основных вкладок:
  1. `Fleet` — **Fleet & Device Hub** (управление донглами, HMAC-пейринг, OTA)
  2. `Diagnose` — **15-Second Auto-Diagnose Wizard** (главный экран быстрого теста двери)
  3. `Bus` — **Wiegand & OSDP v2.2** (верхний сегментный переключатель `[WIEGAND | OSDP v2.2]`)
  4. `Power` — **Lock, Power & Cable Health** (вольтметр, PSU-Sag, реле/REX/DPS, `120Ω`/КЗ)
  5. `Black-Box` — **7-Day `.ebbx` & Reports** (таймлайн логов, PDF-отчёт, JSONL)
- **В Phase 2 (OTA v2 Pro):** Переключатель режима/раздела `Pro Tools (OTA v2)` открывает 6 инструментов расширения на той же PCB (`Scope-View`, `WG Builder`, `SCBK`, `Collision`, `TDR`, `Clamp`).

---

## ЧАСТЬ 1: МВП (Phase 1 — BLE Launch)

### Экран 1.1. Fleet & Device Hub (`Fleet`)
**Покрытие BRD:** `FR-19`, `FR-20`, `FR-24`, `FR-25`, `FR-26`, `NFR-07`, `NFR-11`, `NFR-12`

#### Назначение
Центральный узел управления парком приборов `ACS FT-1.0` одного техника или сервисной бригады (поддержка `≥ 5` сопряжённых донглов без облачного бэкенда).

#### Точные компоненты и поля телеметрии
1. **Карточка режима автономности (Zero-Cloud Banner):**
   - Статус: `OFFLINE-FIRST · ZERO-CLOUD MODE` (`Airplane Mode: Verified`).
   - Счётчик локально сохранённых отчётов и `.ebbx` архивов.
2. **Список сопряжённых приборов (Paired Fleet List, ≥ 5 устройств):**
   - Для каждого прибора:
     - Имя / серийный номер: `ACS-FT10-0482` (пользовательский алиас, например, `Van #3 — Main Kit`).
     - Статус подключения: `CONNECTED` (зелёный) / `IN RANGE` / `OFFLINE`.
     - BLE RSSI: `-54 dBm` + индикатор заряда/питания шины (`Bus PWR: 12.2V` или `USB-C 5.0V`).
     - Безопасность: Бейдж `Keychain + HMAC-SHA256 Verified`.
     - Прошивка: `FW v1.4.2-MVP` + статус `Up to date` или `OTA v2.0 Available` (`FR-26`).
     - Кнопка `Switch` (переключение активного донгла за `< 1.5 сек`) и `Locate (Beep)` (запуск 3× сигнала зуммера и мигания LED на физическом приборе для поиска в щитке, `FR-24`).
3. **Кнопка добавления устройства (`+ Pair New ACS FT-1.0`):**
   - Пошаговый мастер: удержание кнопки `PAIR / DIAGNOSE` на корпусе → BLE scan → обмен HMAC-SHA256 challenge-response → сохранение ключа в системный iOS Keychain / Android Keystore (`FR-20`, `NFR-07`).

#### Пользовательские сценарии и граничные состояния (Edge Cases)
- **`Empty`:** Нет сопряжённых приборов — пустой экран с инструкцией «Подайте 5–48V DC или USB-C на прибор и нажмите `PAIR / DIAGNOSE`» + кнопка `Scan BLE`.
- **`Scanning`:** Анимированный радар BLE-поиска с фильтрацией по префиксу производителя (`NFR-12`).
- **`Auth Error (HMAC Fail)`:** Ошибка верификации ключа Keychain — предложение `Re-Pair with Physical Button` (защита от подключения к чужому донглу).
- **`Connection Lost`:** Автоматический реконнект в фоне (`FR-19`), отображение последнего известного снимка телеметрии с плашкой `RECONNECTING...`.

---

### Экран 1.2. 15-Second Auto-Diagnose Wizard (`Diagnose`)
**Покрытие BRD:** `FR-14`, `FR-24` (агрегирует проверки `FR-04`, `FR-05`, `FR-07`, `FR-08`, `FR-12`, `FR-15`, `FR-18`)

#### Назначение
Главный рабочий экран монтажника у двери: за `≤ 15 секунд` в одно касание проверяет физический уровень, протокол, безопасность и питание, выдавая единый вердикт `PASS / WARN / FAIL` и конкретное действие по устранению.

#### Точные компоненты и поля телеметрии
1. **Контекст точки прохода (Door Header):**
   - Поле ввода / выбора: `Door ID` (например, `DOOR-104B-WEST`), тип подключения (`Auto-Detect: Wiegand / OSDP v2.2`).
2. **Единый блок вердикта (Verdict Banner):**
   - Состояния: `READY`, `DIAGNOSING (00:08 / 15s)`, `PASS` (зелёный), `WARN` (янтарный), `FAIL` (красный).
   - Крупная кнопка запуска: `RUN 15s AUTO-DIAGNOSE` (синхронизирована с физической кнопкой `PAIR / DIAGNOSE`).
3. **5-ступенчатый чек-лист диагностики (Live Pipeline):**
   - **Шаг 1. Wiring Polarity (`FR-05` / `FR-07`):** Проверка `D0/D1` или `RS-485 A/B` на инверсию и обрыв.
   - **Шаг 2. 120Ω Termination (`FR-18`):** Классификация терминации шины (`120Ω OK` / `Missing >1kΩ` / `Double 60Ω`).
   - **Шаг 3. Baud & Address (`FR-08`):** Автопоиск скорости `9600–230400 bps` и адреса PD `0–126`.
   - **Шаг 4. SC State (`FR-12`):** Проверка Secure Channel (`Plaintext` / `Default SCBK-D` / `Custom SCBK`).
   - **Шаг 5. Rail Voltage & Sag (`FR-15`):** Измерение `V_reader` / `V_lock` и тест просадки при срабатывании замка.
4. **Блок корректирующего действия (Corrective Action Card):**
   - Появляется при `WARN` или `FAIL`. Пример: `FAIL: D0/D1 Polarity Swapped on WG → Поменяйте местами зелёный (D0) и белый (D1) провода считывателя (или проверьте контроллер кнопкой TX Swap D0↔D1).`
5. **Нижняя панель быстрых действий:** `Save to .ebbx`, `1-Tap PDF Report`, `Inspect Details` (переход на профильную вкладку).

#### Граничные состояния (Edge Cases)
- **`PASS`:** 1× короткий сигнал зуммера на приборе, все 5 шагов зелёные.
- **`Warn/Sag`:** Например, `120Ω Missing` или `PSU-Sag 9.4V (210ms)` — янтарный вердикт `WARN`, 2× длинных сигнала зуммера, рекомендация по сечению кабеля / БП.
- **`Fault/Swap`:** Перепутаны `D0/D1` или `A/B`, либо КЗ — красный вердикт `FAIL`, 3× быстрых сигнала зуммера.
- **`Unknown SCBK`:** Считыватель заблокирован неизвестным пользовательским ключом `SCBK` — вердикт `WARN (Limited Visibility)`, переход в пассивный режим `Sniff (Hi-Z)`.

---

### Экран 1.3. Wiegand Monitor & Emulator (`Bus` → `Wiegand`)
**Покрытие BRD:** `FR-01`, `FR-02`, `FR-03`, `FR-04`, `FR-05`, `FR-06`

#### Назначение
Высокоимпедансный (`≥ 100 kΩ`) параллельный сниффер порта `WG` (6-pin) без разрыва шлейфа двери, анализатор таймингов/глитчей, Open-Drain эмулятор считывателя (TX) и контроллер линий `LED`/`BUZZ` + вольтметр `VDC`.

#### Точные компоненты и поля телеметрии
1. **Панель состояния линии (Line Health Strip):**
   - `Pull-Up Voltage`: `5.0V` / `12.0V` / `24.0V` (`FR-04`, с опцией включения внутренней `5V` подтяжки при автономном тесте считывателя).
   - `Idle State`: `D0: HIGH (4.92V) · D1: HIGH (4.91V)` или `FLOATING` / `LOW`.
   - `D0/D1 Polarity`: `OK` / `SWAPPED FAULT` (`FR-05`).
   - `Panel Feedback & Control`: статус `LED: GRN` / `RED` / `OFF`, `BUZZ: Active / Idle` (чтение с параллельной клеммы `WG`) + кнопки ручного теста `Test LED` / `Test BUZZ` (Open-Drain к `GND`).
2. **Карточка декодера карт (Multi-Format Card Decode, `FR-02`):**
   - Крупный моноширинный HEX: `0x1A3F204` (`26-bit`) + бейдж `PARITY: PASS (Even/Odd OK)` или `PARITY: FAIL`.
   - Бинарное и десятичное представление: `Bin: 0001101000111111001000000100` | `Dec: 27521540`.
   - Таблица мульти-форматного разбора:
     - `H10301 (26-bit): FC 104 · CN 48291`
     - `34-bit Generic: FC 415 · CN 16900`
     - `37-bit (H10302/04): N/A (Bit len mismatch)`
   - Кнопка `1-Tap Replay / Emulate` (`FR-06`) + тумблер `TX Swap D0↔D1`: отправляет декодированную или заданную вручную карту (`FC` + `CN` + `26/34/37-bit`) в контроллер параллельно через Open-Drain порт `WG` (в т.ч. с программной инверсией `D0↔D1` для проверки входа панели ещё до перекрутки проводов).
3. **Карточка таймингов и осциллограммы импульсов (Signal Timings & Glitches, `FR-03`):**
   - Мини-диаграмма прямоугольных импульсов `D0` (cyan) и `D1` (green).
   - Сетка метрик:
     - `D0 Pulse Width`: `50 µs` (норма `20–100 µs`)
     - `D1 Pulse Width`: `52 µs`
     - `Inter-Pulse Gap`: `1.98 ms`
     - `Glitches (<20 µs)`: `0` (или счётчик помех, выделенный янтарным/красным при `> 0`)
4. **История последних посылок (Live Swipe Feed):** прокручиваемый лог последних 20 считываний с миллисекундными метками.

#### Граничные состояния (Edge Cases)
- **`Empty / Idle`:** Ожидание поднесения карты («Поднесите карту к считывателю или нажмите `Emulate Test Card`»).
- **`Fault/Swap`:** При обнаружении инверсии `D0/D1` появляется красный баннер `D0/D1 SWAP DETECTED`, автоматически расшифровывается «перевёрнутая» карта (`Auto-Invert Decode`) и предлагается `Send Inverted (TX Swap D0↔D1)` для мгновенной проверки контроллера без откручивания проводов.
- **`Floating Line`:** При обрыве земли или линии — статус `FLOATING (Check GND / Pull-Up)`.

---

### Экран 1.4. OSDP v2.2 Bus & Security (`Bus` → `OSDP v2.2`)
**Покрытие BRD:** `FR-07`, `FR-08`, `FR-09`, `FR-10`, `FR-11`, `FR-12`, `FR-13`

#### Назначение
Полноценный однопортовый анализатор `OSDP` (`3P: A, B, GND`) с автопоиском скорости/адресов, проверкой Secure Channel, эмуляцией `ACU / CP` и `PD`, декодером `osdp_RAW` и человекочитаемым расшифровщиком ошибок `NAK`.

#### Точные компоненты и поля телеметрии
1. **Панель Secure Channel & Key Status (`FR-12`):**
   - Статус шифрования: `SC MODE: ON (AES-128)` (зелёный) / `SC MODE: OFF (Plaintext)` (янтарный) / `SC MISMATCH` (красный).
   - Статус ключа: `Default SCBK-D` / `Custom SCBK (•••• 7F3A)` / `Unknown SCBK (Fallback)`.
   - Кнопка `Probe SCBK-D` (проверка заводского ключа).
2. **Сканер шины и обнаруженные устройства (`FR-08`, `FR-09`):**
   - Кнопка `Auto-Scan Bus (9600–230400 · Addr 0–126)` (без ручного ввода DIP-переключателей).
   - Список найденных устройств (`2 PD Found`):
     - `PD 0x00 · HID Signo 40 · 115200 bps · RTT 2.1 ms [ONLINE]`
     - `PD 0x01 · Mullion Reader · 115200 bps · RTT 2.4 ms [ONLINE]`
   - При нажатии на устройство раскрывается **ID/CAP Metadata Card**: `Vendor OUI`, `Model`, `FW Version`, `Capabilities (LED/Buzzer/OSDP_RAW/SC)`.
3. **Метрики здоровья шины (`FR-07`, `FR-10`):**
   - `A/B Polarity`: `OK` / `SWAPPED FAULT`.
   - `Poll → ACK RTT`: `2.1 ms` (min/max).
   - `CRC Error Rate`: `0.00%` (подсветка при превышении порога).
   - `120Ω Termination`: `OK` / `Missing` / `Double 60Ω`.
4. **Декодер карт и NAK-сообщений (`FR-11`):**
   - Карточка `osdp_RAW`: `26-bit → HEX: 0x1A3F204 | FC: 104 · CN: 48291 | 14:22:08.19`.
   - **Plain-Text NAK Decoder:** Вместо сырого байта отображает понятное описание: например, `NAK 0x05 — Device Reset / Unexpected Sequence Number` или `NAK 0x06 — Secure Channel Required`.
5. **Переключатель режима работы (OSDP Mode, `FR-13`):**
   - Сегмент: `[Sniff (Hi-Z)]` | `[ACU / CP]` | `[PD]`.

#### Граничные состояния (Edge Cases)
- **`Unknown SCBK`:** Явный баннер `Unknown Custom SCBK Detected`: прибор не может расшифровать `osdp_RAW`, но в режиме `Sniff (Hi-Z)` продолжает измерять `A/B Polarity`, `Baud`, `Poll→ACK RTT`, `CRC Err %`.
- **`Fault/Swap`:** Инверсия `RS-485 A/B` — красный алерт `A/B POLARITY SWAPPED` с подсказкой перекинуть провода на клемме `A/B`.
- **`Scanning`:** Прогресс-бар сканирования адресов `0..126` и скоростей `9600, 19200, 38400, 57600, 115200, 230400`.

---

### Экран 1.5. Lock, Power & Cable Health (`Power`)
**Покрытие BRD:** `FR-15`, `FR-16`, `FR-17`, `FR-18`

#### Назначение
Контроль раздельного питания считывателя (`V_reader` на клемме `WG`) и электрозамка (`V_lock` через дифференциальный вход `LOCK+`/`LOCK-` `0–30V AC/DC`), отлов кратковременных пусковых просадок (`PSU-Sag`), диагностика сработки `PTC / FACP` и проверка целостности кабеля.

#### Точные компоненты и поля телеметрии
1. **Двойной вольтметр и детектор просадок (Dual Voltmeter & PSU-Sag Alert, `FR-15`):**
   - Крупные цифровые шкалы:
     - `V_reader`: `12.18 VDC` (Min: `11.85V` / Max: `12.24V`, с клеммы `WG`).
     - `V_lock` (`LOCK+ / LOCK-`): `24.10 VDC` или `24.2 VAC RMS` (автодетект `DC` / `AC 60Hz`; Min Sag: `18.4V @ 180 ms` или `9.40V @ 210 ms` — выделяется янтарным при падении ниже порога).
   - График напряжения в реальном времени (sparkline/oscillogram) с красной пороговой линией `10.5V` (для 12V) / `20.5V` (для 24V).
   - Баннер тревоги `PSU-SAG DETECTED: Dropped to 9.40V for 210 ms during Lock Strike` или `LOCK RAIL 0V ON GRANT (Check ACM8 PTC / FACP Fire Relay)` при исправном `V_reader`.
2. **Таймлайн цикла доступа (Lock Relay & Access Cycle, `FR-16`):**
   - Статус реле: `Dry / 0–30V AC/DC` (`LOCKED` / `UNLOCKED`), `Hold Duration: 5.0 s`, `Read→Unlock Latency: 42 ms`.
   - Входы `REX` (Request to Exit) и `DPS` (Door Position Switch) с отображением переходов.
   - Упорядоченный таймлайн события:
     1. `14:22:08.190` — `Card Read (FC 104 / CN 48291)`
     2. `14:22:08.232` — `Access Granted · Relay Closed (+42 ms)`
     3. `14:22:08.245` — `Lock Strike Inrush (V_lock 9.40V Sag)`
     4. `14:22:09.110` — `DPS: Door Opened`
3. **Тест кабеля и терминации (Continuity, Short & 120Ω Classifier, `FR-17`, `FR-18`):**
   - Кнопка `Run Cable Test (De-energized)` (с предупреждением отключить питание перед прозвонкой).
   - Результаты:
     - `Continuity`: `PASS` / `OPEN (Pin D1)`
     - `Any-to-Any Short`: `PASS (None)` / `SHORT (D0 ↔ GND)`
     - `Loop Resistance`: `4.2 Ω`
     - `RS-485 Termination`: `120Ω OK (119.4 Ω)` / `MISSING (>1 kΩ)` / `DOUBLE TERM (60.2 Ω)`

#### Граничные состояния (Edge Cases)
- **`Warn/Sag`:** Зафиксирована просадка при срабатывании соленоида/магнита — карточка фиксирует пик падения и длительность в мс, предлагает проверить калибр кабеля (AWG) или мощность БП.
- **`Live Voltage Warning on Continuity`:** Если техник нажал `Run Cable Test` на линии под напряжением (`> 2V`), тест блокируется с предупреждением `De-energize line before Ω/Continuity test`.

---

### Экран 1.6. 7-Day `.ebbx` Black-Box & Reports (`Black-Box`)
**Покрытие BRD:** `FR-21`, `FR-22`, `FR-23`, `FR-25`, `NFR-07`

#### Назначение
Управление автономным 7-дневным шифрованным регистратором `.ebbx` (AES-256-GCM) для отлова плавающих неисправностей и генерация доказательных отчётов приёмки без интернета.

#### Точные компоненты и поля телеметрии
1. **Статус бортового регистратора (`.ebbx` Logger Control, `FR-21`):**
   - Тумблер `Autonomous 7-Day Recording` (`ON / OFF`).
   - Использовано памяти: `14h 22m / 168h (8.5%)`, `AES-256-GCM Encrypted`.
   - Кнопка `Download & Decrypt .ebbx` (передача по BLE с автоматической расшифровкой ключом из Keychain).
2. **Таймлайн событий и маркеров (Event Timeline):**
   - Визуальная шкала с фильтрами `[All]` `[Sag/Power]` `[CRC/NAK]` `[Card Reads]`.
   - Строки лога с точными временными метками, типом события и значениями (например, `02:14:09 · PSU-SAG 9.1V (340ms) · V_lock`).
3. **Генератор PDF-отчёта в 1 касание (`1-Tap PDF Install Report`, `FR-23`):**
   - Поля: `Door ID`, `Site / Building`, `Photo Attachment` (камера/галерея — фото клеммника или считывателя), `Tech Sign-Off` (подпись пальцем на экране или имя техника).
   - Кнопка `Generate & Share PDF (Offline)` — рендерит брендированный PDF локально на телефоне (`FR-25`) и открывает системный Share Sheet.
4. **Экспорт AI-Ready JSONL (`FR-22`):**
   - Кнопка `Export .jsonl` — выгружает валидный UTF-8 line-delimited JSON с полями `timestamp`, `mode`, `readings`, `naks`, `verdict` для последующего анализа или тикетов RMA.

---

### Сводная матрица трассируемости BRD (`FR-01`–`FR-26`)

| Требование BRD | Экран приложения | Ключевой UI-элемент / Механизм |
| :--- | :--- | :--- |
| `FR-01` Hi-Z Passive Monitor | `1.3 Wiegand` | Индикатор режима `Hi-Z ≥100kΩ`, живой поток без потерь |
| `FR-02` Auto-Decode & Parity | `1.3 Wiegand` | Карточка `26/34/37-bit`, HEX/Bin/Dec, `FC/CN`, `PARITY: PASS/FAIL` |
| `FR-03` Signal Timing & Glitches | `1.3 Wiegand` | Осциллограмма `D0/D1`, `Pulse µs`, `Gap ms`, `Glitches <20µs` |
| `FR-04` Line Voltage & Idle State | `1.3 Wiegand`, `1.2 Diagnose` | Индикатор `5V/12V/24V` и `HIGH/LOW/FLOATING` |
| `FR-05` D0/D1 Swap Detection | `1.3 Wiegand`, `1.2 Diagnose` | Алерт `D0/D1 SWAP DETECTED` + `Auto-Invert Decode` + `TX Swap D0↔D1` |
| `FR-06` Reader Emulation (TX) | `1.3 Wiegand` | Кнопка `1-Tap Replay / Emulate` + ручной ввод `FC/CN` |
| `FR-07` RS-485 Polarity & Sniffer | `1.4 OSDP v2.2`, `1.2 Diagnose` | Статус `A/B Polarity: OK/SWAPPED` + сниффер фреймов |
| `FR-08` Auto-Baud & Address Scan | `1.4 OSDP v2.2`, `1.2 Diagnose` | Кнопка `Auto-Scan Bus (9600–230400 · 0–126)` |
| `FR-09` Device Identity & Capabilities | `1.4 OSDP v2.2` | Раскрывающаяся карточка `ID/CAP Metadata` для каждого PD |
| `FR-10` Bus Health & Latency | `1.4 OSDP v2.2` | Счётчики `Poll→ACK RTT ms` и `CRC Error %` |
| `FR-11` Plain-Text NAK Decoder | `1.4 OSDP v2.2` | Расшифровка кодов `NAK 0x05` и др. на понятном английском |
| `FR-12` Default SC Probe | `1.4 OSDP v2.2`, `1.2 Diagnose` | Статус `SC ON / OFF / Unknown SCBK` + `Probe SCBK-D` |
| `FR-13` ACU & PD Emulation | `1.4 OSDP v2.2` | Переключатель `[Sniff (Hi-Z) | ACU / CP | PD]` |
| `FR-14` 15s Auto-Diagnose Wizard | `1.2 Diagnose` | Пошаговый мастер ≤15с + единый вердикт `PASS/WARN/FAIL` |
| `FR-15` Dual Voltage & PSU-Sag | `1.5 Power`, `1.2 Diagnose` | Вольтметр `V_reader`/`V_lock` + алерт `min V / ms` + график |
| `FR-16` Lock Relay & Access Cycle | `1.5 Power` | Статус реле/REX/DPS + таймлайн `Read → Grant → Lock → DPS` |
| `FR-17` Continuity & Short Check | `1.5 Power` | Чек прозвонки и КЗ `Any-to-Any` с защитой от напряжения |
| `FR-18` Loop Ω & 120Ω Term | `1.5 Power`, `1.2 Diagnose` | Измерение `Ω` + классификатор `120Ω OK / Missing / Double 60Ω` |
| `FR-19` Cross-Platform BLE App | `1.1 Fleet`, Top Bar | BLE-подключение, RSSI, автореконнект без Wi-Fi/сотовой сети |
| `FR-20` Multi-Device Fleet Keychain | `1.1 Fleet` | Список `≥5` донглов, `Keychain + HMAC-SHA256`, быстрый свитч |
| `FR-21` 7-Day `.ebbx` Black Box | `1.6 Black-Box`, Top Bar | Тумблер записи, прогресс `168h`, скачивание и AES-256-GCM расшифровка |
| `FR-22` AI-Ready JSONL Export | `1.6 Black-Box` | Кнопка `Export .jsonl` со структурированной телеметрией |
| `FR-23` 1-Tap PDF Install Report | `1.6 Black-Box`, `1.2 Diagnose` | Оффлайн-рендер PDF с фото объекта, `Door ID` и подписью |
| `FR-24` Hands-Free Dongle Indicators | Top Bar, `1.1 Fleet`, `1.2 Diagnose` | Зеркало 3 RGB LED + кнопка `Locate (Beep)` + паттерны зуммера |
| `FR-25` Zero-Cloud Operation | `1.1 Fleet`, Top Bar | Бейдж `ZERO-CLOUD / AIRPLANE OK`, 100% локальное хранение |
| `FR-26` OTA Update Readiness | `1.1 Fleet` | Индикатор версии FW и подписанное OTA-обновление на Phase 2 |

---

## ЧАСТЬ 2: ЭТАП 2 (Phase 2 — OTA v2 Pro Expansion на той же PCB)

> **Архитектурное условие (`NFR-08`):** Все функции Этапа 2 разворачиваются через подписанное OTA-обновление прошивки (`FR-26`) и разблокировку раздела `Pro Tools` в приложении без изменения аппаратной ревизии PCB и корпуса `ACS FT-1.0`.

### Экран 2.1. 100 kS/s Wi-Fi Live Oscilloscope (`Scope-View`)
- **Механизм подключения (BLE → Wi-Fi Direct Handoff):** Кнопка `Launch Wi-Fi Scope (100 kS/s)` инициирует автоматическое поднятие точки доступа Wi-Fi Direct на SoC прибора (передача SSID/PSK по защищённому BLE-каналу).
- **Двухканальный экран осциллографа:**
  - `CH1 (Cyan)`: `D0 / D1` или `RS-485 A/B` (логика и фронты).
  - `CH2 (Amber)`: `V_rail` (`0–30V DC`, отслеживание просадок синхронно с данными).
- **Органы управления:**
  - `Timebase`: `50 µs/div` — `2 ms/div`.
  - `Trigger`: `Rising / Falling / Glitch (<20 µs) / Voltage Sag (<10.5V)` + ползунок порога триггера.
  - `Cursors (ΔT / ΔV)`: Два перетаскиваемых курсора для точного замера длительности импульса или просадки.
  - `Single-Shot Capture`: Заморозка кадра аномалии с сохранением PNG/JSON в отчёт.

### Экран 2.2. Custom Wiegand Bit-Format Builder (`WG Builder`)
- **Назначение:** Создание, тестирование и обмен нестандартными форматами Wiegand (от 24 до 64+ бит, проприетарные корпоративные форматы).
- **Компоненты:**
  - Выбор длины кадра (`Bit Length`: `24..64`).
  - Интерактивная битовая маска (визуальная линейка битов) для разметки полей: `Even Parity Mask`, `Facility Code (Start–End bit)`, `Card Number (Start–End bit)`, `Odd Parity Mask`.
  - Панель `Live Test Decode`: мгновенно применяет шаблон к последнему перехваченному HEX-фрейму.
  - Библиотека шаблонов: `Save Template` (локально) и `Share .wgfmt` (экспорт JSON-шаблона коллегам).

### Экран 2.3. Custom SCBK Key Provisioning (`SCBK`)
- **Назначение:** Безопасная генерация, ввод и ротация пользовательских 128-битных ключей OSDP Secure Channel (`SCBK`) для считывателей на объекте.
- **Компоненты:**
  - Управление слотами ключей (`Slot 0..3`: имя объекта, замаскированный ключ `•••• 7F3A`, дата создания).
  - Генератор криптостойкого `AES-128` ключа (32 hex-символа) или ручной ввод с валидацией.
  - **Пошаговый мастер ротации (Key Rotation Workflow):**
    1. `Verify Current Key` (проверка `SCBK-D` или текущего `SCBK`).
    2. `Send osdp_KEYSET` (запись нового ключа в PD).
    3. `Verify Encrypted Session` (подтверждение `SC: ON` с новым ключом).
  - Защита от случайной потери доступа: обязательное сохранение ключа в Keychain до отправки команды `osdp_KEYSET`.

### Экран 2.4. Multi-Drop RS-485 Collision Detector (`Collision`)
- **Назначение:** Поиск конфликтов адресов (два считывателя с одинаковым `PD Addr`) и наложений передачи на многоточечных шинах OSDP.
- **Компоненты:**
  - Индикатор конфликта адресов: `CONFLICT DETECTED: 2 devices responding on Addr 0x02` (красный алерт).
  - Таймлайн коллизий (`Bus Contention Timeline`): графическое отображение наложения TX-пакетов от разных PD во времени и деградации фронтов `A/B`.
  - Диагностика смещения шины (Fail-Safe Biasing) и рекомендации по переадресации PD.

### Экран 2.5. TDR Cable Length & Fault-Distance Estimator (`TDR`)
- **Назначение:** Оценка длины кабеля и расстояния до обрыва или короткого замыкания методом импульсной рефлектометрии (Time-Domain Reflectometry).
- **Компоненты:**
  - Выбор типа кабеля / `VoP` (Velocity of Propagation, например `0.66` для витой пары 22 AWG).
  - График отражённого импульса (`Pulse-Echo Trace`) с маркером пика отражения.
  - Крупный вывод дистанции: `142 ft (43.3 m)` + классификация события (`OPEN CIRCUIT` / `SHORT CIRCUIT` / `IMPEDANCE MISMATCH`).

### Экран 2.6. Current Clamp Accessory View (`Clamp`)
- **Назначение:** Подключение опциональных беспроводных токовых клещей (`BLE Current Clamp`) для наложения графика пускового тока замка (`mA / A`) на кривую просадки напряжения `V_lock`.
- **Компоненты:**
  - Статус аксессуара: `CLAMP-BT-09 · CONNECTED` (или `Not Paired — Connect BLE Clamp`).
  - Совмещённый двухкоординатный график: `Current (A)` (cyan) + `V_lock (V)` (amber).
  - Ключевые метрики: `Idle Draw: 120 mA`, `Peak Inrush: 1.85 A @ 45 ms`, `Steady Hold: 480 mA`, `Correlated Sag: 9.40V`.
