// ============================================
// Lorenzo's Auto Refresh - Final Boss Edition
// Background Service Worker
// ============================================

// State
let settings = null;
let refreshTimeouts = {};
let lastIntervals = [];
let roundRobinIndex = 0;

// ============================================
// Initialization
// ============================================

chrome.runtime.onStartup.addListener(async () => {
  await restoreState();
});

chrome.runtime.onInstalled.addListener(async () => {
  // Initialize storage
  const data = await chrome.storage.local.get(['settings']);
  if (!data.settings) {
    await chrome.storage.local.set({
      settings: null,
      isRunning: false,
      logs: [],
      stats: { totalRefreshes: 0 }
    });
  }
  
  // Check for auto-start
  if (data.settings?.advanced?.autoStart) {
    await startRefreshCycle(data.settings);
  }
});

// Restore state on service worker wake
restoreState();

// ============================================
// Message Handling
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'start':
      startRefreshCycle(message.settings);
      break;
    case 'stop':
      stopRefreshCycle();
      break;
  }
  return true;
});

// ============================================
// State Management
// ============================================

async function restoreState() {
  const data = await chrome.storage.local.get([
    'settings', 'isRunning', 'nextRefreshTime', 'perTabNextRefresh'
  ]);
  
  if (data.isRunning && data.settings) {
    settings = data.settings;
    
    if (settings.tabMode === 'per-tab' && data.perTabNextRefresh) {
      // Restore per-tab timers
      for (const [tabId, nextTime] of Object.entries(data.perTabNextRefresh)) {
        const delay = Math.max(0, nextTime - Date.now());
        scheduleTabRefresh(parseInt(tabId, 10), delay);
      }
    } else if (data.nextRefreshTime) {
      const delay = Math.max(0, data.nextRefreshTime - Date.now());
      if (delay > 0) {
        scheduleGlobalRefresh(delay);
      } else {
        scheduleNextRefresh();
      }
    } else {
      scheduleNextRefresh();
    }
    
    logMessage('Auto-refresh restored after restart');
  }
}

// ============================================
// Refresh Cycle Control
// ============================================

async function startRefreshCycle(newSettings) {
  settings = newSettings;
  stopRefreshCycle(false);
  
  // Reset state
  lastIntervals = [];
  roundRobinIndex = 0;
  
  // Initialize stats if needed
  const data = await chrome.storage.local.get(['stats']);
  if (!data.stats) {
    await chrome.storage.local.set({ stats: { totalRefreshes: 0 } });
  }
  
  if (settings.tabMode === 'per-tab') {
    // Start individual timers for each tab
    for (const tabId of settings.selectedTabs) {
      const interval = settings.perTabIntervals[tabId] || 300000; // Default 5 min
      scheduleTabRefresh(tabId, calculateInterval(interval, interval));
    }
  } else {
    scheduleNextRefresh();
  }
  
  logMessage('Auto-refresh started');
}

function stopRefreshCycle(log = true) {
  // Clear all timeouts
  for (const timeout of Object.values(refreshTimeouts)) {
    clearTimeout(timeout);
  }
  refreshTimeouts = {};
  
  if (log) {
    logMessage('Auto-refresh stopped');
    chrome.storage.local.set({ 
      isRunning: false, 
      nextRefreshTime: null,
      perTabNextRefresh: null
    });
    broadcastMessage({ type: 'status-update', data: { isRunning: false } });
  }
}

// ============================================
// Interval Calculation
// ============================================

function calculateInterval(min, max) {
  let interval;
  
  if (settings.strategy === 'equal') {
    interval = settings.interval;
  } else {
    // Random or human-like: pick random in range
    interval = Math.floor(Math.random() * (max - min + 1)) + min;
  }
  
  // Apply jitter if enabled
  if (settings.advanced?.addJitter) {
    const jitter = interval * 0.1; // +/- 10%
    interval += Math.floor(Math.random() * jitter * 2) - jitter;
  }
  
  // Avoid patterns if enabled
  if (settings.advanced?.avoidPatterns && lastIntervals.length >= 3) {
    // Check if we're creating a pattern
    const avg = lastIntervals.reduce((a, b) => a + b, 0) / lastIntervals.length;
    if (Math.abs(interval - avg) < avg * 0.1) {
      // Too similar, add more variance
      interval += Math.floor(Math.random() * (max - min) * 0.3);
    }
  }
  
  // Track last intervals for pattern avoidance
  lastIntervals.push(interval);
  if (lastIntervals.length > 5) lastIntervals.shift();
  
  return Math.max(1000, interval); // Minimum 1 second
}

