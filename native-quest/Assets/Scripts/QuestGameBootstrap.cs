using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR;
using UnityEngine.XR.Management;
using UnityEngine.Networking;

namespace FootballSpree.NativeQuest
{
    public sealed class QuestGameBootstrap : MonoBehaviour
    {
        private readonly List<XRNodeState> _nodes = new List<XRNodeState>();
        private InputDevice _left, _right;
        private Transform _head;
        private Transform _rig;
        private Transform _leftFoot, _rightFoot;
        private Rigidbody _ballBody;
        private Collider _ballCollider;
        private Vector3 _leftPrevious, _rightPrevious;
        private bool _leftReady, _rightReady;
        private float _leftFloor, _rightFloor;
        private float _leftKickCooldown, _rightKickCooldown;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void CreateAtLaunch()
        {
            if (FindObjectOfType<QuestGameBootstrap>() != null) return;
            var root = new GameObject("Football Spree Native Runtime");
            root.AddComponent<QuestGameBootstrap>();
        }

        private void Awake()
        {
            Application.targetFrameRate = 90;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            StartOpenXR();
            BuildWorld();
            FindDevices();
        }

        private void StartOpenXR()
        {
            var manager = XRGeneralSettings.Instance != null ? XRGeneralSettings.Instance.Manager : null;
            if (manager == null) return;
            if (manager.activeLoader == null) manager.InitializeLoaderSync();
            if (manager.activeLoader != null) manager.StartSubsystems();
            else Debug.LogError("OpenXR did not start. Enable OpenXR for Android in XR Plug-in Management.");
        }

        private void BuildWorld()
        {
            RenderSettings.ambientLight = new Color(.58f, .65f, .72f);
            var sun = new GameObject("Stadium Lighting").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.intensity = 1.15f;
            sun.transform.rotation = Quaternion.Euler(48f, -28f, 0f);

            var floor = GameObject.CreatePrimitive(PrimitiveType.Plane);
            floor.name = "Training Pitch";
            floor.transform.localScale = new Vector3(4.2f, 1f, 6.2f);
            floor.GetComponent<Renderer>().material = MakeMaterial(new Color(.08f, .34f, .13f));

            BuildPitchMarkings();
            BuildGoal(new Vector3(0f, 0f, -26f));
            BuildGoal(new Vector3(0f, 0f, 26f));
            BuildStands();

            var rig = new GameObject("XR Player Rig");
            _rig = rig.transform;
            _head = new GameObject("Tracked Head").transform;
            _head.SetParent(rig.transform, false);
            var camera = _head.gameObject.AddComponent<Camera>();
            camera.nearClipPlane = .04f;
            camera.fieldOfView = 78f;
            camera.tag = "MainCamera";
            _head.localPosition = new Vector3(0f, 1.65f, 7f);

            _leftFoot = CreateFoot("Left Controller Foot");
            _rightFoot = CreateFoot("Right Controller Foot");

            var ball = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            ball.name = "Football";
            ball.transform.position = new Vector3(0f, .105f, -1.15f);
            ball.transform.localScale = Vector3.one * .21f;
            ball.GetComponent<Renderer>().material = MakeMaterial(Color.white);
            _ballCollider = ball.GetComponent<Collider>();
            _ballCollider.material = new PhysicMaterial("Football Bounce") { bounciness = .48f, dynamicFriction = .48f, staticFriction = .55f, frictionCombine = PhysicMaterialCombine.Average, bounceCombine = PhysicMaterialCombine.Maximum };
            _ballBody = ball.AddComponent<Rigidbody>();
            _ballBody.mass = .43f;
            _ballBody.drag = .035f;
            _ballBody.angularDrag = .06f;
            _ballBody.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;
            _ballBody.interpolation = RigidbodyInterpolation.Interpolate;

            StartCoroutine(LoadEmbeddedModels());
        }

        private void BuildPitchMarkings()
        {
            var white = MakeMaterial(new Color(.92f, .95f, .88f));
            AddLine(new Vector3(-18f, .012f, -27f), new Vector3(18f, .012f, -27f), .075f, white);
            AddLine(new Vector3(-18f, .012f, 27f), new Vector3(18f, .012f, 27f), .075f, white);
            AddLine(new Vector3(-18f, .012f, -27f), new Vector3(-18f, .012f, 27f), .075f, white);
            AddLine(new Vector3(18f, .012f, -27f), new Vector3(18f, .012f, 27f), .075f, white);
            AddLine(new Vector3(-18f, .012f, 0f), new Vector3(18f, .012f, 0f), .075f, white);
            var circle = new GameObject("Centre Circle").AddComponent<LineRenderer>();
            circle.positionCount = 65;
            circle.useWorldSpace = true;
            circle.startWidth = circle.endWidth = .065f;
            circle.material = white;
            for (int i = 0; i < 65; i++)
            {
                float angle = i / 64f * Mathf.PI * 2f;
                circle.SetPosition(i, new Vector3(Mathf.Cos(angle) * 6f, .02f, Mathf.Sin(angle) * 6f));
            }
        }

