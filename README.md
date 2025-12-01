# Lorenzo's Auto Refresh - Final Boss Edition

A Chrome extension for advanced auto-refresh with random intervals, per-tab configurations, and anti-detection patterns. Designed specifically for staying online 24/7 on platforms.

## Features

### Refresh Strategies

- **Random Intervals**: Unpredictable timing between refreshes (e.g., 1-20 minutes) to avoid detection patterns
- **Equal Intervals**: Consistent refresh timing for predictable behavior
- **Human-Like Pattern**: Base interval with configurable variance percentage for natural-looking activity

### Tab Management

- **Current Tab Only**: Refresh only the active tab when started
- **Selected Tabs (Random)**: Randomly pick from selected tabs each refresh cycle
- **All Tabs (Random)**: Randomly refresh any open tab
- **Round-Robin**: Cycle through selected tabs in order
- **Per-Tab Custom Intervals**: Set different refresh intervals for each tab individually

### Anti-Detection Features

- **Random Jitter**: Adds +/- 10% variance to intervals
- **Pattern Avoidance**: Prevents repetitive interval patterns
- **Activity Simulation**: Scrolls and simulates mouse movement after refresh
- **Soft Refresh**: Uses JavaScript reload when possible (less detectable)

### Additional Features

- **Quiet Hours**: Pause refreshing during specified hours (e.g., 11 PM - 7 AM)
- **Auto-Start**: Automatically begin refreshing when browser launches
- **Persistence**: Resume after browser restart
- **Priority URLs**: Tabs matching patterns (e.g., fiverr.com) get higher refresh priority
- **Activity Logging**: Track all refresh activity with timestamps
- **Statistics**: Monitor total refreshes and session duration
- **Import/Export**: Backup and restore settings

## Installation

### From Source (Developer Mode)

1. **Clone or download this repository**
   ```bash
   git clone https://github.com/KimutaiLawrence/lorenzos-autorefresh-final-boss.git
   cd lorenzos-autorefresh-final-boss
   ```

2. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/` in the address bar
   - Or go to: Menu (three dots) → Extensions → Manage Extensions

3. **Enable Developer Mode**
   - Toggle the **Developer mode** switch in the top-right corner of the extensions page

4. **Load the Extension**
   - Click the **Load unpacked** button
   - Navigate to and select the `lorenzos-autorefresh-final-boss` folder (the folder containing `manifest.json`)
   - Click **Select Folder**

5. **Verify Installation**
   - The extension should now appear in your extensions list
   - You should see the extension icon in your Chrome toolbar

### Testing the Extension

1. **Open the Extension Popup**
   - Click the extension icon in your Chrome toolbar
   - The popup should open showing the main interface

2. **Test Basic Functionality**
   - Navigate to any website (e.g., `https://www.google.com`)
   - Open the extension popup
   - Go to the **Main** tab
   - Select a refresh strategy (e.g., "Random Intervals")
   - Set minimum to 1 minute, maximum to 2 minutes for quick testing
   - Click **Start Refreshing**
   - The page should refresh automatically within the set interval

3. **Test Tab Selection**
   - Open multiple tabs
   - Go to the **Tabs** section in the extension
   - Select multiple tabs
   - Choose "Selected tabs (random pick)" mode
   - Start refreshing and verify different tabs refresh randomly

4. **Check Logs**
   - Go to the **Logs** tab
   - Verify that refresh activities are being logged
   - Check timestamps and messages

5. **Stop Refreshing**
   - Click **Stop Refreshing** button
   - Verify that automatic refreshing stops

### Troubleshooting

- **Extension not loading**: Make sure you selected the correct folder (the one containing `manifest.json`)
- **Permissions error**: The extension requires permissions to access tabs. Click "Allow" when prompted
- **Extension icon not visible**: Click the puzzle piece icon in Chrome toolbar and pin the extension
- **Refreshing not working**: Check that the target tab is still open and accessible

### Building

No build step required - this is a vanilla JavaScript extension that works directly from source.

## Usage

### Basic Setup for Fiverr

1. Open your Fiverr seller dashboard tabs
2. Click the extension icon
3. Select **Random Intervals** strategy
4. Set minimum to **1 minute**, maximum to **20 minutes**
5. Go to the **Tabs** section
6. Select **Selected tabs (random pick)**
7. Check the Fiverr tabs you want to keep active
8. Enable **Add random jitter** and **Avoid repetitive patterns** in Advanced
9. Click **Start Refreshing**

