# ACS Field Tester (`ACS FT-1.0`) — Спецификация Flutter-приложения и полной карты настроек устройства

**Версия документа:** 1.0  
**Дата:** Декабрь 2026  
**Целевая платформа:** Flutter (iOS / Android) + аппаратный анализатор `ACS FT-1.0` (13-пиновая / 4-блочная ревизия: `WG` 6P + `PWR` 2P + `LOCK` 2P + `OSDP` 3P + нижний `USB-C`)  
**Основание:** `ACS_Field_Tester_Port_Spec_v1.md` (v1.2), `ACS_Field_Tester_App_UI_Spec_MVP_and_Phase2.md`, `ACS_Field_Tester_BRD_Faseen.pdf` (`FR-01`–`FR-26`, `NFR-01`–`NFR-12`)

---

## 0. Архитектура Flutter-приложения и дизайн-токены (`Flutter Architecture & BLE State Note`)

### 0.1. Рекомендуемый стек и управление состоянием
- **BLE-стек:** `flutter_blue_plus` — управление сканированием (фильтр по `manufacturerData` / префиксу OEM `NFR-12`), подключением, MTU-согласованием (`≥ 247 bytes` для быстрой выгрузки `.ebbx` и потоковой телеметрии), автореконнектом (`FR-19`) и подпиской на GATT Notify/Indicate характеристики.
- **State Management:** `flutter_riverpod` (`Riverpod 2.x` с `Notifier` / `AsyncNotifier` / `StreamProvider`) — строгий однонаправленный поток данных и разделение *Container* (BLE-репозитории, парсеры фреймов) и *Presentation* (stateless/consumer-виджеты без бизнес-логики).
  - `activeDongleProvider`: текущий выбранный донгл (`ACS-FT10-XXXX`), состояние `BluetoothConnectionState` и результат `HMAC-SHA256` верификации.
  - `telemetryStreamProvider`: высокочастотный поток телеметрии (`V_reader`, `V_lock`, LED-зеркало, RSSI, статус `.ebbx`), обновляемый через throttled UI-буфер (`10–20 Hz`), чтобы не перегружать main isolate.
  - `deviceSettingsProvider`: кэшированная и синхронизируемая по BLE модель конфигурации (`DeviceSettingsState`) с оптимистичным UI и подтверждением записи (ACK от MCU).
- **Навигация:** `go_router` (`StatefulShellRoute.indexedStack`) для сохранения состояния 5 основных вкладок Phase 1 (`Fleet`, `Diagnose`, `Bus`, `Power`, `Black-Box`) + вложенных push-маршрутов (`Device Settings`, `OTA Update`, `PDF Commissioning Builder`, экраны `Phase 2 Pro Tools`).
- **Безопасность и локальное хранилище (`NFR-07`, `NFR-11`):**
  - `flutter_secure_storage` (iOS Keychain / Android Keystore) — хранение ключей `HMAC-SHA256` (для пары с донглом) и ключей расшифровки `AES-256-GCM` (для `.ebbx` архивов и Phase 2 `SCBK`).
  - `drift` (SQLite) или локальные файлы в `ApplicationDocumentsDirectory` — кэш метаданных парка (`≥ 5` донглов), истории сессий, шаблонов `.wgfmt` и JSONL/PDF-отчётов в 100% оффлайн-режиме (`FR-25`).
- **Графики и PDF:** `fl_chart` или `CustomPainter` (для осциллограмм `D0/D1`, `V_lock` sag sparkline и `100 kS/s Scope-View`), `pdf` + `printing` / `share_plus` для оффлайн-генерации и отправки PDF-отчётов (`FR-23`).

### 0.2. Дизайн-токены (`ThemeData` Dark-Mode Industrial) и доступность (WCAG 2.1 AA)
Интерфейс проектируется как высококонтрастный полевой прибор (`≥ 7:1` для ключевых цифр), без декоративных градиентов и размытых теней:

- **Цветовые токены (`AppColors` `ThemeExtension`):**
  - `bgObsidian`: `#0B0F14` (`scaffoldBackgroundColor`)
  - `bgSurface`: `#121821` (`CardTheme.color`)
  - `bgElevated`: `#18202B` (модальные листы, активные сегменты)
  - `borderSubtle`: `#263244` (`1.0 px` чёткие границы карточек и таблиц)
  - `textPrimary`: `#F1F5F9`
  - `textSecondary`: `#94A3B8`
  - `ledGreen` (`PWR/BLE`, `PASS`, `SC ON`): `#10B981`
  - `ledCyan` (`WG/OSDP`, активный обмен, Wi-Fi Scope): `#06B6D4`
  - `ledAmber` (`LOG/ERR`, `WARN`, `PSU-Sag`, `.ebbx REC`): `#F59E0B`
  - `statusFault` (`FAIL`, `SWAP`, КЗ, `Unknown SCBK`, высокий `CRC Err`): `#EF4444`
- **Типографика:**
  - UI-текст: `Inter` / `Roboto` / `SF Pro` (`12sp` uppercase micro-label, `14sp` body, `16sp` section title).
  - Телеметрия (вольтаж, HEX, тайминги, счетчики): `JetBrains Mono` с обязательным `fontFeatures: [FontFeature.tabularFigures()]`, исключающим «дрожание» колонок при обновлении.
