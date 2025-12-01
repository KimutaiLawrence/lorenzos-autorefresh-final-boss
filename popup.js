// ============================================
// Lorenzo's Auto Refresh - Final Boss Edition
// Popup Controller
// ============================================

// DOM Elements
const elements = {
  // Navigation
  navBtns: document.querySelectorAll('.nav-btn'),
  tabContents: document.querySelectorAll('.tab-content'),
  
  // Status
  statusIndicator: document.getElementById('status-indicator'),
  statusText: document.getElementById('status-text'),
  totalRefreshes: document.getElementById('total-refreshes'),
  sessionTime: document.getElementById('session-time'),
  countdown: document.getElementById('countdown'),
  progressFill: document.getElementById('progress-fill'),
  
  // Strategy
  strategyRadios: document.querySelectorAll('input[name="strategy"]'),
  equalSettings: document.getElementById('equal-settings'),
  randomSettings: document.getElementById('random-settings'),
  humanlikeSettings: document.getElementById('humanlike-settings'),
  
  // Equal interval inputs
  equalInterval: document.getElementById('equal-interval'),
  equalUnit: document.getElementById('equal-unit'),
  
  // Random interval inputs
  randomMin: document.getElementById('random-min'),
  randomMinUnit: document.getElementById('random-min-unit'),
  randomMax: document.getElementById('random-max'),
  randomMaxUnit: document.getElementById('random-max-unit'),
  
  // Human-like inputs
  humanlikeBase: document.getElementById('humanlike-base'),
  humanlikeUnit: document.getElementById('humanlike-unit'),
  humanlikeVariance: document.getElementById('humanlike-variance'),
  
  // Tab mode
  tabModeRadios: document.querySelectorAll('input[name="tab-mode"]'),
  tabListSection: document.getElementById('tab-list-section'),
  tabList: document.getElementById('tab-list'),
  tabFilter: document.getElementById('tab-filter'),
  refreshTabsBtn: document.getElementById('refresh-tabs-btn'),
  selectAllBtn: document.getElementById('select-all-btn'),
  deselectAllBtn: document.getElementById('deselect-all-btn'),
  perTabSettings: document.getElementById('per-tab-settings'),
  perTabConfig: document.getElementById('per-tab-config'),
  
  // Advanced settings
  addJitter: document.getElementById('add-jitter'),
  avoidPatterns: document.getElementById('avoid-patterns'),
  simulateActivity: document.getElementById('simulate-activity'),
  softRefresh: document.getElementById('soft-refresh'),
  enableQuietHours: document.getElementById('enable-quiet-hours'),
  quietHoursConfig: document.getElementById('quiet-hours-config'),
  quietStart: document.getElementById('quiet-start'),
  quietEnd: document.getElementById('quiet-end'),
  autoStart: document.getElementById('auto-start'),
  persistRestart: document.getElementById('persist-across-restart'),
  notifyRefresh: document.getElementById('notify-on-refresh'),
  priorityUrls: document.getElementById('priority-urls'),
  exportSettings: document.getElementById('export-settings'),
  importSettings: document.getElementById('import-settings'),
  importFile: document.getElementById('import-file'),
  
  // Logs
  logContainer: document.getElementById('log-container'),
  logTotal: document.getElementById('log-total'),
  logToday: document.getElementById('log-today'),
  logErrors: document.getElementById('log-errors'),
  clearLogs: document.getElementById('clear-logs'),
  
  // Controls
  startBtn: document.getElementById('start-btn'),
  stopBtn: document.getElementById('stop-btn')
};

// State
let allTabs = [];
let selectedTabs = new Set();
let perTabIntervals = {};
let countdownInterval = null;
let sessionInterval = null;

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  await loadTabs();
  await loadState();
  setupEventListeners();
  startCountdownTimer();
  startSessionTimer();
  updateUI();
});

// ============================================
// Tab Navigation
// ============================================

function setupTabNavigation() {
  elements.navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      
      elements.navBtns.forEach(b => b.classList.remove('active'));
      elements.tabContents.forEach(t => t.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`tab-${targetTab}`).classList.add('active');
    });
  });
}

// ============================================
// Event Listeners
// ============================================

