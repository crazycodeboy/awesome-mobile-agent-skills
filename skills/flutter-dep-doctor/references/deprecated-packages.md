# Flutter Deprecated Packages & Migration Traps Reference

Use this matrix alongside `scripts/pubcheck.mjs` when modernizing Flutter 2.x / early 3.x apps.

| Legacy Package | Modern Replacement | Breaking Changes & Verification Focus |
| :--- | :--- | :--- |
| `connectivity` | `connectivity_plus` | v6+ returns `List<ConnectivityResult>` instead of a single enum. Never treat Wi-Fi connection as internet reachability without checking request timeouts. |
| `moor` / `moor_generator` | `drift` / `drift_dev` | Replace `FlutterQueryExecutor` with `NativeDatabase.createInBackground`. Test opening a copy of an existing SQLite DB before shipping. |
| `flutter_markdown` | `flutter_markdown_plus` | Official `flutter_markdown` was discontinued; verify table wrapping, custom syntax builders, and `onTapLink`. |
| `uni_links` | `app_links` | Update Android intent-filters (`autoVerify="true"`) and iOS Associated Domains; test both cold-start and warm-start links. |
| `firebase_dynamic_links` | `app_links` + Universal/App Links | Firebase Dynamic Links is shut down; host `apple-app-site-association` and `assetlinks.json` directly on your domain. |
| `package_info` / `device_info` / `share` | `*_plus` (Flutter Community Plus) | For `share_plus`, always pass `sharePositionOrigin` on iPadOS to avoid runtime assertion crashes. |
| `pedantic` / `effective_dart` | `flutter_lints` | Replace `include:` line in `analysis_options.yaml` and run `dart fix --apply` selectively. |
| `js` / `dart:html` | `package:web` + `dart:js_interop` | Required for Dart 3 Web WASM builds. |
| `flutter_webview_plugin` | `webview_flutter` (v4+) | Controller-based API replaces legacy singleton overlay; verify cookie clearing and navigation delegates. |