- **Сетка и эргономика:** шаг `4.0 dp` (`8 / 12 / 16 dp`), строгие радиусы (`4 dp` для бейджей/кнопок, `6 dp` для `SegmentedButton`, `8 dp` для `Card`), минимальный размер интерактивных зон `48×48 dp` (для работы в перчатках).
- **Правило доступности (WCAG 2.1 AA):** Цвет никогда не используется как единственный индикатор состояния. Каждый статус дублируется текстовым бейджем (`PASS`, `WARN`, `FAIL`, `SWAP`, `SC ON`) и иконкой (`Icons.check_circle`, `Icons.warning_amber`, `Icons.error`, `Icons.swap_horiz`), а все иконочные кнопки снабжаются `Semantics(label: ...)`.

---

## Часть 1: Полная карта настроек устройства `ACS FT-1.0` (Device Settings)

Все параметры хранятся в энергонезависимой памяти (NVS) донгла `ACS FT-1.0` и синхронизируются с Flutter-приложением через BLE GATT Settings Service (чтение при подключении, запись по изменению с валидацией диапазона на стороне MCU).

### 1.1. Подсистема Wiegand (`WG` 6-pin: `D0`, `D1`, `LED`, `BUZZ`, `GND`, `VDC`)

| Параметр | Flutter UI Control | Диапазон / Опции | Значение по умолчанию | Аппаратное и полевое обоснование |
| :--- | :--- | :--- | :--- | :--- |
| **`Operating Mode`** | `SegmentedButton<WgMode>` | `Hi-Z Parallel Monitor` (`≥100 kΩ`) / `TX Emulate` (Open-Drain) | `Hi-Z Parallel Monitor` | В режиме `Hi-Z` донгл не нагружает линию и не рвёт шлейф двери (`FR-01`); `TX Emulate` включает Open-Drain драйверы для эмуляции карты в панель (`FR-06`). |
| **`Internal 5V Pull-Up`** | `SwitchListTile` | `OFF` / `ON` (внутренняя подтяжка `5V` на `D0`/`D1`) | `OFF` | При подключении к живой панели подтяжка обеспечивается контроллером (`5V/12V/24V`); включается **только** при автономном стендовом тесте считывателя без панели. |
| **`Auto-Invert D0/D1 Decode`** | `SwitchListTile` | `OFF` / `ON` | `ON` | При физической инверсии `D0/D1` донгл автоматически определяет ошибку чётности, инвертирует битовый поток, декодирует карту и выставляет флаг `D0/D1 Swapped` (`FR-05`). |
| **`TX Swap D0↔D1`** | `SwitchListTile` | `OFF` / `ON` | `OFF` | Программно меняет местами выходы `D0` и `D1` при эмуляции (`TX`), позволяя проверить вход контроллера ещё до физической перекрутки проводов на клеммнике. |
| **`Bit Formats`** | `DropdownMenu<WgFormat>` | `Auto` / `26-bit (H10301)` / `34-bit` / `37-bit (H10302/04)` (+ `Custom` в Phase 2) | `Auto` | `Auto` подбирает формат по длине кадра и паритету (`FR-02`); жёсткий выбор полезен на шумных линиях или при нестандартной длине пакета. |
| **`Glitch Filter (< 20 µs)`** | `SegmentedButton<GlitchPolicy>` | `Count & Flag` (фиксировать в телеметрии) / `Suppress (<20 µs)` (подавлять при декоде) | `Count & Flag` | Импульсы короче `20 µs` являются наводками (`FR-03`). Подсчёт и подсветка выявляют плохой экран кабеля; подавление позволяет всё же прочитать карту на зашумлённом объекте. |
| **`LED/BUZZ Open-Drain Pulse Duration`** | `Slider` + `NumericBadge` | `100 – 2000 ms` (шаг `50 ms`) | `300 ms` | Длительность активного низкого импульса при нажатии кнопок `Test LED` / `Test BUZZ` на клемме `WG` для визуальной/акустической проверки обратной связи считывателя. |

### 1.2. Подсистема OSDP v2.2 (`OSDP` 3P: `A`, `B`, `GND`)