        private void BuildGoal(Vector3 origin)
        {
            var root = new GameObject("Full Net Goal");
            root.transform.position = origin;
            var postMat = MakeMaterial(Color.white);
            AddPost(root.transform, new Vector3(-3.7f, 1.22f, 0f), postMat);
            AddPost(root.transform, new Vector3(3.7f, 1.22f, 0f), postMat);
            var bar = GameObject.CreatePrimitive(PrimitiveType.Cube);
            bar.transform.SetParent(root.transform, false);
            bar.transform.localPosition = new Vector3(0f, 2.45f, 0f);
            bar.transform.localScale = new Vector3(7.5f, .15f, .15f);
            bar.GetComponent<Renderer>().material = postMat;

            var netMat = MakeMaterial(new Color(.85f, .91f, .96f));
            netMat.SetFloat("_Mode", 3f);
            netMat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            netMat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            netMat.SetInt("_ZWrite", 0);
            netMat.EnableKeyword("_ALPHABLEND_ON");
            netMat.renderQueue = 3000;
            var lines = new GameObject("Visible Goal Net").AddComponent<LineRenderer>();
            lines.transform.SetParent(root.transform, false);
            lines.useWorldSpace = false;
            lines.positionCount = 0;
            lines.startWidth = lines.endWidth = .012f;
            lines.material = netMat;
            var points = new List<Vector3>();
            float back = origin.z < 0f ? -.86f : .86f;
            for (int i = 0; i <= 30; i++)
            {
                float x = -3.7f + 7.4f * i / 30f;
                points.Add(new Vector3(x, 0f, back)); points.Add(new Vector3(x, 2.4f, back));
                points.Add(new Vector3(x, 2.4f, 0f)); points.Add(new Vector3(x, 2.4f, back));
            }
            for (int i = 0; i <= 10; i++)
            {
                float y = 2.4f * i / 10f;
                points.Add(new Vector3(-3.7f, y, back)); points.Add(new Vector3(3.7f, y, back));
                points.Add(new Vector3(-3.7f, y, 0f)); points.Add(new Vector3(-3.7f, y, back));
                points.Add(new Vector3(3.7f, y, 0f)); points.Add(new Vector3(3.7f, y, back));
            }
            lines.positionCount = points.Count;
            lines.SetPositions(points.ToArray());
        }

        private void BuildStands()
        {
            var standMat = MakeMaterial(new Color(.025f, .09f, .2f));
            for (int side = -1; side <= 1; side += 2)
            {
                var stand = GameObject.CreatePrimitive(PrimitiveType.Cube);
                stand.name = "Stadium Stand";
                stand.transform.position = new Vector3(0f, 4.5f, side * 34f);
                stand.transform.localScale = new Vector3(52f, 9f, 4f);
                stand.GetComponent<Renderer>().material = standMat;
            }
        }

        private Transform CreateFoot(string label)
        {
            var foot = GameObject.CreatePrimitive(PrimitiveType.Cube);
            foot.name = label;
            foot.transform.localScale = new Vector3(.14f, .09f, .27f);
            foot.GetComponent<Renderer>().material = MakeMaterial(new Color(.04f, .055f, .075f));
            foot.GetComponent<Renderer>().enabled = false;
            return foot.transform;
        }

        private void AddPost(Transform parent, Vector3 position, Material material)
        {
            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.transform.SetParent(parent, false);
            post.transform.localPosition = position;
            post.transform.localScale = new Vector3(.09f, 1.22f, .09f);
            post.GetComponent<Renderer>().material = material;
        }

        private void AddLine(Vector3 a, Vector3 b, float width, Material material)
        {
            var line = new GameObject("Pitch Line").AddComponent<LineRenderer>();
            line.positionCount = 2; line.SetPosition(0, a); line.SetPosition(1, b);
            line.startWidth = line.endWidth = width; line.material = material; line.useWorldSpace = true;
        }

        private Material MakeMaterial(Color color)
        {
            var shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null) shader = Shader.Find("Standard");
            return new Material(shader) { color = color };
        }

