using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using UnityEngine;
using UnityEngine.Rendering;

namespace FootballSpree.NativeQuest
{
    public static class Fsp2ModelLoader
    {
        public static GameObject Decode(string base64, string label)
        {
            try
            {
                var compressed = Convert.FromBase64String(base64);
                byte[] bytes;
                using (var input = new MemoryStream(compressed))
                using (var gzip = new GZipStream(input, CompressionMode.Decompress))
                using (var output = new MemoryStream())
                {
                    gzip.CopyTo(output);
                    bytes = output.ToArray();
                }

                using (var stream = new MemoryStream(bytes))
                using (var reader = new BinaryReader(stream, Encoding.UTF8))
                {
                    var magic = Encoding.ASCII.GetString(reader.ReadBytes(4));
                    if (magic != "FSP2") throw new InvalidDataException("Unknown FSP model format.");
                    var partCount = reader.ReadUInt16();
                    var root = new GameObject("FSP2 " + label + " model");
                    var modelShader = Shader.Find("FootballSpree/VertexColor");
                    if (modelShader == null) modelShader = Shader.Find("Standard");
                    var material = new Material(modelShader);
                    material.color = Color.white;
                    material.enableInstancing = true;

                    for (int part = 0; part < partCount; part++)
                    {
                        int nameLength = reader.ReadByte();
                        string partName = Encoding.UTF8.GetString(reader.ReadBytes(nameLength));
                        uint vertexCount = reader.ReadUInt32();
                        uint indexCount = reader.ReadUInt32();
                        var min = new Vector3(reader.ReadSingle(), reader.ReadSingle(), reader.ReadSingle());
                        var max = new Vector3(reader.ReadSingle(), reader.ReadSingle(), reader.ReadSingle());
                        if (vertexCount == 0 || indexCount == 0 || vertexCount > 1000000 || indexCount > 3000000)
                            throw new InvalidDataException("Invalid FSP2 mesh size.");

                        var vertices = new Vector3[vertexCount];
                        for (int v = 0; v < vertices.Length; v++)
                        {
                            float x = min.x + (reader.ReadUInt16() / 65535f) * (max.x - min.x);
                            float y = min.y + (reader.ReadUInt16() / 65535f) * (max.y - min.y);
                            float z = min.z + (reader.ReadUInt16() / 65535f) * (max.z - min.z);
                            vertices[v] = new Vector3(x, y, z);
                        }

                        var colors = new Color32[vertexCount];
                        for (int v = 0; v < colors.Length; v++)
                            colors[v] = new Color32(reader.ReadByte(), reader.ReadByte(), reader.ReadByte(), reader.ReadByte());

                        var triangles = new int[indexCount];
                        for (int i = 0; i < triangles.Length; i++) triangles[i] = reader.ReadUInt16();

                        var mesh = new Mesh { name = partName };
                        if (vertices.Length > 65535) mesh.indexFormat = IndexFormat.UInt32;
                        mesh.vertices = vertices;
                        mesh.colors32 = colors;
                        mesh.triangles = triangles;
                        mesh.RecalculateNormals();
                        mesh.RecalculateBounds();

                        var partObject = new GameObject(string.IsNullOrEmpty(partName) ? "Part " + part : partName);
                        partObject.transform.SetParent(root.transform, false);
                        var filter = partObject.AddComponent<MeshFilter>();
                        filter.sharedMesh = mesh;
                        var renderer = partObject.AddComponent<MeshRenderer>();
                        renderer.sharedMaterial = material;
                        renderer.shadowCastingMode = ShadowCastingMode.On;
                        renderer.receiveShadows = true;
                    }
                    return root;
                }
            }
            catch (Exception exception)
            {
                Debug.LogWarning("FSP2 " + label + " model could not be decoded: " + exception.Message);
                return null;
            }
        }
    }
}