| Параметр | Flutter UI Control | Диапазон / Опции | Значение по умолчанию | Аппаратное и полевое обоснование |
| :--- | :--- | :--- | :--- | :--- |
| **`OSDP Mode`** | `SegmentedButton<OsdpMode>` | `Sniff (Hi-Z)` / `ACU / CP` / `PD` | `Sniff (Hi-Z)` | `Sniff (Hi-Z)` пассивно слушает шину без разрыва шлейфа двери; `ACU / CP` эмулирует контроллер для опроса PD; `PD` эмулирует считыватель для панели (`FR-13`). |
| **`Baud Rate`** | `DropdownMenu<OsdpBaud>` | `Auto-Scan` / `9600` / `19200` / `38400` / `57600` / `115200` / `230400` bps | `Auto-Scan` | Исключает ручной подбор скорости и чтение DIP-переключателей (`FR-08`). Фиксированное значение ускоряет старт на известных объектах. |
| **`PD Address`** | `SegmentedButton` + `Slider/Numeric` | `Auto-Scan (0–126)` или ручной ввод `0 – 126` (`0x00–0x7E`) | `Auto-Scan (0–126)` | Автопоиск находит активные PD на шине (`FR-08`); ручной выбор нужен для адресного опроса конкретного считывателя на многоточечной линии. |
| **`120Ω RS-485 Termination`** | `SwitchListTile` | `OFF` / `ON` (на клемме `OSDP`: `A/B`) | `OFF` | Единый программно-управляемый терминатор `120 Ω` на порту `OSDP 3P`. Выключен в `Sniff (Hi-Z)`, включается при тестировании в режимах `ACU / CP` или `PD`. |
| **`Secure Channel: Probe SCBK-D`** | `SwitchListTile` | `OFF` / `ON` | `ON` | Автоматически проверяет, использует ли считыватель заводской ключ по умолчанию `SCBK-D` (`FR-12`). |
| **`Fallback Sniff on Unknown SCBK`** | `SwitchListTile` | `OFF` / `ON` | `ON` | Если сессия зашифрована неизвестным пользовательским `SCBK`, анализатор остаётся в пассивном `Sniff (Hi-Z)` и измеряет физический уровень (`A/B`, `RTT`, `CRC`), не роняя дверь. |
| **`CRC Alert Threshold (%)`** | `Slider` + `NumericBadge` | `0.1% – 10.0%` (шаг `0.1%`) | `1.0%` | Порог, при превышении которого статус шины переходит в `WARN` / `FAULT` и фиксируется событие в `.ebbx` (`FR-10`). |
| **`Poll Interval / Timeout`** | Два `Slider` + `Numeric` | `Poll Interval`: `20 – 500 ms` (шаг `10 ms`); `Response Timeout`: `50 – 500 ms` (шаг `10 ms`) | `Poll: 50 ms` / `Timeout: 200 ms` | Управляет частотой опроса в режиме `ACU Emulator` и жёсткостью фиксации таймаутов ответа PD (`FR-10`, `FR-13`). |

### 1.3. Подсистема питания и дифференциального канала замка (`PWR` 2P + `LOCK` 2P `0–30V AC/DC`)

| Параметр | Flutter UI Control | Диапазон / Опции | Значение по умолчанию | Аппаратное и полевое обоснование |
| :--- | :--- | :--- | :--- | :--- |
| **`V_reader Nominal`** | `SegmentedButton<RailNominal>` | `Auto` / `12V DC` / `24V DC` | `Auto` | Определяет базовый порог нормы для шины считывателя (`WG VDC`) (`FR-04`, `FR-15`). |
| **`V_lock Nominal`** | `SegmentedButton<LockNominal>` | `Auto` / `12V DC` / `24V DC` / `24V AC RMS` | `Auto` | Дифференциальный вход `LOCK+`/`LOCK-` (изолирован от `GND`) автоматически различает `DC` и `24VAC 60Hz RMS` для сплит-систем питания (`Altronix` / `LifeSafety Power`). |
| **`Sag Trigger Threshold`** | `Slider` (`V` / `ΔV`) + `Slider` (`min ms`) | `12V`: `< 10.5V` (`8.0–11.5V`); `24V`: `< 20.5V` (`16.0–22.5V`) или `ΔV > 15%`; `Duration`: `10 – 500 ms` | `< 10.5V` (12V) / `< 20.5V` (24V), `min 20 ms` | Отлавливает кратковременные пусковые просадки (`50–200 ms`) соленоидов/магнитов при открытии двери и зажигает `WARN` + писк зуммера (`FR-15`). |
| **`LOCK Rail Mode`** | `SegmentedButton<LockRailMode>` | `Always-On Bus` / `Fail-Safe Maglock` / `Fail-Secure Strike` | `Fail-Secure Strike` | Определяет ожидаемую полярность `LOCK+`/`LOCK-` при предоставлении доступа: для `Fail-Secure` появление напряжения = Grant, для `Fail-Safe` снятие напряжения = Grant (`FR-16`). |
| **`FACP / PTC Trip 0V Hold-Off`** | `Slider` + `NumericBadge` | `50 – 1000 ms` (шаг `25 ms`) | `150 ms` | Время выдержки перед генерацией тревоги `LOCK RAIL 0V ON GRANT (Check ACM8 PTC / FACP Fire Relay)` при исправном `V_reader`, исключающее ложные срабатывания при переключении реле. |

### 1.4. Подсистема 7-дневного чёрного ящика (`.ebbx` Black-Box Logger)

| Параметр | Flutter UI Control | Диапазон / Опции | Значение по умолчанию | Аппаратное и полевое обоснование |
| :--- | :--- | :--- | :--- | :--- |
| **`Logging Policy`** | `SegmentedButton<LogPolicy>` | `Continuous + Events` / `Faults & Sags Only` | `Continuous + Events` | `Continuous + Events` пишет полную телеметрию и события (до 7 дней / `168h`); `Faults & Sags Only` экономит флеш-память при длительном отлове редких плавающих сбоев (`FR-21`). |
| **`AES-256-GCM Keychain Sync`** | `SwitchListTile` + `StatusChip` | `ON` (принудительно для `.ebbx`) / статус синхронизации с Keychain/Keystore | `ON (Synced)` | Гарантирует, что `.ebbx` на бортовой флеш-памяти шифруется аппаратным ключом `AES-256-GCM` и расшифровывается только авторизованным приложением (`NFR-07`). |
| **`Buffer Overflow`** | `SegmentedButton<OverflowPolicy>` | `Circular Overwrite` (кольцевой буфер) / `Stop` (остановка при 100%) | `Circular Overwrite` | При 7-дневном мониторинге `Circular Overwrite` сохраняет самые свежие 168 часов; `Stop` полезен для фиксации старта инцидента без затирания. |
| **`Flash Usage & Export/Clear`** | `LinearProgressIndicator` + `ActionButtons` | Read-only (`0–168h` / `0–100%`) + кнопки `Export .ebbx` и `Clear Flash` (с подтверждением) | `0% (Empty)` | Быстрый контроль заполнения памяти и безопасная очистка после выгрузки архива в телефон. |