function setupEventListeners() {
  setupTabNavigation();
  
  // Strategy selection
  elements.strategyRadios.forEach(radio => {
    radio.addEventListener('change', handleStrategyChange);
  });
  
  // Tab mode selection
  elements.tabModeRadios.forEach(radio => {
    radio.addEventListener('change', handleTabModeChange);
  });
  
  // Tab list actions
  elements.refreshTabsBtn.addEventListener('click', loadTabs);
  elements.selectAllBtn.addEventListener('click', selectAllTabs);
  elements.deselectAllBtn.addEventListener('click', deselectAllTabs);
  elements.tabFilter.addEventListener('input', filterTabs);
  
  // Quiet hours toggle
  elements.enableQuietHours.addEventListener('change', () => {
    elements.quietHoursConfig.classList.toggle('hidden', !elements.enableQuietHours.checked);
  });
  
  // Import/Export
  elements.exportSettings.addEventListener('click', exportSettings);
  elements.importSettings.addEventListener('click', () => elements.importFile.click());
  elements.importFile.addEventListener('change', importSettings);
  
  // Clear logs
  elements.clearLogs.addEventListener('click', clearLogs);
  
  // Main controls
  elements.startBtn.addEventListener('click', startRefreshing);
  elements.stopBtn.addEventListener('click', stopRefreshing);
  
  // Listen for messages from background
  chrome.runtime.onMessage.addListener(handleBackgroundMessage);
}

// ============================================
// Strategy Handling
// ============================================

function handleStrategyChange(e) {
  const strategy = e.target.value;
  
  elements.equalSettings.classList.add('hidden');
  elements.randomSettings.classList.add('hidden');
  elements.humanlikeSettings.classList.add('hidden');
  
  switch (strategy) {
    case 'equal':
      elements.equalSettings.classList.remove('hidden');
      break;
    case 'random':
      elements.randomSettings.classList.remove('hidden');
      break;
    case 'humanlike':
      elements.humanlikeSettings.classList.remove('hidden');
      break;
  }
}

// ============================================
// Tab Mode Handling
// ============================================

function handleTabModeChange(e) {
  const mode = e.target.value;
  
  // Show/hide tab list based on mode
  if (mode === 'current') {
    elements.tabListSection.classList.add('hidden');
  } else {
    elements.tabListSection.classList.remove('hidden');
  }
  
  // Show/hide per-tab settings
  if (mode === 'per-tab') {
    elements.perTabSettings.classList.remove('hidden');
    updatePerTabConfig();
  } else {
    elements.perTabSettings.classList.add('hidden');
  }
}

// ============================================
// Tab Loading & Rendering
// ============================================

async function loadTabs() {
  allTabs = await chrome.tabs.query({});
  renderTabList();
}

function renderTabList() {
  const filterText = elements.tabFilter.value.toLowerCase();
  
  elements.tabList.innerHTML = '';
  
  allTabs
    .filter(tab => {
      if (!filterText) return true;
      return tab.title.toLowerCase().includes(filterText) || 
             tab.url.toLowerCase().includes(filterText);
    })
    .forEach(tab => {
      const tabItem = document.createElement('div');
      tabItem.className = `tab-item ${selectedTabs.has(tab.id) ? 'selected' : ''}`;
      tabItem.dataset.tabId = tab.id;
      
      const hostname = new URL(tab.url).hostname || 'New Tab';
      
      tabItem.innerHTML = `
        <input type="checkbox" ${selectedTabs.has(tab.id) ? 'checked' : ''}>
        <img class="favicon" src="${tab.favIconUrl || 'icons/icon16.png'}" 
             onerror="this.src='icons/icon16.png'">
        <span class="tab-title" title="${tab.title}">${tab.title}</span>
        <span class="tab-url">${hostname}</span>
      `;
      
      tabItem.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
          const checkbox = tabItem.querySelector('input');
          checkbox.checked = !checkbox.checked;
        }
        
        const checkbox = tabItem.querySelector('input');
        if (checkbox.checked) {
          selectedTabs.add(tab.id);
          tabItem.classList.add('selected');
        } else {
          selectedTabs.delete(tab.id);
          tabItem.classList.remove('selected');
        }
        
        updatePerTabConfig();
      });
      
      elements.tabList.appendChild(tabItem);
    });
}

