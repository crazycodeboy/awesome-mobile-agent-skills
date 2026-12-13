---
name: flutter-ui-native-polish
description: >
  Eliminates generic AI-looking Flutter UIs by enforcing iOS Cupertino vs Android Material 3
  adaptive navigation, haptics, typography scaling, SafeArea/edge-to-edge insets, dark mode
  surface hierarchy, and responsive layout verification. Use when building or polishing
  user-facing Flutter screens.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: flutter
---

# Flutter Native-Feel UI Polish

Stops AI-generated Flutter apps from looking like generic purple Material templates with clipped text, broken bottom bars, and unnatural scrolling physics.

## Core Design Principles

1. **Adapt platform ergonomics, not just widgets**:
   - Use `Switch.adaptive`, `CircularProgressIndicator.adaptive`, `AlertDialog.adaptive`, and platform-appropriate back gestures (iOS edge-swipe `CupertinoPageRoute` vs Android predictive back).
   - Respect `ScrollBehavior`: Bouncing physics on iOS, clamping/stretch overscroll on Android—never hardcode one globally unless intentional.
2. **Enforce real visual hierarchy (ColorScheme, never raw colors)**:
   - Use Material 3 `ColorScheme.fromSeed` with explicit `surface`, `surfaceContainerLow`, `surfaceContainerHigh`, and `outlineVariant` tokens for both light and dark themes.
   - Avoid hardcoded `Colors.black` / `Colors.white` / `Colors.grey[300]` that break dark mode contrast.
3. **Edge-to-Edge & SafeArea Hygiene**:
   - Configure `SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge)` with transparent system bars and proper `AnnotatedRegion<SystemUiOverlayStyle>`.
   - Apply `SafeArea` inside scrollable footers/bottom sheets (`bottom: true`), never blindly wrapping the entire `Scaffold` so backgrounds bleed cleanly behind status bars and home indicators.
4. **Typography, Overflow & Accessibility Guardrails**:
   - Never hardcode fixed container heights around text (`height: 48` on a multi-line card breaks at 1.3x–2.0x system font scale).
   - Guard row children with `Expanded` / `Flexible` + `maxLines` + `TextOverflow.ellipsis`.
   - Maintain minimum `48x48dp` (`kMinInteractiveDimension`) touch targets and meaningful `Semantics` labels on icon-only buttons.
5. **Tactile Micro-Interactions**:
   - Add subtle `HapticFeedback.selectionClick()` / `lightImpact()` on toggle switches, segmented controls, and destructive confirmations.
   - Keep state transitions calm (`180ms–260ms`, `Curves.easeOutCubic`), avoiding gratuitous bounce animations.

## Verification Checklist

See `references/platform-ui-checklist.md`. Before completing a UI screen:
- Verify layout at narrow phone (`360x800`), notched iPhone (`393x852`), and landscape/tablet widths.
- Test `MediaQuery.textScalerOf(context)` at `1.3x` and `1.6x` without `RenderFlex overflowed` errors.
- Toggle system Dark Mode and verify text contrast >= 4.5:1.
- Run widget tests covering empty, loading, error, and populated states.