        private IEnumerator LoadEmbeddedModels()
        {
            string keeperData = null;
            yield return LoadPackedText("model-keeper-data.js", value => keeperData = value);
            if (!string.IsNullOrEmpty(keeperData))
            {
                var keeperMatch = System.Text.RegularExpressions.Regex.Match(keeperData, @"=\s*""([^""]+)""");
                if (keeperMatch.Success)
                {
                    var keeper = Fsp2ModelLoader.Decode(keeperMatch.Groups[1].Value, "keeper");
                    if (keeper != null)
                    {
                        keeper.name = "Football Spree Original Goalkeeper Model";
                        keeper.transform.position = new Vector3(0f, 0f, -25.2f);
                    }
                }
            }

            string playerHead = null, playerTail = null;
            yield return LoadPackedText("model-player-head.js", value => playerHead = value);
            yield return LoadPackedText("model-player-data.js", value => playerTail = value);
            if (!string.IsNullOrEmpty(playerHead) && !string.IsNullOrEmpty(playerTail))
            {
                var headMatch = System.Text.RegularExpressions.Regex.Match(playerHead, @"=\s*""([^""]+)""");
                var tailMatch = System.Text.RegularExpressions.Regex.Match(playerTail, @"=\s*""([^""]+)""");
                if (headMatch.Success && tailMatch.Success)
                {
                    var player = Fsp2ModelLoader.Decode(headMatch.Groups[1].Value + tailMatch.Groups[1].Value, "player legs");
                    if (player != null)
                    {
                        player.name = "Football Spree Original First-Person Legs";
                        player.transform.SetParent(_rig, false);
                        player.transform.localPosition = new Vector3(0f, -.82f, .12f);
                        player.transform.localRotation = Quaternion.identity;
                    }
                }
            }
        }

        private IEnumerator LoadPackedText(string filename, System.Action<string> completed)
        {
            var uri = System.IO.Path.Combine(Application.streamingAssetsPath, filename);
            using (var request = UnityWebRequest.Get(uri))
            {
                yield return request.SendWebRequest();
                if (request.result != UnityWebRequest.Result.Success)
                {
                    Debug.LogWarning("Could not load embedded model file " + filename + ": " + request.error);
                    completed(null);
                }
                else completed(request.downloadHandler.text);
            }
        }

        private void FindDevices()
        {
            _left = InputDevices.GetDeviceAtXRNode(XRNode.LeftHand);
            _right = InputDevices.GetDeviceAtXRNode(XRNode.RightHand);
        }

        private void Update()
        {
            if (!_left.isValid || !_right.isValid) FindDevices();
            UpdateHead();
            UpdateFoot(_left, _leftFoot, ref _leftReady, ref _leftFloor, ref _leftPrevious, ref _leftKickCooldown);
            UpdateFoot(_right, _rightFoot, ref _rightReady, ref _rightFloor, ref _rightPrevious, ref _rightKickCooldown);
        }

        private void UpdateHead()
        {
            _nodes.Clear();
            InputTracking.GetNodeStates(_nodes);
            foreach (var node in _nodes)
            {
                if (node.nodeType != XRNode.Head) continue;
                if (node.TryGetPosition(out var position)) _head.localPosition = position;
                if (node.TryGetRotation(out var rotation)) _head.localRotation = rotation;
                break;
            }
        }

        private void UpdateFoot(InputDevice device, Transform foot, ref bool ready, ref float floor, ref Vector3 previous, ref float cooldown)
        {
            cooldown -= Time.deltaTime;
            if (!device.isValid || !device.TryGetFeatureValue(CommonUsages.devicePosition, out var localPosition)) return;
            var worldPosition = _head.parent.TransformPoint(localPosition);
            if (!ready)
            {
                floor = worldPosition.y;
                previous = worldPosition;
                ready = true;
            }
            worldPosition.y = Mathf.Max(floor, worldPosition.y);
            foot.position = worldPosition + _head.parent.forward * .12f;
            if (device.TryGetFeatureValue(CommonUsages.deviceRotation, out var rotation)) foot.rotation = rotation;
            var velocity = (foot.position - previous) / Mathf.Max(Time.deltaTime, .0001f);
            if (_ballCollider != null && cooldown <= 0f)
            {
                var closest = _ballCollider.ClosestPoint(foot.position);
                if (Vector3.Distance(closest, foot.position) < .13f && velocity.magnitude > .65f)
                {
                    _ballBody.AddForce(velocity * .78f, ForceMode.Impulse);
                    _ballBody.AddTorque(Vector3.Cross(Vector3.up, velocity) * .12f, ForceMode.Impulse);
                    cooldown = .22f;
                }
            }
            previous = foot.position;
        }

        private void OnDestroy()
        {
            var manager = XRGeneralSettings.Instance != null ? XRGeneralSettings.Instance.Manager : null;
            if (manager != null && manager.isInitializationComplete) manager.StopSubsystems();
        }
    }
}