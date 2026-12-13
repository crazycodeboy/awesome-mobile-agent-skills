# Mobile Emulator & Simulator Command Recipes

## Android (`adb`)
```bash
# List connected devices/emulators
adb devices -l

# Clear logcat, launch app, wait 3s, capture screenshot & errors
adb logcat -c
adb shell am start -n com.example.app/.MainActivity
sleep 3
adb exec-out screencap -p > screen_android.png
adb logcat -d -b crash

# Test deep link (App Links)
adb shell am start -W -a android.intent.action.VIEW -d "https://example.com/item/42" com.example.app
```

## iOS Simulator (`xcrun simctl` on macOS)
```bash
# Check booted simulator
xcrun simctl list devices booted

# Install & launch
xcrun simctl install booted build/Runner.app
xcrun simctl launch booted com.example.app

# Capture screenshot & toggle Dark Mode
xcrun simctl ui booted appearance dark
xcrun simctl io booted screenshot screen_ios_dark.png

# Test Universal Link
xcrun simctl openurl booted "https://example.com/item/42"
```

## E2E Flow Smoke Test (Maestro)
```yaml
appId: com.example.app
---
- launchApp
- assertVisible: "Home"
- takeScreenshot: home_smoke
```
