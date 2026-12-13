# Flutter Platform UI Polish Checklist

## iOS vs Android Ergonomics
- [ ] Bottom navigation respects home indicator (`SafeArea(top: false)` or `NavigationBar` default padding).
- [ ] Modals/sheets use rounded top corners, drag handle, and `isScrollControlled: true` + `viewInsets.bottom` padding when containing `TextField`s.
- [ ] Pull-to-refresh uses `RefreshIndicator.adaptive`.
- [ ] Destructive actions confirm with red semantic color (`colorScheme.error`) and non-destructive default focus.

## Dark Mode & Contrast
- [ ] Zero raw `Colors.black` / `Colors.white` in card backgrounds or body text.
- [ ] Elevation in dark mode relies on surface tint/tonal steps (`surfaceContainer*`), not heavy drop shadows.
- [ ] Status bar icon brightness switches cleanly between light and dark themes.

## Overflow & Dynamic Type
- [ ] Tested with `TextScaler.linear(1.5)` — zero `RenderFlex overflowed` warnings.
- [ ] Long localized strings (German/Chinese/Japanese) wrap or truncate cleanly without clipping buttons.
- [ ] Keyboard appearance never obscures the primary submit CTA.
