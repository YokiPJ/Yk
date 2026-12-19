/**
 * Lightweight Realistic Water System (Mobile-Optimized Single-Pass GLSL)
 * - 1 draw call for all rivers, canals, lakes, and coast + 1 for distant ocean
 * - Seamless procedural wave-normal + Voronoi caustics + foam DataTexture
 * - Per-vertex depth & shoreline proximity for shallow turquoise -> deep sapphire,
 *   animated lapping shore foam, underwater caustics, Fresnel sky reflection, and crisp sun glints.
 */
import * as THREE from 'three';

const WATER_Y = -0.045;
const SUN_DIR = new THREE.Vector3(7, 11, 6).normalize();

// Generate a seamless periodic 128x128 RGBA texture:
// R, G = wave height derivatives (normal XY encoded to 0..255)
// B    = cellular caustics web
// A    = organic shoreline foam noise
export function createWaterTexture(size = 128) {
    const data = new Uint8Array(size * size * 4);
    const TAU = Math.PI * 2;

    // Deterministic periodic wave harmonics for seamless tiling
    const waves = [
        [2, 1, 0.34, 0.4],
        [-1, 3, 0.26, 1.7],
        [3, -2, 0.22, 3.1],
        [4, 3, 0.14, 0.9],
        [-3, -4, 0.13, 2.5],
        [5, -1, 0.09, 4.2],
        [-2, 6, 0.08, 5.1],
        [6, 5, 0.06, 1.3],
    ];

    // Seeded periodic Voronoi feature points for underwater caustics (grid 6x6)
    const cells = 6;
    const pts = [];
    let s = 48271;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let cy = 0; cy < cells; cy++) {
        for (let cx = 0; cx < cells; cx++) {
            pts.push([cx + 0.15 + rnd() * 0.7, cy + 0.15 + rnd() * 0.7]);
        }
    }

    for (let y = 0; y < size; y++) {
        const v = y / size;
        const vy = v * cells;
        const icy = Math.floor(vy);

        for (let x = 0; x < size; x++) {
            const u = x / size;
            const vx = u * cells;
            const icx = Math.floor(vx);

            // Analytic wave derivatives (dx, dz) + foam fBM value
            let dx = 0, dz = 0, foam = 0;
            for (let k = 0; k < waves.length; k++) {
                const [fx, fy, amp, ph] = waves[k];
                const arg = TAU * (fx * u + fy * v) + ph;
                const c = Math.cos(arg);
                const sn = Math.sin(arg);
                dx += c * fx * amp;
                dz += c * fy * amp;
                foam += sn * amp * (k >= 2 ? 1.15 : 0.75);
            }

            // Periodic Voronoi F2 - F1 for crisp underwater caustic ridges
            let d1 = 99, d2 = 99;
            for (let oy = -1; oy <= 1; oy++) {
                const ny = (icy + oy + cells) % cells;
                for (let ox = -1; ox <= 1; ox++) {
                    const nx = (icx + ox + cells) % cells;
                    const p = pts[ny * cells + nx];
                    let px = p[0] - (vx - (icx + ox) + nx);
                    let py = p[1] - (vy - (icy + oy) + ny);
                    // Wrap-safe delta
                    px = (p[0] - nx) + (icx + ox) - vx;
                    py = (p[1] - ny) + (icy + oy) - vy;
                    const d = Math.hypot(px, py);
                    if (d < d1) { d2 = d1; d1 = d; }
                    else if (d < d2) { d2 = d; }
                }
            }
            // Bright lacy filaments along Voronoi cell edges + soft center falloff
            const edge = Math.max(0, 1 - (d2 - d1) * 3.1);
            const caust = Math.min(1, Math.pow(edge, 1.7) * 0.9 + Math.pow(Math.min(1, d1 * 1.15), 2.4) * 0.45);

            const idx = (y * size + x) * 4;
            data[idx]     = Math.max(0, Math.min(255, Math.round(128 + dx * 32)));
            data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dz * 32)));
            data[idx + 2] = Math.max(0, Math.min(255, Math.round(caust * 255)));
            data[idx + 3] = Math.max(0, Math.min(255, Math.round((foam * 0.48 + 0.5) * 255)));
        }
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
}