### Recommended Settings for Staying Online

```
Strategy: Random Intervals
Min: 1-2 minutes
Max: 15-30 minutes
Tab Mode: Selected tabs (random)
Jitter: Enabled
Pattern Avoidance: Enabled
Activity Simulation: Enabled (optional)
```

### Per-Tab Configuration

For different refresh rates per tab:
1. Go to **Tabs** section
2. Select **Per-tab custom intervals**
3. Check the tabs you want
4. Configure individual intervals for each tab

## File Structure

```
lorenzos-autorefresh-final-boss/
├── manifest.json       # Extension manifest (MV3)
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic and state management
├── styles.css          # UI styles
├── background.js       # Service worker for refresh logic
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## TODO: Future Improvements

### High Priority

- [ ] **Session Persistence**: Store session data in cloud sync storage for cross-device support
- [ ] **Fiverr-Specific Detection**: Monitor for "Are you still there?" popups and auto-dismiss
- [ ] **Click Simulation**: Randomly click on page elements to simulate real user activity
- [ ] **Keyboard Simulation**: Simulate keyboard activity (tab, arrow keys)
- [ ] **Browser Notification Alerts**: Alert when refresh fails or tab closes
- [ ] **Multiple Profiles**: Save different settings configurations for different use cases

### Medium Priority

- [ ] **Smart Scheduling**: Increase refresh frequency during peak hours (based on timezone)
- [ ] **Idle Detection**: Only refresh when system is idle to avoid interference
- [ ] **Network Monitor**: Pause refreshing when offline, resume when back online
- [ ] **Tab Health Check**: Verify tabs are still logged in after refresh
- [ ] **Response Time Logging**: Track page load times to detect issues
- [ ] **Fiverr Online Status Monitor**: Check if Fiverr shows you as online
- [ ] **Automatic Login Recovery**: Detect logout and alert user

### Low Priority / Nice to Have

- [ ] **Dashboard/Stats Page**: Full page with charts and detailed analytics
- [ ] **Webhook Integration**: Send refresh events to external services
- [ ] **Discord/Telegram Bot**: Notify via messaging apps
- [ ] **Mobile Companion App**: Monitor status from phone
- [ ] **A/B Testing**: Test different interval strategies
- [ ] **Machine Learning**: Learn optimal refresh patterns from usage
- [ ] **Multi-Browser Sync**: Coordinate across Chrome instances
- [ ] **Screenshot Capture**: Take screenshots on each refresh for debugging
- [ ] **Page Change Detection**: Alert when page content changes significantly

### Fiverr-Specific Features

- [ ] **Inbox Monitor**: Check for new messages and alert
- [ ] **Order Notification**: Alert when new orders come in
- [ ] **Response Time Tracker**: Monitor your average response time
- [ ] **Gig Impression Tracker**: Log impressions/clicks over time
- [ ] **Competition Monitor**: Track competitor online status
- [ ] **Auto-Response Draft**: Prepare quick responses for common inquiries
- [ ] **Availability Scheduler**: Auto-enable/disable based on your schedule

### Technical Improvements

- [ ] **Unit Tests**: Add Jest tests for core logic
- [ ] **TypeScript Migration**: Convert to TypeScript for better maintainability
- [ ] **Webpack Build**: Bundle and minify for production
- [ ] **Firefox Support**: Port to Firefox using WebExtensions API
- [ ] **Edge Support**: Verify Edge compatibility
- [ ] **Memory Optimization**: Reduce memory footprint for long sessions
- [ ] **Error Recovery**: Better handling of network errors and edge cases

## Privacy

This extension:
- Does NOT collect any personal data
- Does NOT send any data to external servers
- Stores all settings locally in Chrome storage
- Only accesses tabs you explicitly select

## Contributing

Feel free to fork and submit pull requests. Please follow the existing code style.

## License

MIT License - Use freely, modify as needed.

## Disclaimer

This extension is designed to help maintain online presence. Use responsibly and in accordance with the terms of service of any platforms you use it with. The author is not responsible for any consequences of using this extension.

---

**Built by Lorenzo for the grind. Stay online, stay winning.**