### 1.5. Аппаратный UX, BLE Fleet и система (`Hardware UX & System`)

| Параметр | Flutter UI Control | Диапазон / Опции | Значение по умолчанию | Аппаратное и полевое обоснование |
| :--- | :--- | :--- | :--- | :--- |
| **`Onboard Buzzer`** | `SegmentedButton<BuzzerMode>` | `All Cues` / `Faults Only` / `Silent` | `All Cues` | В шумных машинных помещениях `All Cues` даёт обратную связь без взгляда на экран (`FR-24`); в офисах/отелях `Silent` или `Faults Only` исключает лишний шум. |
| **`3× RGB LEDs Brightness`** | `SegmentedButton<LedBrightness>` | `Normal` (100%) / `Stealth` (20%) | `Normal` | Высокая яркость нужна на улице при солнце; `Stealth` снижает заметность при 7-дневном скрытом мониторинге в коридоре. |
| **`PAIR / DIAGNOSE Button Action`** | `SegmentedButton<ButtonAction>` | `15s Wizard` (короткое нажатие) / `Mark .ebbx Event` (закладка) | `15s Wizard` | Удержание (`3 сек`) всегда инициирует BLE-пейринг; короткое нажатие либо запускает 15-секундный мастер (`FR-14`), либо ставит временную метку в `.ebbx`. |
| **`BLE Fleet Keychain (HMAC-SHA256)` + `Dongle Alias`** | `TextFormField` + `ActionTile` | Алиас до `24` символов (напр. `Van #3 — Main Kit`) + `Re-Pair` / `Revoke Key` | `ACS-FT10-<MAC4>` | Позволяет бригаде различать `≥ 5` донглов и управлять привязкой `HMAC-SHA256` в системном хранилище (`FR-20`). |
| **`Zero-Cloud / Airplane Mode Lock`** | `SwitchListTile` | `ON` (Locked Local-Only) / `OFF` | `ON` | Программно блокирует любые исходящие сетевые запросы из приложения, гарантируя соответствие `FR-25` / `NFR-11` на закрытых объектах. |
| **`Signed OTA Firmware Update + Rollback`** | `ListTile` + `FilledButton` | Проверка подписи образа, прогресс прошивки (`BLE` / `USB-C`), кнопка `Rollback to Previous` | `Auto-Check Local Bundle` | Безопасное обновление на `Phase 2 OTA v2` с защитой от отката невалидных образов и возвратом при сбое (`FR-26`). |

---

## Часть 2: Содержание каждого экрана Flutter-приложения

### Общие сквозные элементы (Persistent Chrome)
- **Верхний статус-бар (`HardwareTelemetryHeader`, `PreferredSizeWidget` в `AppBar`):**
  - Левый блок: чип активного донгла (`ACS FT10-0482`) + `RSSI -54 dBm` (тап открывает `Fleet` или быстрый свитчер).
  - Центр: 3 виртуальных RGB-индикатора (`PWR/BLE`, `WG/OSDP`, `LOG/ERR`), синхронизированных с физическими LED прибора.
  - Правый блок: пилюля `ZERO-CLOUD` (или `AIRPLANE OK`) + индикатор `.ebbx REC ● 14h 22m`.
- **Нижняя навигация (`NavigationBar`, Material 3):**
  5 вкладок Phase 1: `Fleet`, `Diagnose`, `Bus`, `Power`, `Black-Box`. При активации `Phase 2 OTA v2` в `AppBar` или на вкладке `Fleet` появляется переключатель/точка входа `Pro Tools`.

---

### Экран 2.1. `Fleet & BLE Pairing Screen` (`Fleet`)
- **Route & Placement:** Вкладка №1 `NavigationBar` (`/fleet`), модальный мастер `+ Pair New ACS FT-1.0` (`showModalBottomSheet` или push `/fleet/pair`).
- **Layout & Exact Widget Breakdown:**
  - `CustomScrollView` с отступами `16 dp`:
    1. `ZeroCloudBannerCard`: иконка `Icons.airplanemode_active`, статус `OFFLINE-FIRST · ZERO-CLOUD MODE`, счётчик локальных `.ebbx` и `.pdf` файлов.
    2. `FleetListView`: список `Card` для каждого сопряжённого донгла (`≥ 5` устройств):
       - Заголовок: `Dongle Alias` + серийный номер `ACS-FT10-0482`.
       - Метаданные (`JetBrains Mono`): `RSSI -54 dBm`, `PWR: 12.2V` / `USB-C 5.0V`, `FW v1.4.2-MVP`.
       - Бейджи: `HMAC-SHA256 Verified` (`ledGreen`), статус `CONNECTED` / `IN RANGE` / `OFFLINE` (`Icons.bluetooth_connected` + текст).
       - Действия в строке: `OutlinedButton` `Locate (Beep)` (запускает 3× писк и мигание LED на корпусе, `FR-24`), `FilledButton.tonal` `Switch` (переключение `< 1.5 сек`), `IconButton(Icons.tune)` (переход в `Device Settings`).
    3. `FloatingActionButton.extended`: `+ Pair New ACS FT-1.0`.
  - **Модальный мастер пейринга (`PairingBottomSheet`):** 3 шага (`1. Подайте 5–48V или USB-C` → `2. Удерживайте PAIR / DIAGNOSE 3с` → `3. HMAC-SHA256 Keychain Exchange`).