const WATER_VERTEX_SHADER = /* glsl */ `
    precision highp float;
    attribute float aDepth;
    attribute float aShore;

    uniform float uTime;

    varying vec3 vWorldPos;
    varying float vDepth;
    varying float vShore;
    varying float vFogDepth;

    void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);

        // Gentle mobile-friendly multi-directional wave displacement
        // Anchored at shorelines (aShore == 0) so banks never tear or detach
        float motion = smoothstep(0.05, 0.72, aShore);
        float w1 = sin(worldPosition.x * 1.05 + uTime * 1.55) * cos(worldPosition.z * 0.92 - uTime * 1.18);
        float w2 = sin((worldPosition.x * 0.68 - worldPosition.z * 1.24) * 1.35 + uTime * 2.15);
        worldPosition.y += (w1 * 0.022 + w2 * 0.011) * motion;

        vWorldPos = worldPosition.xyz;
        vDepth = aDepth;
        vShore = aShore;

        vec4 mvPosition = viewMatrix * worldPosition;
        vFogDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
    precision highp float;

    uniform sampler2D uMap;
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;
    uniform vec3 uPlayerPos;

    varying vec3 vWorldPos;
    varying float vDepth;
    varying float vShore;
    varying float vFogDepth;

    void main() {
        // Dual scrolling wave normal + caustics + foam lookup (2 fast texture taps)
        vec2 uv1 = vWorldPos.xz * 0.165 + vec2(uTime * 0.026, uTime * 0.019);
        vec2 uv2 = vWorldPos.xz * 0.255 + vec2(-uTime * 0.021, uTime * 0.031);
        vec4 t1 = texture2D(uMap, uv1);
        vec4 t2 = texture2D(uMap, uv2);

        // Reconstruct dynamic 3D liquid surface normal
        vec2 slope = (t1.rg + t2.rg - 1.0) * mix(0.42, 0.76, vShore);

        // Subtle interactive ripple shimmer near player (when walking on bridges/shores)
        vec2 toP = vWorldPos.xz - uPlayerPos.xz;
        float distP = length(toP);
        if (distP < 3.6 && distP > 0.05) {
            float ring = sin(distP * 8.5 - uTime * 5.2) * exp(-distP * 0.85);
            slope += (toP / distP) * ring * 0.16;
        }

        vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);

        // Depth-based realistic water color absorption (calibrated for linear -> sRGB output)
        float depth = clamp(vDepth, 0.0, 1.0);
        vec3 shallowCol = vec3(0.08, 0.48, 0.52); // Clear crystal turquoise shallows
        vec3 midCol     = vec3(0.02, 0.22, 0.38); // Rich river/canal cerulean
        vec3 deepCol    = vec3(0.008, 0.08, 0.19); // Deep coastal sapphire
        vec3 waterCol   = mix(shallowCol, midCol, smoothstep(0.0, 0.55, depth));
        waterCol        = mix(waterCol, deepCol, smoothstep(0.45, 1.0, depth));

        // Animated underwater caustics (brightest in clear shallow/mid water)
        float caust = pow(clamp((t1.b * 0.65 + t2.b * 0.65) * (0.65 + t1.b * t2.b * 1.4), 0.0, 1.0), 1.85);
        float caustMask = (1.0 - depth * 0.58) * smoothstep(0.02, 0.28, vShore + 0.14);
        waterCol += vec3(0.24, 0.72, 0.76) * caust * caustMask * 0.48;

        // Physically-inspired Fresnel sky & warm horizon reflection
        float fresnel = 0.04 + 0.88 * pow(1.0 - NdotV, 3.2);
        vec3 R = reflect(-V, N);
        float horizon = pow(1.0 - clamp(R.y, 0.0, 1.0), 2.2);
        vec3 skyZenith  = vec3(0.16, 0.48, 0.82);
        vec3 skyHorizon = vec3(0.62, 0.82, 0.94);
        vec3 skyRefl    = mix(skyZenith, skyHorizon, horizon);

        // Warm golden sun bounce on reflected horizon
        float sunBounce = pow(max(dot(R, uSunDir), 0.0), 6.0);
        skyRefl += vec3(0.95, 0.78, 0.48) * sunBounce * 0.28;

        vec3 col = mix(waterCol, skyRefl, fresnel * 0.76);

        // Crisp sunlit specular highlights & shimmering water glints
        vec3 H = normalize(uSunDir + V);
        float NdotH = max(dot(N, H), 0.0);
        float specBroad   = pow(NdotH, 34.0) * 0.24;
        float specSparkle = pow(NdotH, 175.0) * 1.55;
        // Micro wave-crest glint
        float glint = smoothstep(0.76, 0.96, t1.b * t2.a + NdotH * 0.36) * 0.22;
        col += vec3(1.0, 0.94, 0.78) * (specBroad + specSparkle + glint);

        // Animated shoreline foam & lapping wave bands
        float foamNoise = t1.a * 0.58 + t2.a * 0.42;
        float bankMask = 1.0 - smoothstep(0.0, 0.48, vShore);
        float bankFoam = smoothstep(0.30, 0.62, foamNoise + bankMask * 0.58) * smoothstep(0.34, 0.0, vShore);
        float lapWave = sin(vShore * 16.0 - uTime * 2.4 + foamNoise * 4.2);
        float lapFoam = smoothstep(0.58, 0.92, lapWave) * (1.0 - smoothstep(0.06, 0.52, vShore)) * smoothstep(0.28, 0.62, foamNoise);
        float crestFoam = smoothstep(0.84, 0.96, foamNoise) * 0.12 * vShore;
        float foam = clamp(bankFoam * 0.90 + lapFoam * 0.68 + crestFoam, 0.0, 1.0);
        col = mix(col, vec3(0.86, 0.94, 1.0), foam);

        // Realistic water translucency: clear at shallow rim, richer in depth, opaque on reflection/foam
        float alpha = mix(0.46, 0.84, smoothstep(0.0, 0.75, depth));
        alpha = clamp(alpha + fresnel * 0.20 + foam * 0.32 + specSparkle * 0.15, 0.38, 0.96);

        // Atmospheric fog integration matching Three.js scene.fog
        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
    }
`;