// ============================================
// Scheduling
// ============================================

function scheduleNextRefresh() {
  const interval = calculateInterval(
    settings.minInterval || settings.interval,
    settings.maxInterval || settings.interval
  );
  
  scheduleGlobalRefresh(interval);
}

function scheduleGlobalRefresh(delay) {
  const nextRefreshTime = Date.now() + delay;
  
  chrome.storage.local.set({ 
    nextRefreshTime,
    refreshStartTime: Date.now()
  });
  
  refreshTimeouts.global = setTimeout(() => {
    performGlobalRefresh();
  }, delay);
  
  logMessage(`Next refresh in ${formatDuration(delay)}`);
}

function scheduleTabRefresh(tabId, delay) {
  const nextTime = Date.now() + delay;
  
  // Save per-tab next refresh times
  chrome.storage.local.get(['perTabNextRefresh'], (data) => {
    const perTabNextRefresh = data.perTabNextRefresh || {};
    perTabNextRefresh[tabId] = nextTime;
    chrome.storage.local.set({ perTabNextRefresh });
  });
  
  refreshTimeouts[tabId] = setTimeout(() => {
    performTabRefresh(tabId);
  }, delay);
}

// ============================================
// Refresh Execution
// ============================================

async function performGlobalRefresh() {
  // Check quiet hours
  if (isQuietHours()) {
    logMessage('Quiet hours active, skipping refresh');
    scheduleNextRefresh();
    return;
  }
  
  try {
    const tabId = await selectTabToRefresh();
    
    if (tabId) {
      await refreshTab(tabId);
    } else {
      logMessage('No valid tabs to refresh', true);
    }
  } catch (error) {
    logMessage(`Error: ${error.message}`, true);
  }
  
  scheduleNextRefresh();
}

async function performTabRefresh(tabId) {
  // Check quiet hours
  if (isQuietHours()) {
    const interval = settings.perTabIntervals[tabId] || 300000;
    scheduleTabRefresh(tabId, interval);
    return;
  }
  
  try {
    await refreshTab(tabId);
  } catch (error) {
    logMessage(`Error refreshing tab ${tabId}: ${error.message}`, true);
  }
  
  // Schedule next refresh for this tab
  const baseInterval = settings.perTabIntervals[tabId] || 300000;
  const interval = calculateInterval(baseInterval * 0.8, baseInterval * 1.2);
  scheduleTabRefresh(tabId, interval);
}

async function selectTabToRefresh() {
  switch (settings.tabMode) {
    case 'current':
      return settings.currentTabId;
      
    case 'selected':
    case 'all-random':
      return await selectRandomTab();
      
    case 'round-robin':
      return await selectRoundRobinTab();
      
    default:
      return settings.currentTabId;
  }
}

async function selectRandomTab() {
  let candidateTabs;
  
  if (settings.tabMode === 'all-random') {
    candidateTabs = await chrome.tabs.query({});
  } else {
    candidateTabs = await getValidTabs(settings.selectedTabs);
  }
  
  if (candidateTabs.length === 0) return null;
  
  // Check for priority URLs
  if (settings.advanced?.priorityUrls?.length > 0) {
    const priorityTabs = candidateTabs.filter(tab => 
      settings.advanced.priorityUrls.some(pattern => 
        tab.url.toLowerCase().includes(pattern.toLowerCase())
      )
    );
    
    // 70% chance to pick from priority tabs if available
    if (priorityTabs.length > 0 && Math.random() < 0.7) {
      return priorityTabs[Math.floor(Math.random() * priorityTabs.length)].id;
    }
  }
  
  return candidateTabs[Math.floor(Math.random() * candidateTabs.length)].id;
}

async function selectRoundRobinTab() {
  const validTabs = await getValidTabs(settings.selectedTabs);
  
  if (validTabs.length === 0) return null;
  
  const tab = validTabs[roundRobinIndex % validTabs.length];
  roundRobinIndex++;
  
  return tab.id;
}

async function getValidTabs(tabIds) {
  const validTabs = [];
  
  for (const tabId of tabIds) {
    try {
      const tab = await chrome.tabs.get(tabId);
      validTabs.push(tab);
    } catch {
      // Tab no longer exists
    }
  }
  
  return validTabs;
}

// ============================================
// Tab Refresh
// ============================================