function filterTabs() {
  renderTabList();
}

function selectAllTabs() {
  allTabs.forEach(tab => selectedTabs.add(tab.id));
  renderTabList();
  updatePerTabConfig();
}

function deselectAllTabs() {
  selectedTabs.clear();
  renderTabList();
  updatePerTabConfig();
}

// ============================================
// Per-Tab Configuration
// ============================================

function updatePerTabConfig() {
  elements.perTabConfig.innerHTML = '';
  
  selectedTabs.forEach(tabId => {
    const tab = allTabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const interval = perTabIntervals[tabId] || { value: 5, unit: 'minutes' };
    
    const item = document.createElement('div');
    item.className = 'per-tab-item';
    item.innerHTML = `
      <div class="tab-info">
        <span class="tab-name" title="${tab.title}">${tab.title.substring(0, 30)}</span>
      </div>
      <div class="interval-input">
        <input type="number" min="1" value="${interval.value}" data-tab-id="${tabId}">
        <select data-tab-id="${tabId}">
          <option value="seconds" ${interval.unit === 'seconds' ? 'selected' : ''}>sec</option>
          <option value="minutes" ${interval.unit === 'minutes' ? 'selected' : ''}>min</option>
          <option value="hours" ${interval.unit === 'hours' ? 'selected' : ''}>hr</option>
        </select>
      </div>
    `;
    
    const input = item.querySelector('input');
    const select = item.querySelector('select');
    
    input.addEventListener('change', () => {
      perTabIntervals[tabId] = {
        value: parseInt(input.value, 10),
        unit: select.value
      };
    });
    
    select.addEventListener('change', () => {
      perTabIntervals[tabId] = {
        value: parseInt(input.value, 10),
        unit: select.value
      };
    });
    
    elements.perTabConfig.appendChild(item);
  });
}

// ============================================
// Settings Collection
// ============================================

function toMilliseconds(value, unit) {
  const num = parseInt(value, 10);
  switch (unit) {
    case 'seconds': return num * 1000;
    case 'minutes': return num * 60 * 1000;
    case 'hours': return num * 60 * 60 * 1000;
    default: return num * 1000;
  }
}

function getSettings() {
  const strategy = document.querySelector('input[name="strategy"]:checked').value;
  const tabMode = document.querySelector('input[name="tab-mode"]:checked').value;
  
  const settings = {
    strategy,
    tabMode,
    selectedTabs: Array.from(selectedTabs),
    perTabIntervals: {},
    advanced: {
      addJitter: elements.addJitter.checked,
      avoidPatterns: elements.avoidPatterns.checked,
      simulateActivity: elements.simulateActivity.checked,
      softRefresh: elements.softRefresh.checked,
      quietHours: {
        enabled: elements.enableQuietHours.checked,
        start: elements.quietStart.value,
        end: elements.quietEnd.value
      },
      autoStart: elements.autoStart.checked,
      persistRestart: elements.persistRestart.checked,
      notifyRefresh: elements.notifyRefresh.checked,
      priorityUrls: elements.priorityUrls.value.split('\n').filter(u => u.trim())
    }
  };
  
  // Strategy-specific settings
  switch (strategy) {
    case 'equal':
      settings.interval = toMilliseconds(elements.equalInterval.value, elements.equalUnit.value);
      break;
    case 'random':
      settings.minInterval = toMilliseconds(elements.randomMin.value, elements.randomMinUnit.value);
      settings.maxInterval = toMilliseconds(elements.randomMax.value, elements.randomMaxUnit.value);
      // Ensure min <= max
      if (settings.minInterval > settings.maxInterval) {
        [settings.minInterval, settings.maxInterval] = [settings.maxInterval, settings.minInterval];
      }
      break;
    case 'humanlike':
      const baseMs = toMilliseconds(elements.humanlikeBase.value, elements.humanlikeUnit.value);
      const variance = parseInt(elements.humanlikeVariance.value, 10) / 100;
      settings.minInterval = Math.floor(baseMs * (1 - variance));
      settings.maxInterval = Math.floor(baseMs * (1 + variance));
      break;
  }
  
  // Per-tab intervals
  if (tabMode === 'per-tab') {
    selectedTabs.forEach(tabId => {
      const interval = perTabIntervals[tabId] || { value: 5, unit: 'minutes' };
      settings.perTabIntervals[tabId] = toMilliseconds(interval.value, interval.unit);
    });
  }
  
  return settings;
}

