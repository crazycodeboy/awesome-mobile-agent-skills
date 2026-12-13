# React Native Bridge Safety Patterns

## 1. Android Promise One-Shot Guard (Kotlin)
```kotlin
private val settled = AtomicBoolean(false)

private fun safeResolve(promise: Promise, value: Any?) {
  if (settled.compareAndSet(false, true)) {
    promise.resolve(value)
  }
}

private fun safeReject(promise: Promise, code: String, message: String) {
  if (settled.compareAndSet(false, true)) {
    promise.reject(code, message)
  }
}
```

## 2. Safe Activity Lookup (Android)
- Always guard `currentActivity` for null before launching intents or dialogs.
- Check `activity.isFinishing || activity.isDestroyed` before showing/dismissing dialogs (including legacy splash dialogs).

## 3. iOS Main-Queue & Notification Cleanup (Swift)
- Dispatch all `UIApplication` / `UIWindow` / `UIViewController` mutations onto `DispatchQueue.main`.
- Remove `NotificationCenter` observers and KVO listeners in `deinit` / `invalidate()`.
