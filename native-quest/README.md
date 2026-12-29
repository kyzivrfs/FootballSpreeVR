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

## Build an APK with GitHub Actions
1. In the repository, open **Settings → Secrets and variables → Actions → New repository secret**.
2. Name the secret `UNITY_LICENSE` and paste the contents of your Unity `.ulf` licence file into its value. Do not paste the licence into a chat, commit it to the repository, or make it public.
3. Open **Actions → Build native Meta Quest APK → Run workflow** and select the `native-quest-port` branch.
4. If the build succeeds, open that workflow run and download the `FootballSpree-Native-Quest-APK` artifact.

The workflow is at `.github/workflows/build-native-quest-apk.yml`. It builds the Unity project under `native-quest` for Android ARM64 using the editor version listed in `ProjectVersion.txt`.

## Current limitation
The workflow automates compilation; it does not finish or validate the game. The native port is still a starter scaffold, and the Android OpenXR/Meta Quest feature settings and missing gameplay systems still need completing. A successful APK build would not by itself mean the game is ready to play. The original GLB source files also still need to be integrated and the result tested on a Quest headset.
