---
name: mobile-device-test-harness
description: >
  Closes the AI coding agent feedback loop on Android emulators and iOS simulators: build,
  install, launch, capture deterministic screenshots and crash logs (adb / xcrun simctl /
  Maestro / Flutter test), visually inspect rendered pixels, and verify fixes. Use whenever
  making UI, startup, deep-link, or crash-fix changes on mobile.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: cross-platform
---

# Mobile Device Test Harness

Prevents "it compiles so it must work" bugs by forcing a deterministic build → launch → screenshot → log-audit loop on a real emulator or simulator.

## The 5-Step Agent Verification Loop

1. **Discover available targets first**:
   - Android: `adb devices -l`
   - iOS (macOS): `xcrun simctl list devices booted`
   - Never assume a device is booted; fail gracefully and tell the user if no emulator/simulator is running.
2. **Clear logs BEFORE launching** so crash traces belong only to the current run:
   - Android: `adb logcat -c`
3. **Install & launch cleanly**:
   - Capture cold-start behavior and verify no immediate ANR, RedBox, or fatal exception occurs within 5 seconds.
4. **Capture visual + log evidence**:
   - Android screenshot: `adb exec-out screencap -p > /tmp/screen.png`
   - iOS screenshot: `xcrun simctl io booted screenshot /tmp/screen.png`
   - Android crash tail: `adb logcat -d -b crash` and `adb logcat -d *:E | tail -n 80`
5. **Inspect pixels + assert zero fatal logs**:
   - Read the captured PNG screenshot to verify layout alignment, contrast, safe areas, text clipping, and dark mode.
   - Check logs for `FATAL EXCEPTION`, `Unhandled Exception`, `Invariant Violation`, or `EXC_BAD_ACCESS`.

## Safety & Trust Boundaries

- **Never wipe user data or uninstall unrelated packages**; operate only on the project's explicitly configured debug application ID / bundle ID.
- **Never run destructive `adb shell rm` or factory resets**.
- Keep all command recipes deterministic (see `references/device-commands.md`).
