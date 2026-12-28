# Football Spree — Native Meta Quest port

This folder starts the native Unity/OpenXR port on a separate branch. It does **not** replace the current WebXR game.

## What this first port includes
- Unity Android project scaffold targeting Meta Quest.
- OpenXR loader startup at app launch (no browser and no WebXR Enter VR screen).
- Runtime-generated training pitch, stadium shell, goal frames and visible net grid.
- Tracked head and Touch controllers; each controller drives a first-person boot/foot proxy.
- Per-foot floor calibration and velocity-based ball contact.
- Importer for the existing embedded FSP2 player/keeper meshes.

## Current status
This is a foundation, not a finished port. The existing JavaScript game has not yet been fully translated into Unity. Stadium art, the complete menu/map flow, keeper AI, match/training systems, haptics and the user's original GLB source files still need integration and on-headset testing. The embedded FSP2 player and keeper mesh data are copied into StreamingAssets for conversion at runtime.

## Open in Unity
1. Install Unity **2022.3 LTS** with Android Build Support, Android SDK/NDK tools and OpenJDK.
2. Open this `native-quest` folder as a Unity project.
3. Let Unity resolve packages. In **Project Settings → XR Plug-in Management → Android**, enable **OpenXR**. In OpenXR Features, enable the **Meta Quest Support** feature and **Oculus Touch Controller Profile**.
4. Set Android as the active build platform. Set package ID to `com.footballspree.quest.native`.
5. Add `Assets/Scenes/FootballSpree.unity` to Build Profiles/Build Settings if it is not already present.
6. Build an Android APK and install it on a Quest headset.

OpenXR is started by the game at launch after the Android OpenXR loader is configured. Quest may still show its normal OS launch/permission UI; the game itself does not open a browser or require a WebXR button.

## Why there is no APK attached yet
A Unity Android build needs the Unity Editor and Android build modules, plus an authorized Unity license on the build machine. GitHub Actions cannot produce a valid APK until those are configured. This repo scaffold does not pretend that a successful APK has been built or tested.
