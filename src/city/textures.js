// Scanned surfaces from Poly Haven (CC0). They add real grain and bumps on top
// of the painted colours, so nothing looks like a flat sheet.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();
export function texture(name, kind = 'color') {
  const key = `${name}_${kind}`;
  if (!cache.has(key)) {
    const t = loader.load(`/textures/${key}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 16;
    if (kind === 'color') t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, t);
  }
  return cache.get(key);
}

const WORLD_VERTEX = `
  vec4 grainWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    grainWorld = instanceMatrix * grainWorld;
  #endif
  vGrain = (modelMatrix * grainWorld).xyz;
`;
// one texture divided by its own average, so it changes detail but not the colour
const DETAIL = `
  vec3 detail(sampler2D map, vec2 uv) {
    vec3 mean = textureLod(map, uv, 12.0).rgb;
    vec3 near_ = texture2D(map, uv).rgb / max(mean, vec3(0.02));
    vec3 wide = texture2D(map, uv * 0.137 + 0.31).rgb / max(mean, vec3(0.02)); // hides the repeats
    return near_ * mix(vec3(1.0), wide, 0.45);
  }
`;

// the ground: asphalt, paving or soil is chosen from the painted colour underneath
export function grainGround(material) {
  const maps = {
    uSoil: texture('forest_ground_04'), uPave: texture('pavement_02'), uRoad: texture('asphalt_02'),
    uSoilN: texture('forest_ground_04', 'normal'), uPaveN: texture('pavement_02', 'normal'), uRoadN: texture('asphalt_02', 'normal'),
  };
  material.onBeforeCompile = (shader) => {
    for (const [name, value] of Object.entries(maps)) shader.uniforms[name] = { value };
    shader.vertexShader = 'varying vec3 vGrain;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD_VERTEX);
    shader.fragmentShader = `
      varying vec3 vGrain;
      uniform sampler2D uSoil, uPave, uRoad, uSoilN, uPaveN, uRoadN;
      vec3 kinds; // soil, paving, road
      ${DETAIL}
      // paving laid as real slabs, 1.2 m by 0.6 m in running bond: every slab has its own tone,
      // the joints are dark and the slab edges are bevelled, so they catch the light
      float slabH21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float slabEdge(vec2 p, out vec2 id) {
        vec2 q = p / vec2(1.2, 0.6);
        q.x += floor(q.y) * 0.5;
        id = floor(q);
        vec2 f = fract(q), e = min(f, 1.0 - f) * vec2(1.2, 0.6);
        return min(e.x, e.y);
      }
      float slabHeight(vec2 p) {
        vec2 id; float e = slabEdge(p, id);
        return smoothstep(0.0, 0.035, e) * 0.012 + (slabH21(id) - 0.5) * 0.004;
      }
      float pvN(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(slabH21(i), slabH21(i + vec2(1, 0)), f.x), mix(slabH21(i + vec2(0, 1)), slabH21(i + vec2(1, 1)), f.x), f.y);
      }
      vec3 paving(vec2 p) {
        vec2 id; float e = slabEdge(p, id);
        float r = slabH21(id), r2 = slabH21(id + 7.3);
        float joint = 1.0 - smoothstep(0.004, 0.018, e);
        float bevel = 1.0 - smoothstep(0.014, 0.05, e);
        vec3 tone = mix(vec3(0.9, 0.88, 0.85), vec3(1.07, 1.04, 0.99), r) * (0.94 + 0.12 * r2);
        tone.b *= 1.0 + (r2 - 0.5) * 0.08;
        vec3 photo = detail(uPave, p / 3.2);
        // life on top of the laid slabs: broad areas where the batch is lighter or darker, foot-worn
        // and stained patches, dirt packed into the joints, and now and then a slab that was replaced
        float broad = pvN(p / 7.0) * 0.6 + pvN(p / 2.3) * 0.4;
        tone *= 0.9 + 0.2 * broad;
        float stain = smoothstep(0.62, 0.8, pvN(p / 0.9 + 3.1)) * smoothstep(0.35, 0.65, pvN(p / 4.0));
        tone *= 1.0 - 0.22 * stain;
        float patched = step(0.965, r2);
        tone = mix(tone, vec3(0.72, 0.72, 0.7) * (0.95 + 0.1 * r), patched);
        float dirt = 1.0 - smoothstep(0.012, 0.05, e);
        return tone * mix(vec3(1.0), photo, 0.5) * (1.0 - 0.5 * joint) * (1.0 - 0.12 * dirt) * (1.0 - 0.08 * bevel);
      }
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 c = diffuseColor.rgb;
          float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b));
          float coloured = smoothstep(0.18, 0.4, (hi - lo) / max(hi, 0.001));
          float green = smoothstep(1.05, 1.25, c.g / max(c.r, 0.001));
          kinds.x = green * coloured;
          kinds.z = (1.0 - kinds.x) * (1.0 - smoothstep(0.12, 0.2, hi));
          kinds.y = max(0.0, 1.0 - kinds.x - kinds.z);
          vec2 p = vGrain.xz;
          // packed sand and gravel (warm beige; saturation measured in linear colour) is not laid paving: grit, no joints
          float sat = (hi - lo) / max(hi, 0.001);
          float sand = smoothstep(0.38, 0.44, sat) * (1.0 - smoothstep(0.58, 0.66, sat)) * step(c.b, c.r * 0.86) * (1.0 - kinds.x);
          vec3 grit = detail(uSoil, p / 1.7) * vec3(1.06, 1.0, 0.9) * (0.92 + 0.16 * pvN(p / 5.0));
          vec3 d = detail(uSoil, p / 2.6) * kinds.x + mix(paving(p), grit, sand) * kinds.y + detail(uRoad, p / 3.5) * kinds.z;
          diffuseColor.rgb *= mix(vec3(1.0), d, 0.85);
          {
            // lawns are not one green: broad warm and cool patches, mown stripes in places,
            // and a scatter of clover and daisies
            vec2 q = vGrain.xz;
            float tonePatch = pvN(q / 9.0) * 0.6 + pvN(q / 3.1) * 0.4;
            // the Glass House greens: deep moss in the hollows, sunny grass on top, never one neon sheet
            vec3 lawnTone = mix(vec3(0.6, 0.78, 0.5), vec3(1.06, 1.02, 0.72), tonePatch);
            float broadShade = pvN(q / 38.0 + 4.2);
            lawnTone *= 0.72 + 0.3 * broadShade;
            float worn = smoothstep(0.7, 0.82, pvN(q / 6.5 + 9.1)) * smoothstep(0.45, 0.7, pvN(q / 23.0));
            lawnTone = mix(lawnTone, vec3(1.25, 0.95, 0.55), worn * 0.45);
            float mown = smoothstep(0.4, 0.62, pvN(q / 34.0 + 11.0));
            float stripe = step(0.5, fract((q.x * 0.8 + q.y * 0.6) / 3.4));
            lawnTone *= 1.0 + (stripe - 0.5) * 0.09 * mown;
            diffuseColor.rgb *= mix(vec3(1.0), lawnTone, kinds.x);
            vec2 cell = floor(q * 6.0);
            float dot1 = step(0.988, slabH21(cell)), pick = slabH21(cell + 3.7);
            vec3 bloom = pick < 0.5 ? vec3(0.95, 0.93, 0.85) : (pick < 0.8 ? vec3(0.95, 0.78, 0.2) : vec3(0.7, 0.45, 0.85));
            float inCell = 1.0 - smoothstep(0.1, 0.3, length(fract(q * 6.0) - 0.5));
            diffuseColor.rgb = mix(diffuseColor.rgb, bloom, dot1 * inCell * kinds.x * 0.85);
          }
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 p = vGrain.xz;
          vec3 n = (texture2D(uSoilN, p / 2.6).xyz * kinds.x + texture2D(uPaveN, p / 3.2).xyz * kinds.y + texture2D(uRoadN, p / 3.5).xyz * kinds.z) * 2.0 - 1.0;
          normal = normalize(normal + mat3(viewMatrix) * vec3(n.x, 0.0, -n.y) * mix(1.1, 0.45, kinds.y));
          vec2 ee = vec2(0.01, 0.0);
          float sx = (slabHeight(p + ee.xy) - slabHeight(p - ee.xy)) / 0.02, sz = (slabHeight(p + ee.yx) - slabHeight(p - ee.yx)) / 0.02;
          normal = normalize(normal + mat3(viewMatrix) * vec3(-sx, 0.0, -sz) * kinds.y * 0.9);
        }`);
  };
  material.customProgramCacheKey = () => 'ground-grain';
  return material;
}

// rocks, stones and trunks: the texture is laid on from three sides
export function grain3d(material, name, size, strength = 0.9) {
  const map = texture(name);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: map };
    shader.uniforms.uGrainSize = { value: size };
    shader.uniforms.uGrainPower = { value: strength };
    shader.vertexShader = 'varying vec3 vGrain;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD_VERTEX);
    shader.fragmentShader = `
      varying vec3 vGrain; uniform sampler2D uGrain; uniform float uGrainSize, uGrainPower;
      ${DETAIL}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 w = abs(normalize(cross(dFdx(vGrain), dFdy(vGrain))));
        w = pow(w, vec3(4.0));
        w /= w.x + w.y + w.z;
        vec3 p = vGrain / uGrainSize;
        vec3 d = detail(uGrain, p.zy) * w.x + detail(uGrain, p.xz) * w.y + detail(uGrain, p.xy) * w.z;
        diffuseColor.rgb *= mix(vec3(1.0), d, uGrainPower);
      }`);
  };
  material.customProgramCacheKey = () => 'grain3d';
  return material;
}

// ---- carved surface detail, worked out in the shader (no picture files) ----
// Each surface is dressed as what it really is, never one look for everything:
//   'soft'  (everyday paint and concrete) a faint grain, and planks on brown wood
//   'paver' (the park plazas) small, clean, evenly laid paving bricks
//   'old'   (the village temple) rough cut granite with joints, stains and pits
// The painted colour stays; only its detail changes, and it fades with distance.
const SURFACE_LIB = `
  float surfH = 0.0, surfR = 0.0;
  float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float sNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + 1.0), f.x), f.y);
  }
  // staggered blocks: how far inside a block (m) in x, and that block's own number in y
  vec2 sBlock(vec2 p, vec2 size) {
    p += (vec2(sNoise(p * 2.3), sNoise(p * 2.3 + 17.0)) - 0.5) * 0.025; // hand-cut, not ruled
    float row = floor(p.y / size.y);
    vec2 q = vec2(p.x / size.x + 0.5 * mod(row, 2.0) + sHash(vec2(row, 3.0)) * 0.3, p.y / size.y);
    vec2 f = fract(q), d = min(f, 1.0 - f) * size;
    return vec2(min(d.x, d.y), sHash(floor(q)));
  }
  void sStone(inout vec3 color, vec2 p, vec2 size, float amount, float px) {
    if (amount <= 0.001) return;
    float near_ = 1.0 - smoothstep(0.045, 0.17, px), mid = 1.0 - smoothstep(0.18, 0.6, px);
    vec2 b = sBlock(p, size);
    float joint = 1.0 - smoothstep(0.01, 0.034 + px, b.x);
    float worn = sNoise(p * 7.0) * 0.6 + sNoise(p * 23.0) * 0.4;
    float stain = smoothstep(0.45, 0.8, sNoise(p * 0.9 + 5.0) * 0.65 + sNoise(p * 4.3) * 0.35); // damp, dirty patches
    float tone = 1.0 + (b.y - 0.5) * 0.46 * mid + (worn - 0.5) * 0.46 * near_ - stain * 0.24 * mid;
    tone *= 1.0 - step(0.82, sNoise(p * 31.0)) * 0.28 * near_; // pits in the stone
    tone *= 1.0 - joint * 0.68 * near_;
    tone *= 1.0 + (smoothstep(0.022, 0.042, b.x) - smoothstep(0.06, 0.11, b.x)) * 0.2 * near_; // lit edge
    color *= mix(1.0, tone, amount);
    surfH += amount * near_ * (smoothstep(0.0, 0.07, b.x) * 0.034 + worn * 0.015);
    surfR += amount * ((b.y - 0.6) * 0.44 + (worn - 0.5) * 0.3 - stain * 0.2) * mid;
  }
  // modern paving bricks: tight joints, only a little change from one to the next
  void sPaver(inout vec3 color, vec2 p, float px) {
    float near_ = 1.0 - smoothstep(0.02, 0.09, px), mid = 1.0 - smoothstep(0.08, 0.28, px);
    float row = floor(p.y / 0.22);
    vec2 q = vec2(p.x / 0.44 + 0.5 * mod(row, 2.0), p.y / 0.22);
    vec2 f = fract(q), d = min(f, 1.0 - f) * vec2(0.44, 0.22);
    float edge = min(d.x, d.y), own = sHash(floor(q));
    color *= 1.0 + (own - 0.5) * 0.11 * mid + (sNoise(p * 19.0) - 0.5) * 0.09 * near_;
    color *= 1.0 - (1.0 - smoothstep(0.003, 0.01 + px, edge)) * 0.2 * near_;
    surfH += near_ * smoothstep(0.0, 0.016, edge) * 0.004;
  }
  // the normal tipped by the height above
  vec3 sBump(vec3 n, vec3 at) {
    vec3 sx = dFdx(at), sy = dFdy(at), r1 = cross(sy, n), r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dFdx(surfH) * r1 + dFdy(surfH) * r2);
    return normalize(abs(det) * n - grad);
  }