async function refreshTab(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    
    // Determine refresh method
    if (settings.advanced?.softRefresh) {
      await softRefreshTab(tabId);
    } else {
      await chrome.tabs.reload(tabId);
    }
    
    // Simulate activity if enabled
    if (settings.advanced?.simulateActivity) {
      setTimeout(() => simulateActivity(tabId), 2000);
    }
    
    // Update stats
    await updateStats();
    
    // Log
    const title = tab.title.length > 35 
      ? tab.title.substring(0, 35) + '...' 
      : tab.title;
    logMessage(`Refreshed: ${title}`);
    
    // Show notification if enabled
    if (settings.advanced?.notifyRefresh) {
      // Note: Would need notifications permission
    }
    
  } catch (error) {
    logMessage(`Failed to refresh tab: ${error.message}`, true);
  }
}

async function softRefreshTab(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // Try soft refresh first
        if (typeof window.location.reload === 'function') {
          window.location.reload();
        }
      }
    });
  } catch {
    // Fall back to hard refresh
    await chrome.tabs.reload(tabId);
  }
}

async function simulateActivity(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // Simulate scroll
        const scrollAmount = Math.floor(Math.random() * 300) + 100;
        window.scrollBy(0, scrollAmount);
        
        // Scroll back after a moment
        setTimeout(() => {
          window.scrollBy(0, -scrollAmount / 2);
        }, 1000 + Math.random() * 2000);
        
        // Simulate mouse movement via a custom event
        const event = new MouseEvent('mousemove', {
          bubbles: true,
          cancelable: true,
          clientX: Math.random() * window.innerWidth,
          clientY: Math.random() * window.innerHeight
        });
        document.dispatchEvent(event);
      }
    });
  } catch {
    // Script injection might fail on some pages
  }
}

// ============================================
// Quiet Hours
// ============================================

function isQuietHours() {
  if (!settings.advanced?.quietHours?.enabled) return false;
  
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  const [startHour, startMin] = settings.advanced.quietHours.start.split(':').map(Number);
  const [endHour, endMin] = settings.advanced.quietHours.end.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  // Handle overnight quiet hours (e.g., 23:00 - 07:00)
  if (startMinutes > endMinutes) {
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }
  
  return currentMinutes >= startMinutes && currentMinutes < endMinutes;
}

// ============================================
// Statistics
// ============================================

async function updateStats() {
  const data = await chrome.storage.local.get(['stats']);
  const stats = data.stats || { totalRefreshes: 0 };
  
  stats.totalRefreshes++;
  stats.lastRefresh = Date.now();
  
  await chrome.storage.local.set({ stats });
  
  broadcastMessage({ type: 'stats-update', data: stats });
}

// ============================================
// Logging
// ============================================

async function logMessage(message, error = false) {
  const log = {
    time: Date.now(),
    message,
    error
  };
  
  const data = await chrome.storage.local.get(['logs']);
  const logs = data.logs || [];
  logs.push(log);
  
  // Keep only last 200 logs
  if (logs.length > 200) {
    logs.splice(0, logs.length - 200);
  }
  
  await chrome.storage.local.set({ logs });
  
  broadcastMessage({ type: 'refresh-log', data: log });
}

// ============================================
// Utilities
// ============================================

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes < 60) {
    return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function broadcastMessage(message) {
  chrome.runtime.sendMessage(message).catch(() => {
    // Popup might be closed
  });
}

// ============================================
// Tab Event Handlers
// ============================================

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (!settings) return;
  
  // Clear timer for removed tab
  if (refreshTimeouts[tabId]) {
    clearTimeout(refreshTimeouts[tabId]);
    delete refreshTimeouts[tabId];
  }
  
  // Handle current tab removal
  if (settings.tabMode === 'current' && settings.currentTabId === tabId) {
    stopRefreshCycle();
    logMessage('Target tab closed, auto-refresh stopped');
    return;
  }
  
  // Handle selected tab removal
  if (settings.selectedTabs?.includes(tabId)) {
    settings.selectedTabs = settings.selectedTabs.filter(id => id !== tabId);
    await chrome.storage.local.set({ settings });
    
    if (settings.selectedTabs.length === 0 && 
        ['selected', 'round-robin', 'per-tab'].includes(settings.tabMode)) {
      stopRefreshCycle();
      logMessage('All selected tabs closed, auto-refresh stopped');
    }
  }
});

// ============================================
// Keep Alive
// ============================================

// Periodic check to ensure service worker stays alive
setInterval(async () => {
  const data = await chrome.storage.local.get(['isRunning']);
  
  if (data.isRunning) {
    // Check if we have active timeouts
    const hasActiveTimeouts = Object.keys(refreshTimeouts).length > 0;
    
    if (!hasActiveTimeouts) {
      await restoreState();
    }
  }
}, 25000);