// ============================================
// Start/Stop Control
// ============================================

async function startRefreshing() {
  const settings = getSettings();
  
  // Validation
  if (['selected', 'round-robin', 'per-tab'].includes(settings.tabMode) && 
      settings.selectedTabs.length === 0) {
    alert('Please select at least one tab to refresh.');
    return;
  }
  
  // Get current tab if needed
  if (settings.tabMode === 'current') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    settings.currentTabId = tab.id;
  }
  
  // Save and start
  await chrome.storage.local.set({
    settings,
    isRunning: true,
    startTime: Date.now(),
    stats: { totalRefreshes: 0 }
  });
  
  chrome.runtime.sendMessage({ type: 'start', settings });
  updateUI();
}

async function stopRefreshing() {
  await chrome.storage.local.set({ isRunning: false });
  chrome.runtime.sendMessage({ type: 'stop' });
  updateUI();
}

// ============================================
// State Management
// ============================================

async function loadState() {
  const data = await chrome.storage.local.get([
    'settings', 'isRunning', 'logs', 'stats', 'startTime', 'nextRefreshTime'
  ]);
  
  if (data.settings) {
    restoreSettings(data.settings);
  }
  
  if (data.logs) {
    renderLogs(data.logs);
  }
  
  if (data.stats) {
    elements.totalRefreshes.textContent = data.stats.totalRefreshes || 0;
  }
}

function restoreSettings(settings) {
  // Restore strategy
  const strategyRadio = document.querySelector(`input[name="strategy"][value="${settings.strategy}"]`);
  if (strategyRadio) {
    strategyRadio.checked = true;
    handleStrategyChange({ target: strategyRadio });
  }
  
  // Restore tab mode
  const tabModeRadio = document.querySelector(`input[name="tab-mode"][value="${settings.tabMode}"]`);
  if (tabModeRadio) {
    tabModeRadio.checked = true;
    handleTabModeChange({ target: tabModeRadio });
  }
  
  // Restore selected tabs
  if (settings.selectedTabs) {
    selectedTabs = new Set(settings.selectedTabs);
  }
  
  // Restore per-tab intervals
  if (settings.perTabIntervals) {
    perTabIntervals = settings.perTabIntervals;
  }
  
  // Restore advanced settings
  if (settings.advanced) {
    elements.addJitter.checked = settings.advanced.addJitter ?? true;
    elements.avoidPatterns.checked = settings.advanced.avoidPatterns ?? true;
    elements.simulateActivity.checked = settings.advanced.simulateActivity ?? false;
    elements.softRefresh.checked = settings.advanced.softRefresh ?? false;
    
    if (settings.advanced.quietHours) {
      elements.enableQuietHours.checked = settings.advanced.quietHours.enabled;
      elements.quietStart.value = settings.advanced.quietHours.start || '23:00';
      elements.quietEnd.value = settings.advanced.quietHours.end || '07:00';
      elements.quietHoursConfig.classList.toggle('hidden', !settings.advanced.quietHours.enabled);
    }
    
    elements.autoStart.checked = settings.advanced.autoStart ?? false;
    elements.persistRestart.checked = settings.advanced.persistRestart ?? true;
    elements.notifyRefresh.checked = settings.advanced.notifyRefresh ?? false;
    
    if (settings.advanced.priorityUrls) {
      elements.priorityUrls.value = settings.advanced.priorityUrls.join('\n');
    }
  }
  
  renderTabList();
  updatePerTabConfig();
}

// ============================================
// UI Updates
// ============================================