- **Live BLE Telemetry Bindings & Interactions:** `flutter_blue_plus` scan stream с фильтром OEM-префикса (`NFR-12`), запись/чтение `flutter_secure_storage`, команда GATT `IDENTIFY_BEEP` по нажатию `Locate`.
- **States:**
  - `Loading / Scanning`: `LinearProgressIndicator` + анимированный список найденных устройств с `RSSI`.
  - `Empty / Idle`: `EmptyStateWidget` с иконкой прибора и пошаговой инструкцией подключения питания.
  - `Pass`: `CONNECTED` + `HMAC-SHA256 Verified`.
  - `Fault`: `HMAC Auth Failed` — предложение `Re-Pair with Physical Button`.
  - `Disconnected`: последний снимок телеметрии с плашкой `RECONNECTING...` и автореконнектом в фоне (`FR-19`).

---

### Экран 2.2. `15-Second Auto-Diagnose Wizard Screen` (`Diagnose`)
- **Route & Placement:** Вкладка №2 `NavigationBar` (`/diagnose`), главный экран у двери.
- **Layout & Exact Widget Breakdown:**
  - `SingleChildScrollView`:
    1. `DoorContextHeader`: поле `Door ID` (`TextFormField`, напр. `DOOR-104B-WEST`) + чип автоопределённого протокола (`Auto-Detect: Wiegand / OSDP v2.2`).
    2. `VerdictBannerCard`: крупный статусный блок (`READY` / `DIAGNOSING 00:08 / 15s` с `CircularProgressIndicator` / `PASS` / `WARN` / `FAIL`) + `FilledButton` `RUN 15s AUTO-DIAGNOSE` (высота `56 dp`, синхронизирована с физической кнопкой `PAIR / DIAGNOSE`).
    3. `DiagnosticPipelineCard` (5 шагов `ListTile` с иконкой статуса, названием и моноширинным результатом):
       - Шаг 1: `Wiring Polarity` (`D0/D1` или `RS-485 A/B`)
       - Шаг 2: `120Ω Termination` (`120Ω OK` / `Missing >1kΩ` / `Double 60Ω`)
       - Шаг 3: `Baud & Address` (`9600–230400 bps`, `PD 0–126`)
       - Шаг 4: `Secure Channel State` (`Plaintext` / `Default SCBK-D` / `Custom SCBK`)
       - Шаг 5: `Rail Voltage & Sag` (`V_reader`, `V_lock`, тест просадки)
    4. `CorrectiveActionCard` (отображается при `WARN` или `FAIL`): конкретная инструкция по устранению (напр. `Поменяйте местами D0 и D1 на клемме WG`).
    5. Нижняя панель быстрых действий (`Row`): `Save to .ebbx`, `1-Tap PDF Report`, `Inspect Details`.
- **Live BLE Telemetry Bindings & Interactions:** GATT команда `START_AUTO_DIAGNOSE` с потоком прогресса шагов `1..5`; при завершении прибор подаёт звуковой паттерн (`1× chirp` PASS, `2× long` WARN, `3× fast` FAIL).
- **States:**
  - `Empty / Idle`: `READY — Нажмите RUN или кнопку на корпусе`.
  - `Loading / Scanning`: пошаговая анимация `00:00 → 00:15`.
  - `Pass`: зелёный баннер `PASS` + `✓`.
  - `Warn / Sag`: янтарный баннер `WARN` + `▲` (напр. `120Ω Missing` или `PSU-Sag 9.4V / 210ms`).
  - `Fault / Swap`: красный баннер `FAIL` + `✕` (напр. `D0/D1 Polarity Swapped` или КЗ).
  - `Unknown SCBK`: янтарный баннер `WARN (Limited Visibility)` + переход в пассивный `Sniff (Hi-Z)`.
  - `Disconnected`: кнопка `RUN` заблокирована, отображается статус `Connect Dongle to Diagnose`.

---

