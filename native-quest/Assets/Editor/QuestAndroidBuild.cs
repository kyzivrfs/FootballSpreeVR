#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.XR.Management;
using UnityEditor.XR.Management.Metadata;
using UnityEditor.XR.OpenXR.Features;
using UnityEngine;
using UnityEngine.XR.Management;
using UnityEngine.XR.OpenXR;
using UnityEngine.XR.OpenXR.Features.MetaQuestSupport;
using UnityEngine.XR.OpenXR.Features.Interactions;

namespace FootballSpree.NativeQuest.Editor
{
    public static class QuestAndroidBuild
    {
        private const BuildTargetGroup QuestBuildTargetGroup = BuildTargetGroup.Android;
        private const string OpenXRLoaderType = "UnityEngine.XR.OpenXR.OpenXRLoader";

        [MenuItem("Football Spree/Build Meta Quest APK")]
        public static void Build()
        {
            if (!EditorUserBuildSettings.SwitchActiveBuildTarget(QuestBuildTargetGroup, BuildTarget.Android))
                throw new BuildFailedException("Could not switch Unity to the Android build target.");

            ConfigureQuestXR();

            // OpenXR validation reads the serialized global PlayerSettings value.
            // Set the serialized property directly so the value is present before build validation.
            var serializedPlayerSettings = PlayerSettings.GetSerializedObject();
            var inputHandling = serializedPlayerSettings.FindProperty("activeInputHandler");
            if (inputHandling == null)
                throw new BuildFailedException("Unity could not locate the Active Input Handling project setting.");
            inputHandling.intValue = 1; // Input System Package (New)
            serializedPlayerSettings.ApplyModifiedPropertiesWithoutUndo();
            serializedPlayerSettings.Update();
            PlayerSettings.colorSpace = ColorSpace.Linear;

            PlayerSettings.productName = "Football Spree";
            PlayerSettings.applicationIdentifier = "com.footballspree.quest.native";
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel29;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevel32;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
            PlayerSettings.SetScriptingBackend(QuestBuildTargetGroup, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/Scenes/FootballSpree.unity" },
                locationPathName = "Build/FootballSpree-Quest.apk",
                target = BuildTarget.Android,
                options = BuildOptions.None
            });

            if (report.summary.result != BuildResult.Succeeded)
                throw new BuildFailedException("Quest APK build failed: " + report.summary.result);

            Debug.Log("Football Spree Quest APK created at Build/FootballSpree-Quest.apk");
        }

        private static void ConfigureQuestXR()
        {
            var settingsGuids = AssetDatabase.FindAssets("t:XRGeneralSettingsPerBuildTarget");
            XRGeneralSettingsPerBuildTarget perTargetSettings = null;

            if (settingsGuids.Length > 1)
                throw new BuildFailedException("More than one XRGeneralSettingsPerBuildTarget asset exists. Remove the duplicate XR settings asset.");

            if (settingsGuids.Length == 1)
            {
                var settingsPath = AssetDatabase.GUIDToAssetPath(settingsGuids[0]);
                perTargetSettings = AssetDatabase.LoadAssetAtPath<XRGeneralSettingsPerBuildTarget>(settingsPath);
            }
            else
            {
                if (!AssetDatabase.IsValidFolder("Assets/XR"))
                    AssetDatabase.CreateFolder("Assets", "XR");

                perTargetSettings = ScriptableObject.CreateInstance<XRGeneralSettingsPerBuildTarget>();
                AssetDatabase.CreateAsset(perTargetSettings, "Assets/XR/XRGeneralSettingsPerBuildTarget.asset");
            }

            if (perTargetSettings == null)
                throw new BuildFailedException("Could not create or load Unity XR Plug-in Management settings.");

            EditorBuildSettings.AddConfigObject(XRGeneralSettings.k_SettingsKey, perTargetSettings, true);

            if (!perTargetSettings.HasSettingsForBuildTarget(QuestBuildTargetGroup))
                perTargetSettings.CreateDefaultSettingsForBuildTarget(QuestBuildTargetGroup);

            if (!perTargetSettings.HasManagerSettingsForBuildTarget(QuestBuildTargetGroup))
                perTargetSettings.CreateDefaultManagerSettingsForBuildTarget(QuestBuildTargetGroup);

            var generalSettings = perTargetSettings.SettingsForBuildTarget(QuestBuildTargetGroup);
            var managerSettings = perTargetSettings.ManagerSettingsForBuildTarget(QuestBuildTargetGroup);

            if (generalSettings == null || managerSettings == null)
                throw new BuildFailedException("Unity could not initialise the Android XR loader settings.");

            generalSettings.InitManagerOnStart = true;
            managerSettings.automaticLoading = true;
            managerSettings.automaticRunning = true;

            if (!XRPackageMetadataStore.IsLoaderAssigned(OpenXRLoaderType, QuestBuildTargetGroup))
            {
                if (!XRPackageMetadataStore.AssignLoader(managerSettings, OpenXRLoaderType, QuestBuildTargetGroup))
                    throw new BuildFailedException("Unity could not assign the OpenXR loader to Android.");
            }

            // This creates and registers the OpenXR Package Settings asset if the project
            // has never been opened in the Unity Editor, then discovers the available features.
            FeatureHelpers.RefreshFeatures(QuestBuildTargetGroup);

            var openXrSettings = OpenXRSettings.GetSettingsForBuildTargetGroup(QuestBuildTargetGroup);
            if (openXrSettings == null)
                throw new BuildFailedException("Unity could not create Android OpenXR settings.");

            var metaQuestFeature = openXrSettings.GetFeature<MetaQuestFeature>();
            if (metaQuestFeature == null)
                throw new BuildFailedException("The Meta Quest OpenXR feature was not found in the installed OpenXR package.");

            var touchControllerProfile = openXrSettings.GetFeature<OculusTouchControllerProfile>();
            if (touchControllerProfile == null)
                throw new BuildFailedException("The Oculus Touch Controller interaction profile was not found.");

            metaQuestFeature.enabled = true;
            touchControllerProfile.enabled = true;

            EditorUtility.SetDirty(perTargetSettings);
            EditorUtility.SetDirty(generalSettings);
            EditorUtility.SetDirty(managerSettings);
            EditorUtility.SetDirty(openXrSettings);
            EditorUtility.SetDirty(metaQuestFeature);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
        }
    }
}
#endif
