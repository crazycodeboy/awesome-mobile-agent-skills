---
name: flutter-perf-jank-audit
description: >
  Diagnoses and fixes Flutter 60/120fps jank, excessive widget rebuilds, image memory OOMs,
  shrinkWrap ListView traps, synchronous I/O on the UI isolate, and APK/IPA size bloat.
  Includes scripts/audit-dart-perf.mjs to statically scan lib/**/*.dart before profiling.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: flutter
---

# Flutter Performance & Jank Audit

Finds concrete frame-drop and memory-bloat causes in Dart code before reaching for speculative micro-optimizations.

## Step 1: Run Static Dart Performance Scanner

Run the static scanner in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/audit-dart-perf.mjs`, or `skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/audit-dart-perf.mjs path/to/flutter-project
```

The scanner flags high-signal anti-patterns across `lib/**/*.dart`:
1. **`shrinkWrap: true` on `ListView` / `GridView`**: forces eager layout of every child, destroying viewport recycling on long lists. Replace with `CustomScrollView` + `SliverList.builder` / `SliverGrid.builder`.
2. **Synchronous file I/O (`readAsStringSync`, `writeAsBytesSync`, `existsSync`, etc.) in UI code**: blocks the UI isolate and drops frames. Move to async APIs or `Isolate.run()`.
3. **`Image.network` / `NetworkImage` without `cacheWidth` / `cacheHeight`**: decoding 4000px remote images for 120px thumbnails blows up raster cache memory and causes iOS Jetsam OOM kills.
4. **Heavy `Opacity` widgets in lists/animations**: `Opacity` triggers offscreen `saveLayer` allocations. Prefer `AnimatedOpacity`, `FadeTransition`, or `color.withValues(alpha: ...)` for single shapes/text.
5. **Unbounded `setState` / `Future` creation inside `build()`**: triggers infinite rebuild loops or refires network calls on every frame.

## Step 2: Profile in Profile Mode Only

> Never measure Flutter performance in Debug mode (JIT + asserts distort frame timings by 5x–10x).

```bash
flutter run --profile
```

Inspect in Flutter DevTools:
- **UI thread > 8ms (120Hz) or > 16ms (60Hz)**: Look for broad `ChangeNotifier`/`Riverpod` rebuild scopes; split watchers with `.select(...)` and mark leaf subtrees `const`.
- **Raster thread spikes**: Check `ClipRRect` / `BackdropFilter` / `Opacity` inside scrolling items; isolate complex animated subtrees with `RepaintBoundary` only where profiling confirms overdraw.
- **Cold start latency**: Defer non-critical SDK init (analytics, crash reporting, remote config) until after `WidgetsBinding.instance.addPostFrameCallback`.

## Step 3: App Size Regression Check

```bash
flutter build apk --release --target-platform android-arm64 --analyze-size
```

Check for unstripped debug symbols (`--split-debug-info`), oversized uncompressed PNGs (convert to WebP/AVIF or vector SVG), and unused fonts.