### Экран 2.3. `Wiegand Live Monitor & Emulator Screen` (`Bus` → `Wiegand`)
- **Route & Placement:** Вкладка №3 `NavigationBar` (`/bus`), верхний `SegmentedButton` `[WIEGAND | OSDP v2.2]` выбран на `WIEGAND` + модальный лист `showModalBottomSheet` для `TX Emulate`.
- **Layout & Exact Widget Breakdown:**
  - `Column` / `ListView`:
    1. `LineHealthStripCard`:
       - Чипы: `Pull-Up: 5.0V / 12.0V / 24.0V`, `Idle: D0 HIGH (4.92V) · D1 HIGH (4.91V)`, `Polarity: OK / SWAPPED`.
       - Блок `Panel Feedback & Control`: статус `LED: GRN/RED/OFF`, `BUZZ: Active/Idle` + две кнопки `Test LED` и `Test BUZZ` (Open-Drain импульс заданной длительности).
    2. `CardDecoderCard`:
       - Крупный HEX (`JetBrains Mono`, `28sp`, `tabularFigures`): `0x1A3F204` + бейдж `26-bit` + статус-чип `PARITY: PASS` / `FAIL`.
       - Строки `Bin` и `Dec` + таблица мульти-форматного разбора (`H10301 26-bit: FC 104 · CN 48291`, `34-bit`, `37-bit`).
       - Кнопки: `1-Tap Replay` и `TX Emulate...` (открывает модальный лист).
    3. `SignalTimingOscillogramCard`:
       - `CustomPaint` мини-осциллограмма импульсов `D0` (cyan) и `D1` (green).
       - Сетка 2×2: `D0 Pulse Width (µs)`, `D1 Pulse Width (µs)`, `Inter-Pulse Gap (ms)`, `Glitches (<20 µs)` (подсветка янтарным/красным при `> 0`).
    4. `LiveSwipeFeedList`: прокручиваемый список последних 20 посылок с миллисекундными метками.
  - **Модальный лист `TX Emulate` (`WgEmulateBottomSheet`):**
    - Выбор формата (`26 / 34 / 37-bit`), числовые поля `Facility Code (FC)` и `Card Number (CN)`, `Switch` `TX Swap D0↔D1`, кнопка `Send Credential (Open-Drain)`.
- **Live BLE Telemetry Bindings & Interactions:** Поток `WG_FRAME_NOTIFY` (`FR-01`..`FR-05`), GATT Write `WG_TX_SEND` (`FR-06`) и `WG_DRIVE_LED_BUZZ`.
- **States:**
  - `Empty / Idle`: карточка ожидания «Поднесите карту к считывателю или откройте `TX Emulate`».
  - `Pass`: `PARITY: PASS`, `Polarity: OK`, `Glitches: 0`.
  - `Warn`: `Glitches > 0` или нестабильное напряжение подтяжки.
  - `Fault / Swap`: красный баннер `D0/D1 SWAP DETECTED`, авто-декод перевёрнутой карты (`Auto-Invert`) + быстрая кнопка `Send Inverted (TX Swap D0↔D1)`; при обрыве земли — статус `FLOATING (Check GND / 5V Pull-Up)`.
  - `Disconnected`: заморозка последнего лога с плашкой `OFFLINE SNAPSHOT`.

---

### Экран 2.4. `OSDP v2.2 Bus & Security Screen` (`Bus` → `OSDP v2.2`)
- **Route & Placement:** Вкладка №3 `NavigationBar` (`/bus`), сегмент `OSDP v2.2` + `showModalBottomSheet` для карточки `ID/CAP Detail`.
- **Layout & Exact Widget Breakdown:**
  - `ListView`:
    1. `OsdpModeSegmentedBar`: `[Sniff (Hi-Z)]` | `[ACU / CP]` | `[PD]` (синхронизировано с настройкой `OSDP Mode`).
    2. `SecureChannelStatusCard`: бейдж `SC MODE: ON (AES-128)` / `OFF (Plaintext)` / `UNKNOWN SCBK`, ключ `Default SCBK-D` / `Custom SCBK`, кнопка `Probe SCBK-D`.
    3. `BusScannerCard`: кнопка `Auto-Scan Bus (9600–230400 · Addr 0–126)` + список найденных `PD` (`PD 0x00 · HID Signo 40 · 115200 bps · RTT 2.1 ms`). Тап по строке открывает **`ID/CAP Detail Sheet`** (`Vendor OUI`, `Model`, `FW Version`, таблица `Capabilities`: `LED`, `Buzzer`, `OSDP_RAW`, `SC`, `Max Msg Size`).
    4. `BusHealthMetricsGrid`: 4 плитки (`A/B Polarity`, `Poll→ACK RTT ms`, `CRC Error %`, `120Ω Termination`).
    5. `OsdpTrafficAndNakFeed`: лента декодированных `osdp_RAW` карт (`FC/CN`) и **Plain-Text NAK Decoder** (например, `NAK 0x05 — Device Reset / Unexpected Sequence Number`).
- **Live BLE Telemetry Bindings & Interactions:** GATT команды `OSDP_AUTO_SCAN`, `OSDP_PROBE_SCBK_D`, `OSDP_SET_MODE`, поток `OSDP_FRAME_NOTIFY`.
- **States:**
  - `Loading / Scanning`: `LinearProgressIndicator` перебора скоростей `9600–230400` и адресов `0–126`.
  - `Empty / Idle`: `No PD detected — Нажмите Auto-Scan Bus`.
  - `Pass`: `SC ON`, `A/B OK`, `CRC 0.00%`, `120Ω OK`.
  - `Warn`: `Plaintext` или `120Ω Missing` / `Double 60Ω` или `CRC > Threshold`.
  - `Fault / Swap`: красный алерт `A/B POLARITY SWAPPED` с подсказкой перекинуть провода на клемме `A/B`.
  - `Unknown SCBK`: баннер `Unknown Custom SCBK Detected` — расшифровка `osdp_RAW` недоступна, но отображаются `A/B Polarity`, `Baud`, `RTT`, `CRC %` в режиме `Sniff (Hi-Z)`.
  - `Disconnected`: блокировка активного сканирования.

---