const SEA_VERTEX_SHADER = /* glsl */ `
    precision highp float;
    varying vec3 vWorldPos;
    void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
    }
`;

const SEA_FRAGMENT_SHADER = /* glsl */ `
    precision highp float;
    uniform sampler2D uMap;
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uHorizonCol;

    varying vec3 vWorldPos;

    void main() {
        vec2 uv1 = vWorldPos.xz * 0.055 + vec2(uTime * 0.015, uTime * 0.011);
        vec2 uv2 = vWorldPos.xz * 0.095 + vec2(-uTime * 0.012, uTime * 0.018);
        vec4 t1 = texture2D(uMap, uv1);
        vec4 t2 = texture2D(uMap, uv2);

        vec2 slope = (t1.rg + t2.rg - 1.0) * 0.52;
        vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);

        float fresnel = 0.06 + 0.85 * pow(1.0 - NdotV, 3.0);
        vec3 deepSea = vec3(0.015, 0.10, 0.24);
        vec3 skyCol  = vec3(0.32, 0.62, 0.86);
        vec3 col = mix(deepSea, skyCol, fresnel * 0.72);

        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 75.0) * 0.85;
        col += vec3(1.0, 0.94, 0.78) * spec;

        float dist = length(vWorldPos.xz - cameraPosition.xz);
        float horizonFade = smoothstep(38.0, 135.0, dist);
        col = mix(col, uHorizonCol, horizonFade * 0.80);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
    }
`;

/**
 * Build welded water mesh + animated distant sea plane and attach to gameState.
 */
