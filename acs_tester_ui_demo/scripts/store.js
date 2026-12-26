/* ==========================================================================
   ACS Field Tester (FT-1.0) Shared State Store & UI Helpers
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'acs_ft_ui_v1';

  const DEFAULT_STATE = {
    device: {
      model: 'ACS FT-1.0',
      serial: 'FT-1.0_SN4092',
      fwVersion: 'v1.0.2',
      rssi: -52,
      connected: true,
      buzzerEnabled: true,
      diagButtonMode: '15s Auto-Diagnose'
    },
    doorId: 'DOOR-104B-WEST',
    scenario: 'pass', // 'pass' | 'swap' | 'sag' | 'scbk'
    busTab: 'wiegand', // 'wiegand' | 'osdp'
    wgConfig: {
      pullUpMode: '12V', // '5V' | '12V' | '24V'
      internal5VPullUp: false,
      autoInvert: true,
      txSwap: false,
      ledState: 'GRN',
      buzzState: 'IDLE',
      emulateFc: 104,
      emulateCn: 48291,
      emulateBits: 26
    },
    osdpConfig: {
      mode: 'Sniff', // 'Sniff' | 'ACU' | 'PD'
      term120: false, // OFF by default in parallel Hi-Z Sniff
      selectedNak: '0x05',
      scbkApplied: false,
      scbkSessionSynced: false,
      scbkLabel: 'Office, Key 1 (•••• 7F3A)',
      comsetAddr: 0,
      comsetBaud: 115200,
      pdInstallMode: true
    },
    lockMode: 'DC', // 'DC' | '24VAC'
    deenergized: false,
    ebbxRecording: true,
    ebbxHours: '14h 22m'
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...clone(DEFAULT_STATE),
        ...parsed,
        device: { ...DEFAULT_STATE.device, ...(parsed.device || {}) },
        wgConfig: { ...DEFAULT_STATE.wgConfig, ...(parsed.wgConfig || {}) },
        osdpConfig: { ...DEFAULT_STATE.osdpConfig, ...(parsed.osdpConfig || {}) }
      };
    } catch (_) {
      return clone(DEFAULT_STATE);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota errors in restricted preview
    }
    return state;
  }

  function updateState(updater) {
    const current = loadState();
    const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
    return saveState(next);
  }

  function resetDemo() {
    const fresh = clone(DEFAULT_STATE);
    saveState(fresh);
    window.dispatchEvent(new CustomEvent('acs:statechange', { detail: fresh }));
    showToast('Demo state reset to FT-1.0_SN4092 (PASS)');
    return fresh;
  }

  function setScenario(scenario) {
    const next = updateState((s) => {
      s.scenario = scenario;
      return s;
    });
    window.dispatchEvent(new CustomEvent('acs:statechange', { detail: next }));
    showToast('Scenario: ' + scenario.toUpperCase());
    return next;
  }

  function showToast(message) {
    const el = document.getElementById('app-toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(window.__acsToastTimer);
    window.__acsToastTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 2400);
  }

  function getScenarioProfile(scenario) {
    switch (scenario) {
      case 'swap':
        return {
          verdict: 'FAIL',
          bannerClass: 'status-banner--danger',
          led1: 'green',
          led2: 'cyan',
          led3: 'red',
          led3Label: 'FAULT',
          summary: 'D0/D1 Polarity Swapped on WG 6P',
          action: 'Swap Green (D0) and White (D1) reader leads — or verify panel input immediately with TX Swap D0↔D1.'
        };
      case 'sag':
        return {
          verdict: 'WARN',
          bannerClass: 'status-banner--warn',
          led1: 'green',
          led2: 'cyan',
          led3: 'amber',
          led3Label: 'SAG',
          summary: 'PSU-Sag 9.40V (210 ms) on Lock Strike',
          action: 'Check lock power supply gauge (AWG) or FACP / ACM8 PTC thermal fuse under inrush load.'
        };
      case 'scbk':
        return {
          verdict: 'WARN',
          bannerClass: 'status-banner--warn',
          led1: 'green',
          led2: 'cyan',
          led3: 'amber',
          led3Label: 'SCBK',
          summary: 'Unknown Custom SCBK — Pass-Through Active',
          action: 'Reader uses custom AES-128 SCBK. Electrical health & RTT/CRC remain visible; switch to Pass-Through or provision SCBK.'
        };
      default:
        return {
          verdict: 'PASS',
          bannerClass: 'status-banner--ok',
          led1: 'green',
          led2: 'cyan',
          led3: 'amber',
          led3Label: 'REC',
          summary: 'All 5 Checks Passed · Door Ready',
          action: 'No faults detected. Generate 1-Tap PDF Install Report for commissioning sign-off.'
        };
    }
  }

  function renderHardwareHeader() {
    const state = loadState();
    const prof = getScenarioProfile(state.scenario);
    const snEl = document.getElementById('hdr-sn');
    const rssiEl = document.getElementById('hdr-rssi');
    const led1El = document.getElementById('hdr-led-1');
    const led2El = document.getElementById('hdr-led-2');
    const led3El = document.getElementById('hdr-led-3');
    const recEl = document.getElementById('hdr-rec');

    if (snEl) snEl.textContent = state.device.serial;
    if (rssiEl) rssiEl.textContent = state.device.connected ? `${state.device.rssi} dBm` : 'BLE IDLE';

    if (led1El) {
      led1El.className = `hw-led__dot hw-led__dot--${state.device.connected ? prof.led1 : 'amber'}`;
    }
    if (led2El) {
      led2El.className = `hw-led__dot hw-led__dot--${prof.led2}`;
    }
    if (led3El) {
      const l3 = state.ebbxRecording && state.scenario === 'pass' ? 'amber' : prof.led3;
      led3El.className = `hw-led__dot hw-led__dot--${l3}`;
    }
    if (recEl) {
      recEl.textContent = state.ebbxRecording ? `.ebbx REC ● ${state.ebbxHours}` : '.ebbx PAUSED';
      recEl.className = state.ebbxRecording ? 'hw-badge hw-badge--rec' : 'hw-badge';
    }
  }

  function initSidebar() {
    const state = loadState();
    const buttons = document.querySelectorAll('[data-scenario]');
    buttons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.scenario === state.scenario);
      btn.onclick = () => {
        setScenario(btn.dataset.scenario);
        buttons.forEach((b) => b.classList.toggle('is-active', b.dataset.scenario === btn.dataset.scenario));
        renderHardwareHeader();
      };
    });

    const resetBtn = document.getElementById('btn-reset-demo');
    if (resetBtn) {
      resetBtn.onclick = () => {
        const fresh = resetDemo();
        buttons.forEach((b) => b.classList.toggle('is-active', b.dataset.scenario === fresh.scenario));
        renderHardwareHeader();
      };
    }
  }

  function applyEmbedMode() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('embed') === '1' || window.self !== window.top) {
        document.body.classList.add('embed-phone');
      }
    } catch (_) {
      // Ignore cross-origin frame check
    }
  }

  window.ACSStore = {
    STORAGE_KEY,
    DEFAULT_STATE,
    loadState,
    saveState,
    updateState,
    resetDemo,
    setScenario,
    showToast,
    getScenarioProfile,
    renderHardwareHeader,
    initSidebar
  };

  document.addEventListener('DOMContentLoaded', () => {
    applyEmbedMode();
    renderHardwareHeader();
    initSidebar();
  });

  window.addEventListener('acs:statechange', () => {
    renderHardwareHeader();
    const state = loadState();
    document.querySelectorAll('[data-scenario]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.scenario === state.scenario);
    });
  });
})();