### Экран 2.5. `Power, Lock Sense & Cable Health Screen` (`Power`)
- **Route & Placement:** Вкладка №4 `NavigationBar` (`/power`).
- **Layout & Exact Widget Breakdown:**
  - `ListView`:
    1. `DualVoltmeterCard`:
       - Крупные `tabularFigures` шкалы: `V_reader` (`12.18 VDC`, `Min/Max` с клеммы `WG VDC`) и `V_lock` (`24.10 VDC` или `24.2 VAC RMS`, автодетект `DC / AC 60Hz` с дифференциальной клеммы `LOCK+`/`LOCK-`).
       - График `fl_chart` в реальном времени (sparkline напряжения с красной пунктирной линией порога просадки `10.5V` / `20.5V`).
       - Условный алерт-баннер: `PSU-SAG DETECTED: 9.40V (210 ms)` или `LOCK RAIL 0V ON GRANT (Check ACM8 PTC / FACP)`.
    2. `LockAccessCycleCard`:
       - Чипы: `Relay State: LOCKED / UNLOCKED`, `Hold: 5.0 s`, `Read→Unlock: 42 ms`, статусы `REX` и `DPS`.
       - Вертикальный `Stepper` / таймлайн последнего цикла (`Card Read` → `Access Granted` → `Lock Strike Inrush` → `DPS Opened`).
    3. `CableAndTerminationCard`:
       - Кнопка `Run Cable Test (De-energized)` (блокируется, если на линиях `> 2V`!).
       - Плитки результатов: `Continuity (PASS/OPEN)`, `Any-to-Any Short (PASS/SHORT)`, `Loop Resistance (Ω)`, `RS-485 Termination (120Ω OK / Missing / Double 60Ω)`.
- **Live BLE Telemetry Bindings & Interactions:** Поток `PWR_LOCK_NOTIFY` (`20 Hz`), GATT команда `RUN_CABLE_TEST` с проверкой безопасности по напряжению.
- **States:**
  - `Empty / Idle`: стабильные графики напряжения, ожидание сработки замка.
  - `Pass`: оба напряжения в допуске, `120Ω OK`, `Continuity PASS`.
  - `Warn / Sag`: зафиксирован пик падения ниже порога (`min V` + `ms`), янтарная подсветка на графике и рекомендация проверить сечение кабеля (AWG) или мощность БП.
  - `Fault`: КЗ (`SHORT D0↔GND`), обрыв (`OPEN`), `LOCK RAIL 0V ON GRANT` или блокировка `De-energize line before Ω/Continuity test`.
  - `Disconnected`: отображение последних замеров с бейджем `OFFLINE`.

---

### Экран 2.6. `7-Day .ebbx Black-Box & PDF/JSONL Reports Screen` (`Black-Box`)
- **Route & Placement:** Вкладка №5 `NavigationBar` (`/blackbox`) + модальный/push-экран `PDF Commissioning Builder` (`/blackbox/pdf-builder`).
- **Layout & Exact Widget Breakdown:**
  - `ListView`:
    1. `EbbxLoggerControlCard`:
       - `SwitchListTile` `Autonomous 7-Day Recording` (`ON / OFF`).
       - `LinearProgressIndicator`: `14h 22m / 168h (8.5%)`, бейдж `AES-256-GCM Encrypted`.
       - Кнопки: `Download & Decrypt .ebbx` (прогресс передачи по BLE + локальная расшифровка ключом из Keychain) и `Mark Event`.
    2. `EventTimelineSection`:
       - Горизонтальные `FilterChip`: `[All]` `[Sag/Power]` `[CRC/NAK]` `[Card Reads]`.
       - Список событий (`ListView.builder`) с моноширинными временными метками и типом (`02:14:09 · PSU-SAG 9.1V (340ms)`).
    3. `ExportActionsBar`:
       - Кнопка `1-Tap PDF Install Report` (открывает `PDF Commissioning Builder`) и `Export .jsonl` (`FR-22`, валидный UTF-8 JSONL).
  - **`PDF Commissioning Builder` (`/blackbox/pdf-builder`):**
    - Поля формы: `Door ID`, `Site / Building`, `Technician Name`.
    - Виджет `PhotoAttachmentBox` (`image_picker` — камера/галерея для фото клеммника/считывателя).
    - Виджет `SignaturePad` (`CustomPainter` для подписи пальцем на экране).
    - Кнопка `Generate & Share PDF (Offline)` — локальный рендер `FR-23` и системный Share Sheet.
- **Live BLE Telemetry Bindings & Interactions:** Чтение/сброс флеш-памяти по BLE GATT `EBBX_TRANSFER`, локальная расшифровка `AES-256-GCM` в фоновом `Isolate`.
- **States:**
  - `Loading`: прогресс-бар выгрузки `.ebbx` и расшифровки.
  - `Empty / Idle`: `No events recorded yet`.
  - `Pass / Warn / Fault`: цветовая и текстовая маркировка строк в таймлайне по уровню серьёзности события.
  - `Disconnected`: работа с уже скачанными локальными `.ebbx` архивами, генерация PDF/JSONL доступна полностью оффлайн (`FR-25`).

---

