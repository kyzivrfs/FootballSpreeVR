# Football Spree VR — Quest APK

This Android project builds a small Quest launcher APK. When opened on a headset, it hands the hosted Football Spree WebXR game to the headset's browser, where the latest hosted game opens, including the new stadium loading screen and the Enter VR step required by the Quest browser.

**Important:** this is a browser-launcher APK, not a self-contained native VR port. It deliberately does not use Android WebView, because an ordinary WebView is not a safe assumption for immersive WebXR support. The headset browser and its WebXR runtime remain responsible for VR.

## Build

The GitHub Actions workflow named **Build Quest APK** builds a debug APK on every push that changes the Android project, and can also be started manually from the Actions tab.

The output is named FootballSpree-Quest-debug.apk and is uploaded as a workflow artifact. Debug APKs are for testing, not a signed Store release.

## Store release

A Meta Horizon Store submission needs a separately validated distribution approach, required app metadata, signing, and Meta review. Do not treat this debug launcher APK as Store-ready.
