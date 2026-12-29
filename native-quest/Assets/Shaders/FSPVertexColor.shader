Shader "FootballSpree/VertexColor"
{
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; fixed4 color : COLOR; };
            struct v2f { float4 position : SV_POSITION; fixed4 color : COLOR; float lighting : TEXCOORD0; };
            v2f vert(appdata input)
            {
                v2f output;
                output.position = UnityObjectToClipPos(input.vertex);
                float3 normal = UnityObjectToWorldNormal(input.normal);
                float3 lightDirection = normalize(_WorldSpaceLightPos0.xyz);
                output.lighting = saturate(dot(normal, lightDirection)) * 0.72 + 0.28;
                output.color = input.color;
                return output;
            }
            fixed4 frag(v2f input) : SV_Target { return fixed4(input.color.rgb * input.lighting, input.color.a); }
            ENDCG
        }
    }
}