`;

export function surfaced(material, kind = 'soft') {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vSurf, vSurfN;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf = position; vSurfN = normal;
      #ifdef USE_INSTANCING
        vSurf *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif`);
    shader.fragmentShader = 'varying vec3 vSurf, vSurfN;\n' + SURFACE_LIB + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 an = abs(normalize(vSurfN));
        bool up = an.y >= max(an.x, an.z);
        vec2 p = up ? vSurf.xz : (an.x > an.z ? vSurf.zy : vSurf.xy);
        float px = length(fwidth(vSurf)) * 0.7;
        vec3 c = pow(max(diffuseColor.rgb, 0.0), vec3(0.4545));
        float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = (hi - lo) / max(hi, 0.001);
        float stone = (1.0 - smoothstep(0.19, 0.25, sat)) * smoothstep(0.4, 0.48, hi) * (1.0 - step(sat < 0.07 ? 0.76 : 0.87, hi));
        float gr = c.g / max(c.r, 0.001), br = c.b / max(c.r, 0.001);
        float wood = step(0.52, gr) * step(gr, 0.71) * step(0.22, br) * step(br, 0.62) * step(hi, 0.74) * step(0.2, hi);
        wood = max(wood, step(0.28, gr) * step(gr, 0.52) * step(br, 0.45) * step(hi, 0.5) * step(0.2, hi)); // dark red lacquer
        ${kind === 'old' ? '' : 'stone = 0.0;'}
        ${kind === 'paver' ? 'wood = 0.0;' : ''}
        float near_ = 1.0 - smoothstep(0.035, 0.14, px);
        float mottle = sNoise(p * 3.1) * 0.55 + sNoise(p * 17.0) * 0.45;
        diffuseColor.rgb *= 1.0 + (mottle - 0.5) * ${kind === 'old' ? '0.22' : '0.09'} * near_;
        surfH += (mottle - 0.5) * ${kind === 'old' ? '0.007' : '0.002'} * near_;
        sStone(diffuseColor.rgb, p, up ? vec2(0.92, 0.62) : vec2(0.9, 0.4), stone, px);
        ${kind === 'paver' ? 'sPaver(diffuseColor.rgb, p, px);' : ''}
        if (wood > 0.5) {
          vec2 w = up ? p : p.yx; // grain lies flat on floors and stands upright on posts and walls
          float row = floor(w.y / 0.17);
          float edge = min(fract(w.y / 0.17), 1.0 - fract(w.y / 0.17)) * 0.17;
          float streak = sNoise(vec2(w.x * 2.2 + sHash(vec2(row, 1.0)) * 40.0, w.y * 70.0));
          diffuseColor.rgb *= 1.0 + ((sHash(vec2(row, 7.0)) - 0.5) * 0.5 + (streak - 0.5) * 0.75) * near_;
          diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.006, 0.024, edge)) * 0.65 * near_;
          surfH += (smoothstep(0.0, 0.03, edge) * 0.016 + streak * 0.005) * near_;
          surfR -= 0.18 * near_;
        }
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + surfR, 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = sBump(normal, -vViewPosition);');
  };
  material.customProgramCacheKey = () => `surfaced-${kind}`;
  return material;
}

