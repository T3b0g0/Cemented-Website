# Cemented Flutter port

Minimal Flutter scaffold that displays products from the existing web project.

Quick start:

1. Ensure Flutter SDK is installed and Android toolchain is ready.
2. From this folder run:

```bash
flutter pub get
flutter run -d android
```

Notes:
- `assets/products.json` is included. If you want product images in the app, copy `public/assets/products` from the web project into `cemented_flutter/assets/images/products` and uncomment the assets line in `pubspec.yaml`.
- This is a minimal port to get a native Android build started; you'll want to implement image loading, cart state, navigation, and polish.