async function updateUI() {
  const data = await chrome.storage.local.get(['isRunning', 'stats']);
  const isRunning = data.isRunning;
  
  if (isRunning) {
    elements.startBtn.classList.add('hidden');
    elements.stopBtn.classList.remove('hidden');
    elements.statusIndicator.classList.remove('inactive');
    elements.statusIndicator.classList.add('active');
    elements.statusText.textContent = 'Active';
  } else {
    elements.startBtn.classList.remove('hidden');
    elements.stopBtn.classList.add('hidden');
    elements.statusIndicator.classList.add('inactive');
    elements.statusIndicator.classList.remove('active');
    elements.statusText.textContent = 'Inactive';
    elements.countdown.textContent = '--:--';
    elements.progressFill.style.width = '0%';
  }
  
  if (data.stats) {
    elements.totalRefreshes.textContent = data.stats.totalRefreshes || 0;
  }
}

// ============================================
// Countdown Timer
// ============================================

function startCountdownTimer() {
  if (countdownInterval) clearInterval(countdownInterval);
  
  countdownInterval = setInterval(async () => {
    const data = await chrome.storage.local.get(['isRunning', 'nextRefreshTime', 'refreshStartTime']);
    
    if (data.isRunning && data.nextRefreshTime) {
      const now = Date.now();
      const timeLeft = Math.max(0, data.nextRefreshTime - now);
      const totalTime = data.nextRefreshTime - (data.refreshStartTime || now);
      
      // Update countdown
      const seconds = Math.ceil(timeLeft / 1000);
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      elements.countdown.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      
      // Update progress bar
      const progress = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;
      elements.progressFill.style.width = `${progress}%`;
    }
  }, 500);
}

// ============================================
// Session Timer
// ============================================

function startSessionTimer() {
  if (sessionInterval) clearInterval(sessionInterval);
  
  sessionInterval = setInterval(async () => {
    const data = await chrome.storage.local.get(['isRunning', 'startTime']);
    
    if (data.isRunning && data.startTime) {
      const elapsed = Date.now() - data.startTime;
      const hours = Math.floor(elapsed / 3600000);
      const mins = Math.floor((elapsed % 3600000) / 60000);
      const secs = Math.floor((elapsed % 60000) / 1000);
      
      if (hours > 0) {
        elements.sessionTime.textContent = `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      } else {
        elements.sessionTime.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      }
    }
  }, 1000);
}

// ============================================
// Logs
// ============================================

function renderLogs(logs) {
  elements.logContainer.innerHTML = '';
  
  const today = new Date().toDateString();
  let todayCount = 0;
  let errorCount = 0;
  
  logs.slice(-50).reverse().forEach(log => {
    const entry = document.createElement('div');
    entry.className = `log-entry ${log.error ? 'error' : ''}`;
    
    const time = new Date(log.time);
    const timeStr = time.toLocaleTimeString();
    
    entry.innerHTML = `
      <span class="log-time">${timeStr}</span>
      <span class="log-msg">${log.message}</span>
    `;
    
    elements.logContainer.appendChild(entry);
    
    if (time.toDateString() === today) todayCount++;
    if (log.error) errorCount++;
  });
  
  elements.logTotal.textContent = logs.length;
  elements.logToday.textContent = todayCount;
  elements.logErrors.textContent = errorCount;
}

async function clearLogs() {
  await chrome.storage.local.set({ logs: [] });
  renderLogs([]);
}

// ============================================
// Import/Export
// ============================================

async function exportSettings() {
  const data = await chrome.storage.local.get(['settings']);
  const blob = new Blob([JSON.stringify(data.settings, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lorenzo-autorefresh-settings.json';
  a.click();
  
  URL.revokeObjectURL(url);
}

function importSettings(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = async (event) => {
    try {
      const settings = JSON.parse(event.target.result);
      await chrome.storage.local.set({ settings });
      restoreSettings(settings);
      alert('Settings imported successfully!');
    } catch (err) {
      alert('Failed to import settings. Invalid file format.');
    }
  };
  reader.readAsText(file);
  
  // Reset file input
  e.target.value = '';
}

// ============================================
// Background Message Handler
// ============================================

function handleBackgroundMessage(message) {
  switch (message.type) {
    case 'refresh-log':
      chrome.storage.local.get(['logs'], (data) => {
        renderLogs(data.logs || []);
      });
      break;
    case 'stats-update':
      elements.totalRefreshes.textContent = message.data.totalRefreshes || 0;
      break;
    case 'status-update':
      updateUI();
      break;
  }
}