// open land: patches of lush and dry grass and worn earth, with blades up close
// ground for the planned lots behind SKY LED, one look per kind, all by the same world-space noise as the meadow so the
// lots sit in it instead of lying on it like flat colour: mown lawn (broad stripes, deep moss to sunny green), dry grass
// (olive and straw with green patches), crop field (rows) and bare earth (cracked, with weed patches)
export function lotGround(material, kind) {
  const K = { lawn: 0, dry: 1, field: 2, earth: 3, lite: 4 }[kind];
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vGrain;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD_VERTEX);
    shader.fragmentShader = 'varying vec3 vGrain;\n' + SURFACE_LIB + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vGrain.xz;
        float px = length(fwidth(p));
        float wide = ${K} == 4 ? 0.0 : sNoise(p / 23.0) * 0.6 + sNoise(p / 7.0 + 3.1) * 0.4;
        float mid = ${K} == 4 ? sNoise(p / 3.0 + 1.7) : sNoise(p / 2.6 + 1.7) * 0.6 + sNoise(p / 0.9) * 0.4;
        vec3 c;
        if (${K} == 0) {
          c = mix(vec3(0.200, 0.352, 0.086), vec3(0.330, 0.470, 0.120), smoothstep(0.25, 0.75, mid));
          float stripe = smoothstep(0.35, 0.65, abs(fract(p.y / 5.5) - 0.5) * 2.0);
          c *= 0.9 + 0.16 * stripe;
          c = mix(c, vec3(0.40, 0.40, 0.15), smoothstep(0.62, 0.85, wide) * 0.5);
        } else if (${K} == 4) {
          // the cheap lawn for big areas seen from the air: two noise reads, soft mowing stripes, no blades (fewer pixel costs than 'lawn')
          float w2 = sNoise(p / 17.0);
          c = mix(vec3(0.215, 0.360, 0.094), vec3(0.320, 0.462, 0.118), smoothstep(0.25, 0.75, mid));
          c *= 0.92 + 0.12 * smoothstep(0.35, 0.65, abs(fract(p.y / 6.0) - 0.5) * 2.0);
          c = mix(c, vec3(0.38, 0.40, 0.15), smoothstep(0.6, 0.85, w2) * 0.4);
        } else if (${K} == 1) {
          c = mix(vec3(0.36, 0.38, 0.13), vec3(0.50, 0.46, 0.20), smoothstep(0.25, 0.75, mid));
          c = mix(c, vec3(0.24, 0.40, 0.09), smoothstep(0.5, 0.78, wide) * 0.7);
        } else if (${K} == 2) {
          float row = smoothstep(0.2, 0.8, abs(fract(p.x / 1.7) - 0.5) * 2.0);
          c = mix(vec3(0.150, 0.300, 0.060), vec3(0.290, 0.420, 0.100), row);
          c = mix(c, vec3(0.38, 0.40, 0.13), smoothstep(0.55, 0.85, wide) * 0.45);
          c *= 0.92 + 0.14 * mid;
        } else {
          c = mix(vec3(0.360, 0.250, 0.140), vec3(0.480, 0.350, 0.200), smoothstep(0.2, 0.8, mid));
          float crack = smoothstep(0.46, 0.5, abs(sNoise(p / 1.4) - 0.5));
          c *= 0.82 + 0.18 * crack;
          c = mix(c, vec3(0.26, 0.40, 0.10), smoothstep(0.66, 0.86, wide + (mid - 0.5) * 0.3) * 0.8);
        }
        float near_ = ${K} == 4 ? 0.0 : 1.0 - smoothstep(0.03, 0.22, px);
        if (near_ > 0.0) {
          float blade = sNoise(vec2(p.x * 17.0 + p.y * 3.0, p.y * 6.0)) * 0.5 + sNoise(vec2(p.x * 5.0, p.y * 19.0 - p.x * 4.0)) * 0.5;
          c *= 1.0 + (blade - 0.5) * 0.7 * near_;
        }
        diffuseColor.rgb = c;
      }`);
  };
  material.customProgramCacheKey = () => 'lot-' + kind;
  return material;
}

export function meadow(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vGrain;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD_VERTEX);
    shader.fragmentShader = 'varying vec3 vGrain;\n' + SURFACE_LIB + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vGrain.xz;
        float px = length(fwidth(p));
        float wide = sNoise(p / 41.0) * 0.65 + sNoise(p / 13.0 + 7.3) * 0.35;
        float mid = sNoise(p / 3.7 + 2.1) * 0.6 + sNoise(p / 1.3) * 0.4;
        vec3 c = mix(vec3(0.142, 0.270, 0.042), vec3(0.262, 0.400, 0.068), smoothstep(0.25, 0.75, mid));
        c = mix(c, vec3(0.400, 0.380, 0.138), smoothstep(0.52, 0.72, wide + (mid - 0.5) * 0.35));
        c = mix(c, vec3(0.420, 0.300, 0.162), smoothstep(0.69, 0.8, wide + (mid - 0.5) * 0.3));
        float near_ = 1.0 - smoothstep(0.03, 0.22, px);
        if (near_ > 0.0) { // blades only where they can be seen
          float blade = sNoise(vec2(p.x * 17.0 + p.y * 3.0, p.y * 6.0)) * 0.5 + sNoise(vec2(p.x * 5.0, p.y * 19.0 - p.x * 4.0)) * 0.5;
          c *= 1.0 + (blade - 0.5) * 0.85 * near_;
        }
        diffuseColor.rgb = c;
      }`);
  };
  material.customProgramCacheKey = () => 'meadow';
  return material;
}