### Экран 2.7. `Device Settings & OTA Screen` (`Settings`)
- **Route & Placement:** Push-маршрут (`/fleet/settings/:dongleId`), открывается из карточки донгла на экране `Fleet` или по иконке шестерёнки в `AppBar`.
- **Layout & Exact Widget Breakdown:**
  - `Scaffold` с `AppBar` (`Settings — <Dongle Alias>`) и `ListView` с 5 сворачиваемыми/разделёнными секциями (`ExpansionTile` или `SettingsSectionCard`), полностью маппящими таблицу из **Части 1**:
    1. **Wiegand (`WG` 6-pin)** — `Operating Mode`, `Internal 5V Pull-Up`, `Auto-Invert D0/D1`, `TX Swap`, `Bit Formats`, `Glitch Filter`, `LED/BUZZ Pulse Duration`.
    2. **OSDP v2.2 (`OSDP` 3P)** — `OSDP Mode`, `Baud Rate`, `PD Address`, `120Ω RS-485 Termination`, `Probe SCBK-D`, `Unknown SCBK Fallback`, `CRC Threshold`, `Poll/Timeout`.
    3. **Power & Lock Sense (`PWR` + `LOCK`)** — `V_reader` / `V_lock Nominal`, `Sag Trigger (V + ms)`, `LOCK Rail Mode`, `FACP / PTC Hold-Off`.
    4. **7-Day `.ebbx` Logger** — `Logging Policy`, `AES-256-GCM Keychain Sync`, `Buffer Overflow`, `Flash Usage` + `Export/Clear`.
    5. **Hardware UX, BLE Fleet & System** — `Onboard Buzzer`, `RGB LEDs Brightness`, `PAIR/DIAGNOSE Button Action`, `Dongle Alias` + `HMAC Keychain`, `Zero-Cloud Lock`, `Signed OTA Firmware Update + Rollback`.
- **Live BLE Telemetry Bindings & Interactions:** Оптимистичное обновление в `deviceSettingsProvider` с отправкой по BLE GATT и индикатором сохранения (`Saving...` / `Saved`). При включении `Internal 5V Pull-Up` показывается предупреждающий диалог «Отключите панель перед подачей внутренней 5V подтяжки».
- **States:** `Loading` (чтение конфигурации при открытии), `Synced` (все контролы активны), `OTA Flashing` (модальный прогресс с запретом закрытия), `Disconnected` (режим просмотра последнего кэша, редактирование заблокировано).

---

### Экран 2.8. `Phase 2 OTA v2 Pro Screens` (`Pro Tools`)
> Разблокируются после подписанного OTA-обновления прошивки до `v2.0` (`NFR-08`) на той же PCB `ACS FT-1.0`. Доступ через вкладку/переключатель `Pro Tools` (`/pro`).

1. **`100 kS/s Wi-Fi Scope-View` (`/pro/scope`):**
   - *Layout:* Кнопка `Launch Wi-Fi Scope` (BLE → Wi-Fi Direct handoff: передача SSID/PSK по BLE), двухканальный `CustomPaint` осциллограф (`CH1 Cyan`: `D0/D1` или `A/B`; `CH2 Amber`: `V_rail 0–30V`), `DropdownMenu` `Timebase` (`50 µs/div`–`2 ms/div`), `Trigger` (`Rising/Falling/Glitch/Sag`), два перетаскиваемых курсора `ΔT / ΔV`, кнопка `Single-Shot Capture` (сохранение в PNG/JSON).
   - *States:* `BLE Handoff Connecting`, `Streaming 100 kS/s`, `Frozen (Single-Shot)`, `Trigger Armed`.
2. **`Custom Wiegand Builder` (`/pro/wg-builder`):**
   - *Layout:* `Slider` `Bit Length (24–64)`, интерактивная битовая линейка (`Even Parity`, `FC`, `CN`, `Odd Parity`), карточка `Live Test Decode` на последнем HEX-фрейме, кнопки `Save Template` и `Share .wgfmt`.
3. **`Custom SCBK Provisioning` (`/pro/scbk`):**
   - *Layout:* Слоты ключей `Slot 0..3` (замаскированный `AES-128`), генератор 32-hex ключа / ручной ввод, 3-шаговый `Stepper` ротации (`1. Verify Current` → `2. Send osdp_KEYSET` → `3. Verify Encrypted Session`) с обязательным сохранением в Keychain до отправки `osdp_KEYSET`.
4. **`RS-485 Collision Detector` (`/pro/collision`):**
   - *Layout:* Красный алерт-баннер `CONFLICT DETECTED: 2 devices on Addr 0x02`, график `Bus Contention Timeline` (наложение TX-пакетов во времени), диагностика Fail-Safe Biasing и рекомендации по смене адресов.
5. **`TDR Cable Estimator` (`/pro/tdr`):**
   - *Layout:* Выбор `VoP` (напр. `0.66` для 22 AWG), график `Pulse-Echo Trace` с маркером пика отражения, крупный вывод дистанции `142 ft (43.3 m)` + классификация (`OPEN CIRCUIT` / `SHORT CIRCUIT` / `IMPEDANCE MISMATCH`).
6. **`BLE Current Clamp` (`/pro/clamp`):**
   - *Layout:* Статус-чип `CLAMP-BT-09 · CONNECTED` (или кнопка `Pair BLE Clamp`), совмещённый двухкоординатный график `Current (A)` (cyan) + `V_lock (V)` (amber), плитки `Idle Draw (mA)`, `Peak Inrush (A @ ms)`, `Steady Hold (mA)`, `Correlated Sag (V)`.