export function buildWaterSystem(gameState) {
    const W = gameState.W;
    const isWaterTile = (x, z) => x >= 0 && z >= 0 && x < W && z < W && (gameState.G[x][z] === 3 || gameState.G[x][z] === 4);
    // Out-of-bounds is open ocean, not land, so outer world borders stay seamless without shore foam
    const isWaterOrSea = (x, z) => (x < 0 || z < 0 || x >= W || z >= W) ? true : (gameState.G[x][z] === 3 || gameState.G[x][z] === 4);

    // Precompute per-vertex water depth and shoreline distance on the (W+1)x(W+1) grid
    const stride = W + 1;
    const vertIndex = new Int32Array(stride * stride).fill(-1);
    const positions = [];
    const depths = [];
    const shores = [];
    const indices = [];
    let vCount = 0;

    function getVertex(ix, iz) {
        const key = iz * stride + ix;
        if (vertIndex[key] !== -1) return vertIndex[key];

        const wx = ix - 0.5;
        const wz = iz - 0.5;

        // Ground height right underneath this vertex
        const gh = gameState.HG ? gameState.HG[key] : -0.35;
        const rawDepth = Math.max(0, WATER_Y - gh);

        // Compute smooth shoreline factor by inspecting nearby tiles (2-ring)
        let ring1Land = 0;
        for (let dx = -1; dx <= 0; dx++) {
            for (let dz = -1; dz <= 0; dz++) {
                if (!isWaterOrSea(ix + dx, iz + dz)) ring1Land++;
            }
        }
        let shore;
        if (ring1Land > 0) {
            shore = 0.0;
        } else {
            let ring2Land = 0;
            for (let dx = -2; dx <= 1; dx++) {
                for (let dz = -2; dz <= 1; dz++) {
                    if (!isWaterOrSea(ix + dx, iz + dz)) ring2Land++;
                }
            }
            shore = ring2Land > 0 ? Math.max(0.42, 1.0 - ring2Land * 0.075) : 1.0;
        }

        // Blend geometric depth with shore openness so shallow rims always look crisp & clear
        const depthNorm = Math.min(1.0, Math.max(0.0, rawDepth / 0.30) * 0.72 + shore * 0.34);

        positions.push(wx, WATER_Y, wz);
        depths.push(depthNorm);
        shores.push(shore);
        vertIndex[key] = vCount;
        return vCount++;
    }

    for (let x = 0; x < W; x++) {
        for (let z = 0; z < W; z++) {
            if (!isWaterTile(x, z)) continue;
            const a = getVertex(x, z);
            const b = getVertex(x + 1, z);
            const c = getVertex(x + 1, z + 1);
            const d = getVertex(x, z + 1);
            indices.push(a, c, b, a, d, c);
        }
    }

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    wGeo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
    wGeo.setAttribute('aShore', new THREE.Float32BufferAttribute(shores, 1));
    wGeo.setIndex(indices);
    wGeo.computeBoundingSphere();

    const waterTex = createWaterTexture(128);
    gameState.WTX = waterTex;
    gameState.tide = { value: 0 };

    const fog = gameState.scene.fog;
    const fogColor = fog ? fog.color.clone() : new THREE.Color(0x9bc4d8);

    const waterUniforms = {
        uMap: { value: waterTex },
        uTime: gameState.tide,
        uSunDir: { value: SUN_DIR },
        uFogColor: { value: fogColor },
        uFogNear: { value: fog ? fog.near : 15 },
        uFogFar: { value: fog ? fog.far : 32 },
        uPlayerPos: { value: new THREE.Vector3(34, 0, 35) },
    };

    const waterMat = new THREE.ShaderMaterial({
        vertexShader: WATER_VERTEX_SHADER,
        fragmentShader: WATER_FRAGMENT_SHADER,
        uniforms: waterUniforms,
        transparent: true,
        depthWrite: false,
    });

    gameState.waterMesh = new THREE.Mesh(wGeo, waterMat);
    gameState.waterMesh.renderOrder = 2;
    gameState.scene.add(gameState.waterMesh);

    // Distant ocean plane with matching animated swells & horizon sky blend
    const seaUniforms = {
        uMap: { value: waterTex },
        uTime: gameState.tide,
        uSunDir: { value: SUN_DIR },
        uHorizonCol: { value: fogColor.clone() },
    };
    const seaMat = new THREE.ShaderMaterial({
        vertexShader: SEA_VERTEX_SHADER,
        fragmentShader: SEA_FRAGMENT_SHADER,
        uniforms: seaUniforms,
        depthWrite: true,
    });
    const seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(W + 130, W + 130), seaMat);
    seaPlane.position.set(W * 0.5, -0.84, W * 0.5);
    seaPlane.rotation.x = -Math.PI / 2;
    gameState.scene.add(seaPlane);

    gameState._waterUniforms = waterUniforms;
    gameState._seaUniforms = seaUniforms;
}

/**
 * Per-frame ultra-lightweight uniform sync (0 allocations!)
 */
export function updateWaterSystem(gameState, dt) {
    if (!gameState.waterMesh || !gameState.tide) return;
    gameState.tide.value += dt * 1.15;

    const u = gameState._waterUniforms;
    if (u) {
        const fog = gameState.scene?.fog;
        if (fog) {
            u.uFogColor.value.copy(fog.color);
            u.uFogNear.value = fog.near;
            u.uFogFar.value = fog.far;
            if (gameState._seaUniforms) gameState._seaUniforms.uHorizonCol.value.copy(fog.color);
        }
        if (gameState.P) {
            u.uPlayerPos.value.set(gameState.P.x, 0, gameState.P.z);
        }
    }
}
