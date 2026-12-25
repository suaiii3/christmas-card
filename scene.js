import * as THREE from 'three';
import { startHandCamera } from './hand-camera.js';
import { TAU, LEFT, RIGHT, BASE, TOP, HEIGHT, clamp, smooth, mix, randomSource, treeRadius, createShapes, createNeedles, letterLayout, paintLetter, winterTexture } from './scene-art.js';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const hint = document.querySelector('#hint');
const appearanceDefaults = {
  sky: '#0d1730', intro: '#b6cdff', letter: '#fff2df', leaves: '#75cced', lights: '#8bbaff',
  star: '#ffe4ad', ornaments: '#e6b57f', trail: '#69b7ff', fireworks: '#c8b5ff',
  photoSpeed: 100, brightness: 130, backgroundEffect: 'snow-meteors'
};
let appearance = {...appearanceDefaults};
let appearancePreview = null;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-12, 12, 6.75, -6.75, .1, 70);
camera.position.z = 28;
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);
const qualityLow = innerWidth < 750 || location.search.includes('quality=low');
const pixelRatio = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(pixelRatio);
function resize() {
  const width = Math.max(1, stage.clientWidth), height = Math.max(1, stage.clientHeight);
  const halfWidth = Math.max(11.45, 6.42 * width / height);
  const halfHeight = halfWidth * height / width;
  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
resize();
addEventListener('resize', resize);

const random = randomSource(44821);
const count = qualityLow ? 12500 : 23000;
const shapes = createShapes(count, random);
const palette = [ [0.58, .73, 1], [.75, .83, 1], [.9, .92, 1], [.5, .65, 1], [1, .86, .68] ];
const clockUniform = { value: 0 };

function points(length, dynamic = false, spark = 1) {
  const position = new Float32Array(length * 3);
  const color = new Float32Array(length * 3);
  const style = new Float32Array(length * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('style', new THREE.BufferAttribute(style, 4));
  if (dynamic) for (const attribute of Object.values(geometry.attributes)) attribute.setUsage(THREE.DynamicDrawUsage);
  const tintColor = {value: new THREE.Vector3(1, 1, 1)};
  const tintMix = {value: 0};
  const material = new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { clock: clockUniform, density: { value: pixelRatio }, opacity: { value: 1 }, glints: { value: spark }, tintColor, tintMix },
    vertexShader: `
      attribute vec4 style;
      uniform float clock, density, tintMix;
      uniform vec3 tintColor;
      varying vec3 tint;
      varying vec3 blink;
      void main() {
        float strength = .56 + .44 * dot(color, vec3(.22, .69, .09));
        tint = mix(color, tintColor * strength, tintMix);
        float wave = .6 + .4 * sin(clock * (1.25 + style.z * .21) + style.z);
        blink = vec3(style.y * (.53 + .47 * wave), style.w, pow(max(0., wave), 8.));
        gl_PointSize = max(1.5, density * style.x * (1. + .17 * wave));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float opacity, glints;
      varying vec3 tint;
      varying vec3 blink;
      void main() {
        vec2 p = 2. * gl_PointCoord - 1.;
        float r = dot(p,p);
        float core = exp(-r * 18.) + .22 * exp(-r * 5.7);
        vec2 cross = abs(p);
        float rays = (exp(-cross.x * 29. - cross.y * 4.) + exp(-cross.y * 29. - cross.x * 4.));
        float light = (core + rays * blink.y * (.24 + .37 * blink.z) * glints) * blink.x * opacity;
        gl_FragColor = vec4(tint, light * (1. - smoothstep(.66, 1., r)));
      }`
  });
  const mesh = new THREE.Points(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, geometry, position, color, style, tintColor, tintMix, opacity: material.uniforms.opacity };
}

const sky = points(530, false, .7);
for (let n = 0; n < 530; n++) {
  sky.position.set([(random() - .5) * 33, (random() - .5) * 20, -10], n * 3);
  sky.color.set(palette[n % 4], n * 3);
  sky.style.set([1.9 + random() ** 3 * 4.5, .08 + random() ** 2 * .55, random() * 28, .04], n * 4);
}
const bursts = [
  {x: -.77, y: .51, time: .16, color: [.59, .70, 1]},
  {x: .77, y: .52, time: 2.14, color: [.69, .46, .91]},
  {x: -.42, y: .57, time: 5.24, color: [1, .73, .49]},
  {x: .21, y: .45, time: 8.48, color: [.37, .74, 1]},
  {x: -.83, y: .05, time: 11.13, color: [.71, .57, 1]}
];
const raysPerBurst = qualityLow ? 33 : 44;
const fireLength = 9;
const fireworks = points(bursts.length * raysPerBurst * fireLength, true, .45);
for (let b = 0; b < bursts.length; b++) {
  const burst = bursts[b];
  burst.rays = Array.from({length: raysPerBurst}, (_, ray) => {
    const angle = TAU * (ray + random() * .74) / raysPerBurst;
    const speed = (ray % 4 ? 1.89 : 1.04) + random() * .72;
    for (let tail = 0; tail < fireLength; tail++) {
      const i = (b * raysPerBurst + ray) * fireLength + tail;
      fireworks.color.set(tail || ray % 3 ? burst.color : [.86, .92, 1], i * 3);
      fireworks.style.set([tail ? 2.8 - .18 * tail : 4.2 + random() * 2.4, 0, random() * 20, tail ? 0 : .32], i * 4);
    }
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, flicker: random() };
  });
}

const weatherRandom = randomSource(712041);
const snowCount = qualityLow ? 410 : 650;
const snowGeometry = new THREE.BufferGeometry();
const snowSeeds = new Float32Array(snowCount * 3);
const snowStyle = new Float32Array(snowCount * 4);
for (let i = 0; i < snowCount; i++) {
  const depth = weatherRandom();
  const crystal = i % 8 === 0;
  const size = crystal ? 9 + depth * 12 : 1.45 + depth ** 2.4 * 6.5;
  snowSeeds.set([weatherRandom(), weatherRandom(), weatherRandom()], i * 3);
  snowStyle.set([.035 + .103 * depth, .017 + .050 * depth, size, crystal ? 1 : 0], i * 4);
}
snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowSeeds, 3));
snowGeometry.setAttribute('style', new THREE.BufferAttribute(snowStyle, 4));
const snow = new THREE.Points(snowGeometry, new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {clock: clockUniform, density: {value: pixelRatio}},
  vertexShader: `
    attribute vec4 style;
    uniform float clock, density;
    varying vec3 flake;
    void main() {
      float seed = position.z;
      float y = fract(position.y + clock * style.x);
      float sway = sin(seed * 41. + clock * (.55 + .63 * seed));
      float x = fract(position.x + clock * (.008 + .013 * seed) + style.y * sway);
      float fade = smoothstep(0., .065, y) * (1. - smoothstep(.91, 1., y));
      fade *= smoothstep(0., .025, x) * (1. - smoothstep(.975, 1., x));
      float turn = seed * 6.283 + clock * mix(-.6, .46, seed);
      flake = vec3(fade * mix(.27, 1., seed * seed), turn, style.w);
      gl_PointSize = style.z * density;
      gl_Position = vec4(2. * x - 1., 1. - 2. * y, .9, 1.);
    }`,
  fragmentShader: `
    varying vec3 flake;
    float lineDistance(vec2 p, vec2 a, vec2 b) {
      vec2 ab = b - a;
      return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.));
    }
    void main() {
      vec2 p = 2. * gl_PointCoord - 1.;
      float r = length(p);
      float light = exp(-r * r * 12.) * .60 + exp(-r * r * 4.) * .23;
      if (flake.z > .5) {
        float sector = mod(atan(p.y, p.x) + flake.y + .5236, 1.0472) - .5236;
        vec2 q = vec2(cos(sector), abs(sin(sector))) * r;
        float d = lineDistance(q, vec2(.02, 0.), vec2(.78, 0.));
        d = min(d, lineDistance(q, vec2(.42, 0.), vec2(.65, .16)));
        d = min(d, lineDistance(q, vec2(.22, 0.), vec2(.38, .115)));
        float crystal = 1. - smoothstep(.027, .102, d);
        light = crystal * .66 + .14 * exp(-r * r * 5.);
      }
      gl_FragColor = vec4(.77, .88, 1., light * flake.x);
    }`
}));
snow.frustumCulled = false;
snow.renderOrder = -5;
scene.add(snow);

const meteorCount = 11;
const leftMeteorCount = 7;
const meteorCycle = 4.1;
const meteorFlight = 1.94;
const meteorRest = .13;
const meteorFade = 1.12;
const meteorTips = points(meteorCount, true, .8);
meteorTips.mesh.renderOrder = -3;
const meteorGeometry = new THREE.BufferGeometry();
const meteorPositions = new Float32Array(meteorCount * 6 * 3);
const meteorUVs = new Float32Array(meteorCount * 6 * 2);
const meteorLights = new Float32Array(meteorCount * 6);
const meteorErases = new Float32Array(meteorCount * 6);
const corners = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]];
const meteorTints = [0xc1e1ff, 0xd0c8ff, 0xf7e0bb, 0xafd7ff];
for (let i = 0; i < meteorCount; i++) {
  const tint = meteorTints[i % meteorTints.length];
  meteorTips.color.set([((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255], i * 3);
  meteorTips.style.set([7.2 + weatherRandom() * 3.7, 0, i * 3.37, .65], i * 4);
  for (let vertex = 0; vertex < 6; vertex++) meteorUVs.set(corners[vertex], (i * 6 + vertex) * 2);
}
meteorGeometry.setAttribute('position', new THREE.BufferAttribute(meteorPositions, 3).setUsage(THREE.DynamicDrawUsage));
meteorGeometry.setAttribute('ribbon', new THREE.BufferAttribute(meteorUVs, 2));
meteorGeometry.setAttribute('light', new THREE.BufferAttribute(meteorLights, 1).setUsage(THREE.DynamicDrawUsage));
meteorGeometry.setAttribute('erase', new THREE.BufferAttribute(meteorErases, 1).setUsage(THREE.DynamicDrawUsage));
const meteorTrails = new THREE.Mesh(meteorGeometry, new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `
    attribute vec2 ribbon;
    attribute float light, erase;
    varying vec4 trail;
    void main() {
      trail = vec4(ribbon, light, erase);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `
    varying vec4 trail;
    void main() {
      float u = trail.x, distance = abs(trail.y);
      float taper = .61 + .39 * u;
      float core = exp(-31. * pow(distance / taper, 2.));
      float glow = exp(-6. * pow(distance / taper, 2.));
      float visible = smoothstep(trail.w - .068, trail.w + .070, u);
      float sheen = (.43 + .57 * u) * smoothstep(0., .022, u);
      vec3 tint = mix(vec3(.32, .58, 1.), vec3(.86, .95, 1.), .36 + .64 * u);
      gl_FragColor = vec4(tint, (core * .88 + glow * .30) * sheen * visible * trail.z);
    }`
}));
meteorTrails.frustumCulled = false;
meteorTrails.renderOrder = -4;
scene.add(meteorTrails);

const main = points(count, true);
const baseColor = new Float32Array(count * 3);
const originalSize = new Float32Array(count);
for (let i = 0; i < count; i++) {
  const phase = shapes.phases[i];
  originalSize[i] = i % 89 === 0 ? 6 + 4 * phase : 1.75 + 3.6 * phase ** 3;
  main.style.set([originalSize[i], .16 + .49 * phase ** 1.65, 28 * phase, i % 89 === 0 ? .54 : .03], i * 4);
  baseColor.set(palette[i % 13 === 0 ? 4 : i % 4], i * 3);
}
main.position.set(shapes.intro);
const introColors = baseColor.slice();
const treeColors = shapes.treeColors.slice();
const origin = new Float32Array(main.position);
const releaseTime = new Float32Array(count).fill(-1);
const releaseFrom = new Float32Array(main.position.length);
const flightEnd = 3.08;
const crossingEnd = 5.44;
const handTravel = 1.54;
const flightDistance = 9.34;
let flightX = LEFT, flightY = 0, flightPitch = 0, flightAge = 0;
let previousCrossing = 0;

const tree = new THREE.Group();
tree.position.x = RIGHT;
scene.add(tree);
const needles = new THREE.BufferGeometry();
const evergreen = createNeedles(shapes.boughs, randomSource(5391), !qualityLow);
needles.setAttribute('position', new THREE.BufferAttribute(evergreen.positions, 3));
needles.setAttribute('color', new THREE.BufferAttribute(evergreen.colors.slice(), 3));
const foliage = new THREE.LineSegments(needles, new THREE.LineBasicMaterial({
  vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending
}));
foliage.renderOrder = -1;
tree.add(foliage);
const garland = points(2820, false);
const dust = points(1120, false);
tree.add(garland.mesh, dust.mesh);
const spiral = new THREE.BufferGeometry();
const spiralPositions = new Float32Array(3 * 950);
for (let i = 0; i < 2820; i++) {
  const u = i / 2819;
  const angle = u * TAU * 4.83 + 1.64;
  const radius = .045 + treeRadius(u) * 1.025;
  const y = BASE + .14 + u * (HEIGHT - .21);
  const jitter = (random() - .5) * (i % 3 ? .085 : .005);
  garland.position.set([Math.cos(angle) * (radius + jitter), y + jitter, Math.sin(angle) * (radius + jitter)], i * 3);
  const warm = i % 43 === 0;
  garland.color.set(warm ? [1, .92, .69] : [.40 + .36 * random(), .68 + .27 * random(), 1], i * 3);
  garland.style.set([warm ? 8 + random() * 6 : 2.2 + 3 * random(), warm ? .95 : .25 + .30 * random(), random() * 25, warm ? .72 : .04], i * 4);
}
for (let i = 0; i < 950; i++) {
  const u = i / 949, angle = u * TAU * 4.83 + 1.64;
  const r = .045 + treeRadius(u) * 1.025;
  spiralPositions.set([Math.cos(angle) * r, BASE + .14 + u * (HEIGHT - .21), Math.sin(angle) * r], i * 3);
}
spiral.setAttribute('position', new THREE.BufferAttribute(spiralPositions, 3));
const spiralLine = new THREE.Line(spiral, new THREE.LineBasicMaterial({color: 0x8bbaff, transparent: true, opacity: .34, depthTest: false, blending: THREE.AdditiveBlending}));
tree.add(spiralLine);
for (let i = 0; i < 1120; i++) {
  const theta = random() * TAU, radius = 4.70 * random() ** .65;
  dust.position.set([Math.cos(theta) * radius, BASE - .14 + Math.sin(theta) * radius * .12 + (random() - .5) * .24, Math.sin(theta) * radius * .78], i * 3);
  dust.color.set(i % 7 ? [.38, .59, 1] : [1, .78, .52], i * 3);
  dust.style.set([1.8 + random() ** 4 * 3, .09 + random() ** 2 * .25, random() * 24, 0], i * 4);
}

const ornaments = points(135);
tree.add(ornaments.mesh);
const ornamentLevels = new Float32Array(135);
for (let i = 0; i < 135; i++) {
  const u = (i / 135) ** 1.28 * .96;
  ornamentLevels[i] = u;
  const theta = i * 2.39996, radius = treeRadius(u) * (.69 + .32 * random());
  ornaments.position.set([Math.cos(theta) * radius, BASE + .10 + u * HEIGHT, Math.sin(theta) * radius], i * 3);
  ornaments.color.set(i % 5 ? [1, .81 + random() * .17, .53 + random() * .26] : [.67, .81, 1], i * 3);
  ornaments.style.set([5 + 12 * random() ** 2, .42 + .55 * random(), random() * 38, .65], i * 4);
}

function sprite(size, paint, blending = THREE.AdditiveBlending, width = 256, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, blending, depthWrite: false }));
  mesh.scale.set(size, size, 1);
  return mesh;
}
const ballColors = [
  ['#fff7d5', '#d2a460', '#3f2535'],
  ['#e6f8ff', '#6488a9', '#162839'],
  ['#ffe2ca', '#bc6061', '#411e33']
];
const ballMaps = ballColors.map(([shine, body, shadow]) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#dbc3a0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(48, 13, 5, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ac8563'; ctx.fillRect(41, 17, 14, 9);
  const enamel = ctx.createRadialGradient(39, 37, 1, 49, 54, 31);
  enamel.addColorStop(0, shine); enamel.addColorStop(.18, body); enamel.addColorStop(.69, shadow); enamel.addColorStop(1, body);
  ctx.fillStyle = enamel; ctx.beginPath(); ctx.arc(48, 54, 31, 0, TAU); ctx.fill();
  ctx.lineWidth = .85; ctx.strokeStyle = shine; ctx.stroke();
  return texture(canvas);
});
const baubles = new THREE.Group();
tree.add(baubles);
const ballRandom = randomSource(888);
for (let i = 0; i < 44; i++) {
  const u = .045 + i / 45 * .88;
  const angle = i * 2.39996;
  const radius = treeRadius(u) * (.84 + ballRandom() * .13);
  const ball = new THREE.Sprite(new THREE.SpriteMaterial({map: ballMaps[i % ballMaps.length], transparent: true,
    opacity: 0, depthWrite: false, depthTest: false}));
  const size = (.17 + ballRandom() * .15) * (1 - u * .30);
  ball.position.set(Math.cos(angle) * radius, BASE + u * HEIGHT, Math.sin(angle) * radius);
  ball.scale.set(size, size, 1);
  ball.userData.level = u;
  baubles.add(ball);
}

const star = sprite(2.07, ctx => {
  const flare = ctx.createRadialGradient(128, 128, 1, 128, 128, 127);
  flare.addColorStop(0, '#fff'); flare.addColorStop(.12, '#d4e4ffdc'); flare.addColorStop(.28, '#829eff69'); flare.addColorStop(.54, '#5a86ef25'); flare.addColorStop(1, '#4b7af900');
  ctx.fillStyle = flare; ctx.fillRect(0, 0, 256, 256);
  ctx.translate(128, 128);
    ctx.beginPath();
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2;
    const radius = point % 2 ? 16 : 43;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  const metallic = ctx.createLinearGradient(0, -43, 0, 43);
  metallic.addColorStop(0, '#fffde8'); metallic.addColorStop(.56, '#ffd495'); metallic.addColorStop(1, '#fff0c5');
  ctx.fillStyle = metallic; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff4d8'; ctx.stroke();
  for (let ray = 0; ray < 8; ray++) {
    ctx.save(); ctx.rotate(ray * Math.PI / 4);
    const length = ray % 2 ? 54 : ray % 4 ? 88 : 112;
    const beam = ctx.createLinearGradient(0, 0, length, 0);
    beam.addColorStop(0, '#fffdf3'); beam.addColorStop(.25, '#d9e7ffdb'); beam.addColorStop(1, '#98bfff00');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(25, -1, length, 0); ctx.quadraticCurveTo(22, 1, 0, 4); ctx.closePath(); ctx.fill(); ctx.restore();
  }
});
star.position.set(0, TOP + .21, .35);
tree.add(star);

const greeting = sprite(1, ctx => {
  ctx.font = 'italic 97px Georgia';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = '#8098eb'; ctx.shadowBlur = 9;
  ctx.fillStyle = '#fff2dc'; ctx.fillText('Merry Christmas', 400, 72);
}, THREE.AdditiveBlending, 800, 144);
greeting.scale.set(3.82, .69, 1);
greeting.position.set(0, BASE - .77, 1.2);
tree.add(greeting);

const floor = sprite(1, ctx => {
  const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 127);
  glow.addColorStop(0, '#7599f464'); glow.addColorStop(.37, '#6268dc36'); glow.addColorStop(1, '#7863d900');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 256, 256);
});
floor.scale.set(8.2, 1.28, 1);
floor.position.set(0, BASE - .23, -1.5);
tree.add(floor);

const riverFilaments = 5;
const filamentSamples = 108;
const filamentPositions = new Float32Array(riverFilaments * filamentSamples * 6);
const filamentColors = new Float32Array(filamentPositions.length);
const filamentGeometry = new THREE.BufferGeometry();
filamentGeometry.setAttribute('position', new THREE.BufferAttribute(filamentPositions, 3).setUsage(THREE.DynamicDrawUsage));
filamentGeometry.setAttribute('color', new THREE.BufferAttribute(filamentColors, 3).setUsage(THREE.DynamicDrawUsage));
const filamentFade = {value: 0};
const filamentTint = {value: new THREE.Vector3(.38, .69, 1)};
const filaments = new THREE.LineSegments(filamentGeometry, new THREE.ShaderMaterial({
  vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  uniforms: {fade: filamentFade, trailTint: filamentTint},
  vertexShader: `
    varying float intensity;
    void main() {
      intensity = color.b;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `
    uniform float fade;
    uniform vec3 trailTint;
    varying float intensity;
    void main() { gl_FragColor = vec4(trailTint, fade * intensity); }`
}));
filaments.frustumCulled = false;
scene.add(filaments);
const trailCount = qualityLow ? 1650 : 2900;
const trail = points(trailCount, true);
const river = Array.from({length: trailCount}, (_, i) => {
  const lane = i % riverFilaments;
  const broad = i % 5 === 0 && i % 3 === 0;
  const marker = i % 34 === 0;
  const offset = (random() + random() - 1) * (broad ? 1.50 : .23);
  trail.color.set(marker ? [1, .86, .65] : lane === 0 ? [.75, .87, 1] : lane === 1 ? [.39, .67, 1] : [.52, .54, .97], i * 3);
  trail.style.set([marker ? 6 + 5 * random() : broad ? 6 + 5 * random() : 2.6 + 2.9 * random(), 0, 25 * random(), marker ? .70 : .02], i * 4);
  return {lane, broad, offset, speed: .17 + random() * .13, seed: random()};
});

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const cards = [];
const photoView = document.querySelector('#photo-view');
const photoFrame = document.querySelector('#photo-frame');
const focusedPhoto = document.querySelector('#focused-photo');
const photoRay = new THREE.Raycaster();
const photoPointer = new THREE.Vector2();
const photoProjection = new THREE.Vector3();
const orbitPosition = new THREE.Vector3();
const reducePhotoMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pointerOnStage = null, hoveredCard = null, photoFocus = null;
const cardGeometry = new THREE.PlaneGeometry(1.26, 1.66);
const faceGeometry = new THREE.PlaneGeometry(1.19, 1.54);
function setCards(photos) {
  resetPhotoInteraction();
  for (const card of cards) {
    scene.remove(card);
    card.material.dispose();
    card.children[0].material.map.dispose();
    card.children[0].material.dispose();
  }
  cards.length = 0;
  for (const photo of photos) {
    const frame = new THREE.Mesh(cardGeometry, new THREE.MeshBasicMaterial({color: 0xe7e3ee, transparent: true, depthWrite: false}));
    const face = new THREE.Mesh(faceGeometry, new THREE.MeshBasicMaterial({map: photo.map, transparent: true, depthWrite: false}));
    frame.userData.photo = photo;
    face.position.set(0, .032, .012);
    frame.add(face);
    scene.add(frame);
    cards.push(frame);
  }
}
async function decodePhoto(source) {
  const isLocal = source instanceof Blob;
  const url = isLocal ? URL.createObjectURL(source) : source;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    if (isLocal) URL.revokeObjectURL(url);
  }
}
function cropPhoto(image, width = 384, height = 496) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * ratio, h = image.naturalHeight * ratio;
  ctx.fillStyle = '#101727';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  return canvas;
}

let galleryRequest = 0;
async function showPhotos(entries) {
  const request = ++galleryRequest;
  const loaded = await Promise.allSettled(entries.map(async ({source, name}) => {
    if (typeof source === 'number') {
      const canvas = winterTexture(source);
      return {source, name, map: texture(canvas), aspect: canvas.width / canvas.height};
    }
    const image = await decodePhoto(source);
    return {source, name, map: texture(cropPhoto(image)), aspect: image.naturalWidth / image.naturalHeight};
  }));
  const photos = loaded.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  if (request === galleryRequest) setCards(photos);
  else for (const {map} of photos) map.dispose();
}

const params = new URLSearchParams(location.search);
const hints = {intro:'圣诞快乐', scatter:'星星正在汇聚', sleigh:'雪橇飞过夜空', crossing:'星光穿过分界线', tree:'圣诞树缓缓亮起', gallery:'照片与信件已展开'};
let phase = 'intro', phaseStart = 0, time = 0, demoStart = null, autoDemoHandled = false;
const handControl = document.querySelector('#hand-control');
const handPreviewToggle = document.querySelector('#hand-preview-toggle');
const handPreview = document.querySelector('#hand-preview');
const handPreviewFrame = document.querySelector('#hand-preview-frame');
const handPreviewVideo = document.querySelector('#hand-preview-video');
const handPreviewStatus = document.querySelector('#hand-preview-status');
const handPreviewMarkers = {
  right: document.querySelector('#hand-preview-right'),
  left: document.querySelector('#hand-preview-left'),
};
const gestureLabels = {open: '张开', fist: '握拳', neutral: '其他手势'};
let previewHands = null;
let stopHandCamera = null, handCameraStatus = '';
let tracked = false, trackingError = '', heldRight = null, heldSince = 0, anchor = .57;
let desiredTravel = 0, travel = 0, reveal = 0, orbit = 0, orbitAngle = 0;
let resetFrom = false;
let bothOpenSince = null;
let lastHandFrame = -Infinity;

const letterKey = 'christmas-particle-letter';
const sampleLetter = {
  title: '亲爱的你：',
  body: '今晚想把一句没来得及说的话，交给这些星星。\n\n和你在一起，有时候什么特别的事都没发生。我们聊着天，一起走一小段路，回到家之后，我还会想到你刚才讲的话，然后偷偷笑一下。\n\n今年圣诞节，我想和你拍一张照片。等到明年再翻出来，看看那天的我们笑成了什么样。\n\n圣诞快乐。我喜欢你。',
  signature: '想陪你过很多个圣诞节的人'
};
async function loadLetter() {
  try {
    const saved = JSON.parse(localStorage.getItem(letterKey));
    if (typeof saved?.body === 'string' && saved.body.trim()) return {
      title: typeof saved.title === 'string' ? saved.title.slice(0, 40) : '',
      body: saved.body.slice(0, 1800),
      signature: typeof saved.signature === 'string' ? saved.signature.slice(0, 40) : ''
    };
  } catch (error) {
    console.warn('Unable to load the saved letter', error);
  }
  try {
    const response = await fetch('/api/letter', {cache: 'no-store'});
    if (response.ok) {
      const shared = await response.json();
      if (shared?.body) return shared;
    }
  } catch (error) {
    console.warn('Unable to load the packaged letter', error);
  }
  return sampleLetter;
}
let letter = await loadLetter();
const letterEditor = document.querySelector('#letter-editor');
const letterForm = document.querySelector('#letter-form');
const letterFields = letterForm.elements;
const letterPager = document.querySelector('#letter-pager');
const pageLabel = document.querySelector('#letter-page-label');
const prevPage = document.querySelector('#letter-previous');
const nextPage = document.querySelector('#letter-next');
const letterLimit = qualityLow ? 8200 : 15000;
const letters = points(letterLimit, true, .76);
letters.mesh.renderOrder = 33;
letters.mesh.visible = false;
const letterPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, depthTest: false, opacity: 0
}));
letterPlane.visible = false;
letterPlane.renderOrder = 32;
scene.add(letterPlane);
const letterTargets = new Float32Array(letterLimit * 2);
const letterMotions = new Float32Array(letterLimit * 4);
let paper = null, paperLayout = null, paperPage = 0, paperDirty = true, paperSettled = false;
let letterStarted = 0, letterParticleCount = 0, letterScale = 1;

function updateLetterPager(active) {
  letterPager.hidden = !active || !paperLayout || paperLayout.pages.length <= 1;
  if (letterPager.hidden) return;
  pageLabel.textContent = `${paperPage + 1} / ${paperLayout.pages.length}`;
  prevPage.disabled = paperPage === 0;
  nextPage.disabled = paperPage === paperLayout.pages.length - 1;
}
function invalidateLetter(resetPage = false) {
  if (resetPage) paperPage = 0;
  paperDirty = true;
  paperSettled = false;
}
function turnLetterPage(direction) {
  if (phase !== 'gallery' || !paperLayout) return;
  paperPage = clamp(paperPage + direction, 0, paperLayout.pages.length - 1);
  letterStarted = time;
  invalidateLetter();
}
prevPage.addEventListener('click', () => turnLetterPage(-1));
nextPage.addEventListener('click', () => turnLetterPage(1));
addEventListener('resize', () => invalidateLetter());
document.querySelector('#edit-letter').addEventListener('click', () => {
  resetPhotoInteraction();
  for (const key of Object.keys(sampleLetter)) letterFields.namedItem(key).value = letter[key];
  letterFields.namedItem('body').setCustomValidity('');
  letterEditor.showModal();
});
document.querySelector('#cancel-letter').addEventListener('click', () => letterEditor.close());
letterFields.namedItem('body').addEventListener('input', event => event.target.setCustomValidity(''));
letterForm.addEventListener('submit', event => {
  event.preventDefault();
  const body = letterFields.namedItem('body');
  if (!body.value.trim()) {
    body.setCustomValidity('请输入要展示的信件正文。');
    body.reportValidity();
    return;
  }
  letter = Object.fromEntries(Object.keys(sampleLetter).map(key => [key, letterFields.namedItem(key).value.trim()]));
  try {
    localStorage.setItem(letterKey, JSON.stringify(letter));
  } catch (error) {
    console.warn('Unable to save the letter in this browser', error);
  }
  letterEditor.close();
  letterStarted = time;
  invalidateLetter(true);
});

function prepareLetter() {
  const paneWidth = stage.clientWidth * .5;
  const width = Math.floor(Math.min(670, paneWidth * .84));
  const maxHeight = Math.floor(Math.min(685, stage.clientHeight - (stage.clientWidth <= 650 ? 146 : 158)));
  paperLayout = letterLayout(letter, Math.max(70, width), Math.max(130, maxHeight));
  paperPage = Math.min(paperPage, paperLayout.pages.length - 1);
  const letterTint = appearance.letter === appearanceDefaults.letter ? null : appearance.letter;
  paper = paintLetter(paperLayout, paperPage, letterTint);
  letterPlane.material.map?.dispose();
  letterPlane.material.map = texture(paper.canvas);
  letterPlane.material.needsUpdate = true;
  letterScale = (camera.right - camera.left) / stage.clientWidth;
  letterPlane.position.set(camera.left * .5, letterScale * 7, 11.5);
  letterPlane.scale.set(paper.width * letterScale, paper.height * letterScale, 1);
  const left = letterPlane.position.x - letterPlane.scale.x / 2;
  const top = letterPlane.position.y + letterPlane.scale.y / 2;
  const markCount = paper.marks.length / 5;
  letterParticleCount = Math.min(letterLimit, Math.max(2700, Math.floor(markCount * .58)));
  letters.geometry.setDrawRange(0, letterParticleCount);
  const rng = randomSource(19357 + paperPage * 971);
  for (let i = 0; i < letterParticleCount; i++) {
    const mark = Math.floor(rng() * markCount) * 5;
    const row = paper.marks[mark + 1];
    const target = i * 2, motion = i * 4;
    letterTargets[target] = left + paper.marks[mark] * letterPlane.scale.x;
    letterTargets[target + 1] = top - row * letterPlane.scale.y;
    const cluster = i % 7;
    letterMotions[motion] = (cluster + mix(.19, .81, rng())) / 7;
    letterMotions[motion + 1] = rng();
    letterMotions[motion + 2] = row * 1.04 + rng() * .42;
    letterMotions[motion + 3] = .98 + rng() * .83;
    const warm = !letterTint && i % 7 === 0;
    letters.color.set(warm ? [1, .66, .48] : paper.marks.slice(mark + 2, mark + 5), i * 3);
    letters.style.set([2.0, 0, rng() * 40, i % 67 === 0 ? .9 : .04], i * 4);
  }
  letters.geometry.attributes.color.needsUpdate = true;
  paperDirty = false;
  updateLetterPager(true);
}

function renderLetter() {
  const active = phase === 'gallery';
  if (!active) {
    letters.mesh.visible = letterPlane.visible = false;
    if (!letterPager.hidden) updateLetterPager(false);
    return;
  }
  if (paperDirty) prepareLetter();
  letters.mesh.visible = letterPlane.visible = true;
  if (paperSettled) return;
  const age = time - letterStarted;
  letterPlane.material.opacity = .88 * smooth((age - 2.13) / 1.18);
  const pane = -camera.left;
  const inset = Math.min(.14, pane * .04);
  for (let i = 0; i < letterParticleCount; i++) {
    const target = i * 2, motion = i * 4, j = i * 3;
    const seed = letterMotions[motion + 1];
    const t = clamp((age - letterMotions[motion + 2]) / letterMotions[motion + 3]);
    const reach = 1 - (1 - t) ** 2.55;
    const swirl = Math.sin(t * Math.PI);
    const launch = camera.left + pane * letterMotions[motion];
    const fromY = camera.bottom - letterScale * (10 + 45 * seed);
    const driftX = swirl * pane * .15 * Math.sin(t * 4.4 + i * 2.39996);
    const driftY = swirl * letterScale * (16 + 100 * seed) * Math.sin(t * 3.7 + seed * Math.PI);
    letters.position[j] = clamp(mix(launch, letterTargets[target], reach) + driftX, camera.left + inset, -inset);
    letters.position[j + 1] = mix(fromY, letterTargets[target + 1], reach) + driftY;
    letters.position[j + 2] = 12 + seed * .9;
    letters.style[motion] = mix(2.35 + 3.94 * seed ** 2, 1.8 + seed * .61, smooth((t - .52) / .48));
    letters.style[motion + 1] = smooth(t / .1) * mix(.64 + .39 * seed ** 1.4, .26 + .37 * seed, smooth((t - .52) / .48));
  }
  letters.geometry.attributes.position.needsUpdate = true;
  letters.geometry.attributes.style.needsUpdate = true;
  paperSettled = age > 3.32;
}

function updateLabels() {
  status.textContent = demoStart !== null ? '自动演示' : handCameraStatus || (tracked ? '摄像头已连接' : trackingError || '点击「自动演示」查看贺卡');
  hint.textContent = appearancePreview ? '正在预览外观' : hints[phase];
}
function enter(next) {
  if (['intro', 'scatter', 'sleigh'].includes(next)) origin.set(main.position);
  if (next === 'crossing') {
    releaseTime.fill(-1);
    previousCrossing = 0;
  }
  if (next !== 'gallery') resetPhotoInteraction();
  resetFrom = next === 'intro';
  phase = next;
  phaseStart = time;
  bothOpenSince = null;
  if (next === 'gallery') {
    letterStarted = time;
    invalidateLetter(true);
  }
  updateLabels();
}
function restart(play = false) {
  demoStart = play ? time : null;
  travel = desiredTravel = reveal = orbit = orbitAngle = 0;
  clearHandHistory();
  enter('intro');
}

function clearHandHistory() {
  heldRight = null;
  heldSince = 0;
  bothOpenSince = null;
  lastHandFrame = -Infinity;
}

function setHandControl(active) {
  handControl.textContent = active ? '关闭手势' : '手势控制';
  handControl.setAttribute('aria-pressed', String(active));
  updateLabels();
}

function renderHandPreview() {
  if (handPreview.hidden) return;
  const live = Boolean(handPreviewVideo.srcObject && handPreviewVideo.readyState >= 2);
  handPreviewFrame.toggleAttribute('data-live', live);
  if (live) handPreviewFrame.style.setProperty('--camera-aspect', handPreviewVideo.videoWidth / handPreviewVideo.videoHeight);
  const hands = live ? previewHands : null;
  for (const [side, marker] of Object.entries(handPreviewMarkers)) {
    const hand = hands?.find(item => item.label === side);
    const visible = Number.isFinite(hand?.x) && Number.isFinite(hand?.y);
    marker.hidden = !visible;
    if (visible) {
      marker.style.left = `${clamp(hand.x) * 100}%`;
      marker.style.top = `${clamp(hand.y) * 100}%`;
    }
  }
  let message = handCameraStatus || '摄像头已关闭';
  if (tracked && !stopHandCamera && !handCameraStatus) {
    message = 'Python 正在直接使用摄像头。用浏览器模式启动后可查看画面。';
  } else if (live && !hands) {
    message = '画面已连接，正在启动手势识别…';
  } else if (hands?.length) {
    message = hands.map(hand => `${hand.label === 'right' ? '右手' : '左手'} ${gestureLabels[hand.gesture]}（画面${hand.x >= .5 ? '右' : '左'}侧）`).join(' · ');
  } else if (hands) {
    message = '未检测到手，请把整只手放进画面。';
  }
  if (handPreviewStatus.textContent !== message) handPreviewStatus.textContent = message;
}

function showHandPreview(visible) {
  handPreview.hidden = !visible;
  handPreviewToggle.setAttribute('aria-expanded', String(visible));
  if (visible) renderHandPreview();
}

function stopBrowserHands() {
  stopHandCamera?.();
  stopHandCamera = null;
  previewHands = null;
  handCameraStatus = '';
  clearHandHistory();
  setHandControl(false);
  renderHandPreview();
}

function enableHandControl() {
  if (window.CARD_CONFIG?.handDisabled) {
    handCameraStatus = '网页版不支持手势控制，请点击「自动演示」查看贺卡';
    setHandControl(false);
    updateLabels();
    return;
  }
  autoDemoHandled = true;
  restart();
  if (tracked) return;
  handCameraStatus = '正在连接摄像头';
  setHandControl(true);
  stopHandCamera = startHandCamera(handPreviewVideo, hands => {
    if (handCameraStatus !== '摄像头已连接') {
      handCameraStatus = '摄像头已连接';
      updateLabels();
    }
    previewHands = hands;
    renderHandPreview();
    if (!appearancePreview && !letterEditor.open && demoStart === null) updateHands(hands);
  }, error => {
    stopHandCamera = null;
    previewHands = null;
    handCameraStatus = error;
    clearHandHistory();
    setHandControl(false);
    renderHandPreview();
  });
  renderHandPreview();
}

function playDemo() {
  autoDemoHandled = true;
  showHandPreview(false);
  stopBrowserHands();
  restart(true);
}

handControl.addEventListener('click', () => {
  if (stopHandCamera) stopBrowserHands();
  else enableHandControl();
});
handPreviewToggle.addEventListener('click', () => {
  const opening = handPreview.hidden;
  showHandPreview(opening);
  if (opening && !stopHandCamera && !tracked) enableHandControl();
});
document.querySelector('#hand-preview-close').addEventListener('click', () => {
  showHandPreview(false);
  handPreviewToggle.focus();
});
handPreviewVideo.addEventListener('loadeddata', renderHandPreview);
handPreviewVideo.addEventListener('resize', renderHandPreview);
addEventListener('pagehide', stopBrowserHands);
document.querySelector('#demo').addEventListener('click', playDemo);
document.querySelector('#reset').addEventListener('click', () => restart());
function fullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
    if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    return;
  }
  document.documentElement.requestFullscreen().then(() => {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  }).catch(console.warn);
}
document.querySelector('#fullscreen').addEventListener('click', fullscreen);
addEventListener('keydown', event => {
  if (appearancePreview || letterEditor.open || event.target.matches?.('input, select') || event.repeat) return;
  if (event.code === 'Space' && event.target === document.body) { event.preventDefault(); playDemo(); }
  if (event.code === 'KeyF') fullscreen();
  if (event.code === 'KeyR') restart();
});

// The camera service mirrors X once, so a rightward motion increases X.
function updateHands(hands) {
  const now = performance.now();
  if (now - lastHandFrame > 1500) clearHandHistory();
  lastHandFrame = now;
  const right = hands.find(hand => hand.label === 'right');
  const left = hands.find(hand => hand.label === 'left');
  const gesture = right && right.x >= .47 ? right.gesture : null;
  if (gesture !== heldRight) { heldRight = gesture; heldSince = now; }
  const stable = now - heldSince >= 95;
  if (phase === 'intro' && stable && gesture === 'open' && right.x >= .52) enter('scatter');
  if (phase === 'scatter' && stable && gesture === 'fist') {
    anchor = right.x;
    enter('sleigh');
  }
  if (phase === 'sleigh' && gesture === 'fist') {
    const span = clamp((.95 - anchor) * .68, .024, .25);
    desiredTravel = Math.max(desiredTravel, clamp((right.x - anchor) / span));
  }
  const simultaneous = phase === 'tree' && left?.gesture === 'open' && right?.gesture === 'open';
  if (!simultaneous) bothOpenSince = null;
  if (simultaneous) {
    bothOpenSince ??= now;
    if (now - bothOpenSince >= 170) enter('gallery');
  }
}
async function poll() {
  try {
    const response = await fetch('/api/state', { cache: 'no-store' });
    const state = await response.json();
    const changed = tracked !== state.available || trackingError !== state.error;
    tracked = state.available;
    trackingError = state.error;
    if (!appearancePreview && state.demo && !autoDemoHandled) playDemo();
    if (!stopHandCamera && !appearancePreview && !letterEditor.open && demoStart === null && tracked) updateHands(state.hands);
    if (changed) {
      updateLabels();
      renderHandPreview();
    }
    if (!state.native && (!state.demo || autoDemoHandled)) return;
  } catch {
    trackingError = '手势服务未连接';
    if (!stopHandCamera) clearHandHistory();
    tracked = false;
    updateLabels();
  }
  setTimeout(poll, 65);
}

function timeline(delta) {
  if (demoStart !== null) {
    const t = time - demoStart;
    if (phase === 'intro' && t >= 2.65) enter('scatter');
    if (phase === 'scatter' && t >= 4.55) enter('sleigh');
    if (phase === 'sleigh') desiredTravel = smooth((t - 5.62) / 3.25);
  }
  travel += (desiredTravel - travel) * (1 - Math.exp(-delta * 5.9));
  const elapsed = time - phaseStart;
  if (phase === 'sleigh' && travel > .975 && elapsed > 1.0) enter('crossing');
  if (phase === 'crossing' && elapsed >= crossingEnd) enter('tree');
  if (phase === 'tree' && demoStart !== null && time - demoStart >= 16.25) enter('gallery');
}

function updateFlight(elapsed) {
  const crossing = phase === 'crossing' ? clamp(elapsed / flightEnd) : 0;
  if (phase === 'sleigh') flightAge = elapsed;
  else flightAge += Math.max(0, elapsed - previousCrossing);
  const drive = travel + crossing * .38;
  const drift = Math.sin(flightAge * 2.02) * .13 + Math.sin(flightAge * 4.04 + .7) * .028;
  flightX = LEFT + handTravel * travel + flightDistance * (.24 * crossing + .76 * smooth(crossing));
  flightY = drift + .61 * drive + Math.sin(crossing * Math.PI) * .45;
  flightPitch = .019 + .020 * Math.cos(flightAge * 2.02) + .043 * Math.sin(crossing * TAU * .65);
}

function renderParticles(elapsed) {
  const pos = main.position, col = main.color, sizes = main.style;
  const rotation = time * .13;
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  const crossing = phase === 'crossing';
  const flying = crossing || phase === 'sleigh';
  const assembled = phase === 'tree' || phase === 'gallery';
  reveal = crossing ? clamp((elapsed - 1.17) / (crossingEnd - 1.17)) : Number(assembled);
  if (flying) updateFlight(elapsed);
  const pitchCos = Math.cos(flightPitch), pitchSin = Math.sin(flightPitch);
  const stride = flightAge * 7.1;
  const deerStride = Math.sin(stride), leadStride = Math.sin(stride - 1.18);
  const activeColors = phase === 'intro' || phase === 'scatter' ? introColors : baseColor;
  const settle = phase === 'scatter' ? 1 - Math.exp(-elapsed * 3.35) : smooth(elapsed / (phase === 'sleigh' ? .96 : .67));
  for (let i = 0; i < count; i++) {
    const j = i * 3, seed = shapes.phases[i];
    let x, y, z, colorR = activeColors[j], colorG = activeColors[j + 1], colorB = activeColors[j + 2];
    let light = .24 + .74 * seed ** 1.35, size = originalSize[i];
    if (phase === 'intro') {
      x = shapes.intro[j] + Math.sin(time * 1.33 + seed * 36) * .023;
      y = shapes.intro[j + 1] + Math.cos(time * 1.14 + seed * 41) * .023;
      z = shapes.intro[j + 2];
      size *= .83;
      if (resetFrom) { x = mix(origin[j], x, settle); y = mix(origin[j + 1], y, settle); z = mix(origin[j + 2], z, settle); }
    } else if (phase === 'scatter') {
      const u = clamp(shapes.scatter[j] + Math.sin(seed * 19 + time * .8) * .024);
      const v = clamp(shapes.scatter[j + 1] + Math.cos(seed * 22 + time * .91) * .026);
      x = mix(origin[j], mix(camera.left + .06, -.08, u), settle);
      y = mix(origin[j + 1], mix(camera.bottom + .08, camera.top - .08, v), settle);
      z = mix(origin[j + 2], shapes.scatter[j + 2], settle);
      light *= .82 + .41 * Math.sin(u * 17 + v * 9 + time * 1.5) ** 2;
    } else {
      let progress = Number(assembled);
      if (flying) {
        const localX = shapes.sleigh[j], localY = shapes.sleigh[j + 1];
        const reindeer = smooth((localX + .47) / .83);
        const leg = shapes.gaitWeights[j], legSide = shapes.gaitWeights[j + 1], lead = shapes.gaitWeights[j + 2];
        const gait = mix(deerStride, leadStride, lead) * reindeer;
        const gaitX = localX + gait * leg * legSide * .26;
        const gaitY = localY + gait * (.032 + leg * legSide * .125) + reindeer * .043 * Math.cos(stride * .5 + lead);
        x = flightX + gaitX * pitchCos - gaitY * pitchSin;
        y = flightY + gaitX * pitchSin + gaitY * pitchCos;
        z = shapes.sleigh[j + 2] + gait * leg * .11;
        const paint = shapes.sleighLight[i];
        const colorWeight = phase === 'sleigh' ? settle : 1;
        colorR = mix(colorR, shapes.sleighColors[j], colorWeight);
        colorG = mix(colorG, shapes.sleighColors[j + 1], colorWeight);
        colorB = mix(colorB, shapes.sleighColors[j + 2], colorWeight);
        light *= .45 + .83 * paint;
        size *= .82 + .22 * paint;
        if (!crossing) {
          x = mix(origin[j], x, settle); y = mix(origin[j + 1], y, settle); z = mix(origin[j + 2], z, settle);
        } else if (releaseTime[i] < 0 && x >= 0) {
          // The last visible sleigh position and the first position beyond the divider locate contact.
          const previousX = pos[j];
          const contact = previousX < 0 && x > previousX ? clamp(-previousX / (x - previousX)) : 0;
          releaseTime[i] = mix(previousCrossing, elapsed, contact);
          releaseFrom[j + 1] = mix(pos[j + 1], y, contact);
          releaseFrom[j + 2] = mix(pos[j + 2], z, contact);
        }
      }
      if (assembled || (crossing && releaseTime[i] >= 0)) {
        const tx = shapes.tree[j], tz = shapes.tree[j + 2];
        const treeX = RIGHT + tx * cos - tz * sin, treeZ = tz * cos + tx * sin;
        const treeY = shapes.tree[j + 1] + Math.sin(time * 1.1 + seed * 31) * .029;
        if (assembled) {
          x = treeX; y = treeY; z = treeZ;
        } else {
          const age = elapsed - releaseTime[i];
          const strand = i % 5;
          const reach = .90 + seed * .30;
          const path = clamp(age / reach);
          const remain = 1 - path;
          const poolX = RIGHT - .61 + (seed - .5) * 1.3;
          const poolZ = (strand - 2) * .51;
          const sourceY = releaseFrom[j + 1];
          x = 3 * remain ** 2 * path * (1.0 + seed * .30) + 3 * remain * path ** 2 * (poolX - .82) + path ** 3 * poolX;
          y = remain ** 3 * sourceY + 3 * remain ** 2 * path * (sourceY + .72 + strand * .21) +
            3 * remain * path ** 2 * (BASE + .19 + strand * .17) + path ** 3 * BASE;
          z = mix(releaseFrom[j + 2], poolZ, path) + Math.sin(path * Math.PI) * (strand - 2) * .41;
          const level = clamp((treeY - BASE) / HEIGHT);
          const riseStart = Math.max(releaseTime[i] + reach - .10, 1.10 + level * 2.65 + seed * .27);
          const rise = smooth((elapsed - riseStart) / (.70 + seed * .18));
          const curl = Math.sin(rise * Math.PI) * (1 + .23 * strand);
          x = mix(x, treeX, rise) - curl * Math.cos(rotation + seed * TAU) * .67;
          y = mix(y, treeY, rise);
          z = mix(z, treeZ, rise) + curl;
          progress = rise;
          colorR = mix(.67, .87, seed); colorG = .79 + .15 * seed; colorB = 1;
          light = mix(light, (.42 + .47 * seed) * (.50 + Math.sin(path * Math.PI) * .49 + .34 * rise), smooth(age / .20));
        }
        colorR = mix(colorR, treeColors[j], progress);
        colorG = mix(colorG, treeColors[j + 1], progress);
        colorB = mix(colorB, treeColors[j + 2], progress);
        const depth = clamp(.70 + .39 * (treeZ / 4.25));
        light = mix(light, (.34 + .61 * seed ** .93) * depth, progress);
        size = mix(size, originalSize[i] * (.91 + .19 * depth), progress);
      }
    }
    pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    col[j] = colorR; col[j + 1] = colorG; col[j + 2] = colorB;
    sizes[i * 4] = size;
    sizes[i * 4 + 1] = light;
  }
  if (crossing) previousCrossing = elapsed;
  for (const attribute of Object.values(main.geometry.attributes)) attribute.needsUpdate = true;
}

function renderBackground() {
  const winter = appearance.backgroundEffect === 'snow-meteors';
  snow.visible = meteorTrails.visible = meteorTips.mesh.visible = winter;
  fireworks.mesh.visible = appearance.backgroundEffect === 'fireworks';
  if (winter) renderMeteors();
  if (fireworks.mesh.visible) renderFireworks();
}

function renderMeteors() {
  const width = stage.clientWidth, height = stage.clientHeight;
  const pixel = (camera.right - camera.left) / width;
  const margin = Math.min(width * .032, height * .06);
  const slope = .54;
  const direction = Math.hypot(1, slope);
  for (let i = 0; i < meteorCount; i++) {
    const isLeft = i < leftMeteorCount;
    // Stagger launches on each side so several trails stay visible together.
    const offset = isLeft ? i / leftMeteorCount : (i - leftMeteorCount + .43) / (meteorCount - leftMeteorCount);
    const age = time / meteorCycle + offset;
    const cycle = Math.floor(age);
    const seconds = (age - cycle) * meteorCycle;
    const flight = clamp(seconds / meteorFlight);
    const brake = clamp((flight - .78) / .22);
    const progress = (flight - .11 * brake * brake) / .89;
    const fade = clamp((seconds - meteorFlight - meteorRest) / meteorFade);
    const erase = mix(-.08, 1.08, fade);
    const appear = smooth(seconds / .12);
    const headLight = appear * (1 - smooth((fade - .78) / .22));
    const seed = i * 5.93 + cycle * 2.319;
    const distance = Math.min(width * (.35 + .14 * (.5 + .5 * Math.sin(seed * .77))), height * .76);
    const drop = distance * slope;
    const center = clamp(width * (.5 + (isLeft ? -1 : 1) * (.228 + .065 * Math.sin(seed * 1.93))),
      margin + distance / 2, width - margin - distance / 2);
    const top = Math.min(height * (.082 + (i % 4) * .133 + .088 * (.5 + .5 * Math.sin(seed))), height - drop - margin);
    const startX = (center + distance / 2 - width / 2) * pixel;
    const startY = (height / 2 - top) * pixel;
    const x = startX - distance * progress * pixel;
    const y = startY - drop * progress * pixel;
    // A CSS centimeter is 96 / 2.54 pixels. Measure along the diagonal.
    const tailLength = 2.5 * 96 / 2.54;
    const tailProgress = Math.max(0, progress - tailLength / (distance * direction));
    const tailX = startX - distance * tailProgress * pixel;
    const tailY = startY - drop * tailProgress * pixel;
    const thickness = pixel * (3.65 + 1.55 * Math.sin(seed) ** 2);
    const normalX = slope / direction * thickness;
    const normalY = -thickness / direction;
    for (let vertex = 0; vertex < 6; vertex++) {
      const [along, across] = corners[vertex];
      const point = i * 6 + vertex;
      meteorPositions[point * 3] = mix(tailX, x, along) + across * normalX;
      meteorPositions[point * 3 + 1] = mix(tailY, y, along) + across * normalY;
      meteorPositions[point * 3 + 2] = -11;
      meteorLights[point] = appear;
      meteorErases[point] = erase;
    }
    meteorTips.position.set([x, y, -10.9], i * 3);
    meteorTips.style[i * 4 + 1] = headLight * 1.23;
  }
  for (const name of ['position', 'light', 'erase']) meteorGeometry.attributes[name].needsUpdate = true;
  meteorTips.geometry.attributes.position.needsUpdate = true;
  meteorTips.geometry.attributes.style.needsUpdate = true;
}

function renderFireworks() {
  const backdropTime = demoStart === null ? time : time - demoStart;
  for (let b = 0; b < bursts.length; b++) {
    const burst = bursts[b];
    const age = (backdropTime - burst.time + 14.2) % 14.2;
    const centerX = burst.x * camera.right, centerY = burst.y * camera.top;
    const fade = (1 - smooth((age - .57) / 1.51)) * smooth(age / .12);
    for (let ray = 0; ray < raysPerBurst; ray++) {
      const {vx, vy, flicker} = burst.rays[ray];
      for (let tail = 0; tail < fireLength; tail++) {
        const i = (b * raysPerBurst + ray) * fireLength + tail;
        const t = Math.max(0, age - tail * .058);
        const drift = (1 - Math.exp(-1.44 * t)) / 1.44;
        fireworks.position[i * 3] = centerX + vx * drift;
        fireworks.position[i * 3 + 1] = centerY + vy * drift - .33 * t * t;
        fireworks.position[i * 3 + 2] = -12;
        fireworks.style[i * 4 + 1] = 1.54 * fade * (tail ? .57 * (1 - tail / fireLength) : .95) * (.61 + .39 * Math.sin(flicker * 28 + t * 18) ** 2);
      }
    }
  }
  fireworks.geometry.attributes.position.needsUpdate = true;
  fireworks.geometry.attributes.style.needsUpdate = true;
}

function riverHeight(u, lane) {
  return flightY * (.40 + .5 * u) - 3.59 + 2.96 * u +
    Math.sin(u * TAU * 1.42 - flightAge * 1.73 + lane * .18) * (.16 + .17 * (1 - u)) +
    Math.sin(u * TAU * 2.18 + lane * 1.24) * .15 + (lane - 2) * .15 * (.56 + (1 - u) * .74);
}

function riverEnvelope(x, u) {
  return smooth(u / .24) * smooth((1 - u) / .14) * (1 - smooth((x + .09) / .78));
}

function renderDetails(elapsed, delta) {
  renderBackground();
  const flight = phase === 'sleigh' ? smooth((elapsed - .29) / .80) : phase === 'crossing' ? 1 - smooth((elapsed - 2.38) / 1.43) : 0;
  filaments.visible = trail.mesh.visible = flight > .001;
  filamentFade.value = flight * .81;
  trail.opacity.value = flight;
  if (trail.mesh.visible) {
    const head = flightX + 4.72;
    for (let lane = 0; lane < riverFilaments; lane++) {
      for (let segment = 0; segment < filamentSamples; segment++) {
        for (let end = 0; end < 2; end++) {
          const u = (segment + end) / filamentSamples;
          const x = head - (1 - u) * 12.8;
          const wave = .24 + .76 * Math.sin(u * 17 + flightAge * 6.5 - lane * .41) ** 4;
          const light = riverEnvelope(x, u) * wave * (lane === 1 || lane === 3 ? .81 : .54);
          const j = (lane * filamentSamples * 2 + segment * 2 + end) * 3;
          filamentPositions[j] = x;
          filamentPositions[j + 1] = riverHeight(u, lane);
          filamentPositions[j + 2] = -1.55;
          filamentColors[j] = light * .31;
          filamentColors[j + 1] = light * .63;
          filamentColors[j + 2] = light;
        }
      }
    }
    filamentGeometry.attributes.position.needsUpdate = true;
    filamentGeometry.attributes.color.needsUpdate = true;
    for (let i = 0; i < trailCount; i++) {
      const {lane, broad, offset, speed, seed} = river[i];
      const u = (seed + 8000 - flightAge * speed) % 1;
      const x = head - (1 - u) * 12.8;
      const edge = riverEnvelope(x, u);
      const shimmer = .35 + .65 * Math.sin(u * 15 + flightAge * 5.9 + lane * .43) ** 4;
      const widen = .56 + (1 - u) * .74;
      trail.position[i * 3] = x;
      trail.position[i * 3 + 1] = riverHeight(u, lane) + offset * widen;
      trail.position[i * 3 + 2] = -1.2 + offset;
      trail.style[i * 4 + 1] = edge * (broad ? .14 : .82) * (.38 + .80 * shimmer);
    }
    trail.geometry.attributes.position.needsUpdate = true;
    trail.geometry.attributes.style.needsUpdate = true;
  }
  tree.visible = reveal > .002;
  if (tree.visible) {
    const fraction = clamp((reveal - .085) * 1.10);
    const sprouted = Math.floor(fraction * evergreen.positions.length / 6) * 2;
    foliage.rotation.y = -time * .13;
    foliage.material.opacity = smooth(reveal * 4) * (qualityLow ? .13 : .105);
    needles.setDrawRange(0, sprouted);
    garland.geometry.setDrawRange(0, Math.round(fraction * 2820));
    garland.opacity.value = .78;
    spiral.setDrawRange(0, Math.round(fraction * 950));
    garland.mesh.rotation.y = spiralLine.rotation.y = .36 * Math.sin(time * .52);
    dust.opacity.value = smooth(reveal * 3.7);
    floor.material.opacity = smooth(reveal * 3.5) * .76;
    let shown = 0;
    while (shown < 135 && ornamentLevels[shown] <= fraction) shown++;
    ornaments.geometry.setDrawRange(0, shown);
    baubles.rotation.y = ornaments.mesh.rotation.y = -time * .13;
    for (const ball of baubles.children) {
      const depth = Math.cos(baubles.rotation.y) * ball.position.z - Math.sin(baubles.rotation.y) * ball.position.x;
      ball.material.opacity = smooth((fraction - ball.userData.level) / .055) * (.32 + smooth((depth + .75) / 1.5) * .61);
    }
    star.material.opacity = smooth((reveal - .78) / .22) * (.88 + .12 * Math.sin(time * 2.4));
    star.scale.setScalar(1.9 + .16 * Math.sin(time * 2.4));
    greeting.material.opacity = smooth(reveal * 2.3);
  }
  orbit += ((phase === 'gallery' ? 1 : 0) - orbit) * (1 - Math.exp(-delta * 3.0));
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i], angle = orbitAngle + i / cards.length * TAU;
    const front = Math.sin(angle), spread = smooth((orbit - i * .021) / .82);
    card.visible = spread > .005 && card !== photoFocus?.card;
    if (spread <= .005 || card === hoveredCard) continue;
    const radius = 3.08 + (i % 2) * .48;
    const follow = card.userData.rejoining ? 1 - Math.exp(-delta * 10) : 1;
    orbitPosition.set(RIGHT + Math.cos(angle) * radius * spread, .23 + (i % 3 - 1) * 1.59 + .64 * Math.sin(angle + .24), 1.5 + front * 4.7);
    card.position.lerp(orbitPosition, follow);
    if (card.position.distanceToSquared(orbitPosition) < .0025) card.userData.rejoining = false;
    card.rotation.set(
      mix(card.rotation.x, .10 + front * .10, follow),
      mix(card.rotation.y, -.25 * Math.cos(angle), follow),
      mix(card.rotation.z, -.16 * Math.cos(angle + i), follow),
    );
    card.scale.setScalar(mix(card.scale.x, (.79 + .34 * (front + 1) / 2) * spread, follow));
    card.renderOrder = Math.floor(front * 450);
    card.children[0].renderOrder = card.renderOrder + 1;
    card.material.opacity = card.children[0].material.opacity = spread * (.54 + .46 * (front + 1) / 2);
  }
}

function pickPhoto(clientX, clientY) {
  if (phase !== 'gallery' || appearancePreview || photoFocus || letterEditor.open) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  if (clientX < rect.left + rect.width / 2 || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
  photoPointer.set((clientX - rect.left) * 2 / rect.width - 1, 1 - (clientY - rect.top) * 2 / rect.height);
  photoRay.setFromCamera(photoPointer, camera);
  if (hoveredCard && photoRay.intersectObject(hoveredCard, false).length) return hoveredCard;
  const visible = cards.filter(card => card.visible && card.material.opacity >= .18);
  for (const card of visible) card.updateMatrixWorld();
  const hits = photoRay.intersectObjects(visible, false);
  return hits.reduce((top, hit) => !top || hit.object.renderOrder > top.renderOrder ? hit.object : top, null);
}

function setHoveredCard(card) {
  if (card === hoveredCard) return;
  if (hoveredCard) hoveredCard.userData.rejoining = true;
  hoveredCard = card;
  renderer.domElement.style.cursor = card ? 'pointer' : '';
}

function clearPhotoFocus() {
  if (!photoFocus) return;
  if (photoFocus.objectUrl) URL.revokeObjectURL(photoFocus.objectUrl);
  focusedPhoto.removeAttribute('src');
  photoView.removeAttribute('data-open');
  photoView.hidden = true;
  photoFocus.card.visible = phase === 'gallery';
  photoFocus = null;
}

function resetPhotoInteraction() {
  pointerOnStage = null;
  setHoveredCard(null);
  clearPhotoFocus();
}

function openPhoto(card) {
  const {source, name, map, aspect} = card.userData.photo;
  const objectUrl = source instanceof Blob ? URL.createObjectURL(source) : null;
  const start = card.position.clone().project(camera);
  photoFocus = {card, objectUrl, start, scale: card.scale.x, angle: card.rotation.z, progress: 0, closing: false};
  card.userData.rejoining = false;
  hoveredCard = null;
  renderer.domElement.style.cursor = '';
  pointerOnStage = null;
  card.visible = false;
  focusedPhoto.alt = name;
  focusedPhoto.src = objectUrl ?? (typeof source === 'number' ? map.image.toDataURL() : source);
  photoFrame.style.setProperty('--photo-aspect', aspect);
  photoView.hidden = false;
  updatePhotoFocus(0);
  photoView.setAttribute('data-open', '');
}

function closePhoto() {
  if (!photoFocus || photoFocus.closing) return;
  photoFocus.closing = true;
  pointerOnStage = null;
  photoView.removeAttribute('data-open');
}

function updatePhotoFocus(delta) {
  if (!photoFocus) return;
  const {card, closing, start, scale, angle} = photoFocus;
  if (!closing && photoFocus.progress === 1) return;
  const step = reducePhotoMotion.matches ? 1 : delta / (closing ? .27 : .32);
  photoFocus.progress = clamp(photoFocus.progress + (closing ? -step : step));
  if (closing && photoFocus.progress === 0) {
    clearPhotoFocus();
    return;
  }
  if (photoFocus.progress === 1) {
    photoFrame.style.transform = '';
    return;
  }
  const t = smooth(photoFocus.progress);
  const from = closing ? photoProjection.copy(card.position).project(camera) : start;
  const x = (from.x - .5) * stage.clientWidth / 2;
  const y = -from.y * stage.clientHeight / 2;
  const pixel = stage.clientWidth / (camera.right - camera.left);
  const size = closing ? card.scale.x : scale;
  const fromScale = Math.min(cardGeometry.parameters.width * size * pixel / photoFrame.offsetWidth,
    cardGeometry.parameters.height * size * pixel / photoFrame.offsetHeight);
  const tilt = closing ? card.rotation.z : angle;
  photoFrame.style.transform = `translate(${x * (1 - t)}px, ${y * (1 - t)}px) rotate(${-tilt * (1 - t)}rad) scale(${mix(fromScale, 1, t)})`;
}

renderer.domElement.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  pointerOnStage = {x: event.clientX, y: event.clientY};
});
renderer.domElement.addEventListener('pointerleave', () => {
  pointerOnStage = null;
  setHoveredCard(null);
});
document.addEventListener('click', event => {
  if (photoFocus) {
    if (!photoFrame.contains(event.target)) closePhoto();
    return;
  }
  if (event.target !== renderer.domElement) return;
  const card = pickPhoto(event.clientX, event.clientY);
  if (card) openPhoto(card);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && photoFocus) closePhoto();
});

function update(delta) {
  if (appearancePreview) { renderAppearancePreview(delta); return; }
  time += delta;
  orbitAngle += delta * .0048 * appearance.photoSpeed;
  timeline(delta);
  renderFrame(delta);
  if (pointerOnStage) setHoveredCard(pickPhoto(pointerOnStage.x, pointerOnStage.y));
  updatePhotoFocus(delta);
}
function renderFrame(delta) {
  clockUniform.value = time;
  renderParticles(time - phaseStart);
  renderDetails(time - phaseStart, delta);
  renderLetter();
}
const appearanceColorLabels = {
  sky: '背景夜空', intro: '开场文字', letter: '信件字体', leaves: '树叶与针叶', lights: '树上灯带',
  star: '树顶星', ornaments: '挂饰', trail: '雪橇星河', fireworks: '粒子烟花'
};
function colorTriplet(hex) {
  return [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
}
function tintPoints(layer, key) {
  layer.tintMix.value = appearance[key] === appearanceDefaults[key] ? 0 : .92;
  layer.tintColor.value.fromArray(colorTriplet(appearance[key]));
}
function recolor(output, source, key, weight) {
  if (appearance[key] === appearanceDefaults[key]) { output.set(source); return; }
  const [r, g, b] = colorTriplet(appearance[key]);
  for (let i = 0; i < source.length; i += 3) {
    const value = Math.max(source[i], source[i + 1], source[i + 2]);
    output[i] = mix(source[i], r * value, weight);
    output[i + 1] = mix(source[i + 1], g * value, weight);
    output[i + 2] = mix(source[i + 2], b * value, weight);
  }
}
function applyAppearance(theme) {
  const old = appearance;
  appearance = {...theme};
  if (old.brightness !== theme.brightness) stage.style.setProperty('--scene-brightness', theme.brightness / 100);
  if (old.sky !== theme.sky) {
    stage.toggleAttribute('data-tinted', theme.sky !== appearanceDefaults.sky);
    stage.style.setProperty('--sky-tint', theme.sky);
  }
  if (old.intro !== theme.intro) {
    recolor(introColors, baseColor, 'intro', .94);
    greeting.material.color.set(theme.intro === appearanceDefaults.intro ? '#ffffff' : theme.intro);
  }
  if (old.leaves !== theme.leaves) {
    recolor(treeColors, shapes.treeColors, 'leaves', .93);
    recolor(needles.attributes.color.array, evergreen.colors, 'leaves', .95);
    needles.attributes.color.needsUpdate = true;
  }
  if (old.lights !== theme.lights) {
    tintPoints(garland, 'lights');
    spiralLine.material.color.set(theme.lights);
  }
  if (old.star !== theme.star) star.material.color.set(theme.star === appearanceDefaults.star ? '#ffffff' : theme.star);
  if (old.ornaments !== theme.ornaments) {
    tintPoints(ornaments, 'ornaments');
    for (const ball of baubles.children) ball.material.color.set(theme.ornaments === appearanceDefaults.ornaments ? '#ffffff' : theme.ornaments);
  }
  if (old.trail !== theme.trail) {
    tintPoints(trail, 'trail');
    filamentTint.value.fromArray(theme.trail === appearanceDefaults.trail ? [.38, .69, 1] : colorTriplet(theme.trail));
  }
  if (old.fireworks !== theme.fireworks) tintPoints(fireworks, 'fireworks');
  if (old.letter !== theme.letter) invalidateLetter();
}

const maxPhotos = 12;
const builtInPhotos = Array.from({length: 7}, (_, i) => ({name: `冬景 ${i + 1}`, source: i}));
let defaultPhotos = builtInPhotos;
let savedTheme = {...appearanceDefaults}, savedPhotos = null, editorDraft = null;
let dbPromise;
function appearanceDatabase() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('christmas-particle-settings', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('settings');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}
async function readAppearance() {
  const db = await appearanceDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('settings').objectStore('settings').get('appearance');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeAppearance(record) {
  const db = await appearanceDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    transaction.objectStore('settings').put(record, 'appearance');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
}

const appearancePanel = document.querySelector('#appearance');
const appearanceButton = document.querySelector('#edit-appearance');
const appearanceColors = document.querySelector('#appearance-colors');
const previewButtons = [...document.querySelectorAll('#preview-modes button')];
const photoInput = document.querySelector('#files');
const photoList = document.querySelector('#photo-list');
const photoSummary = document.querySelector('#photo-summary');
const photoAdd = document.querySelector('#photos-add');
const photoReplace = document.querySelector('#photos-replace');
const photoDefault = document.querySelector('#photos-default');
const photoSpeed = document.querySelector('#photo-speed');
const speedValue = document.querySelector('#photo-speed-value');
const brightness = document.querySelector('#scene-brightness');
const brightnessValue = document.querySelector('#scene-brightness-value');
const backgroundEffect = document.querySelector('#background-effect');
const saveAppearance = document.querySelector('#appearance-save');
const cancelAppearance = document.querySelector('#appearance-cancel');
const closeAppearance = document.querySelector('#appearance-close');
const appearanceMessage = document.querySelector('#appearance-message');
const appearanceFieldsets = [...appearancePanel.querySelectorAll('fieldset')];
const defaultColors = document.querySelector('#appearance-default');
const colorInputs = new Map();
const builtInThumbnails = new Map();
let thumbnailURLs = [];
let photoReplacement = null;
let photosLoading = false, appearanceSaving = false;

for (const [key, labelText] of Object.entries(appearanceColorLabels)) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'color'; input.name = key;
  label.append(input, labelText);
  appearanceColors.append(label);
  colorInputs.set(key, input);
  input.addEventListener('input', () => {
    editorDraft.theme[key] = input.value;
    applyAppearance(editorDraft.theme);
    if (key === 'intro') selectAppearanceView('intro');
    else if (key === 'trail') selectAppearanceView('sleigh');
    else if (key !== 'sky' && key !== 'fireworks') selectAppearanceView('gallery');
  });
}
function showAppearanceValues() {
  for (const [key, input] of colorInputs) input.value = editorDraft.theme[key];
  photoSpeed.value = editorDraft.theme.photoSpeed;
  speedValue.value = `${editorDraft.theme.photoSpeed / 100}×`;
  brightness.value = editorDraft.theme.brightness;
  brightnessValue.value = `${editorDraft.theme.brightness}%`;
  backgroundEffect.value = editorDraft.theme.backgroundEffect;
}
function currentPhotos() {
  return editorDraft.photos ?? defaultPhotos;
}
function cleanThumbnails() {
  photoList.replaceChildren();
  for (const url of thumbnailURLs) URL.revokeObjectURL(url);
  thumbnailURLs = [];
}
function thumbnailSource(source) {
  if (source instanceof Blob) {
    const url = URL.createObjectURL(source);
    thumbnailURLs.push(url);
    return url;
  }
  if (typeof source === 'string') return source;
  if (!builtInThumbnails.has(source)) builtInThumbnails.set(source, winterTexture(source).toDataURL());
  return builtInThumbnails.get(source);
}
function showPhotoList() {
  cleanThumbnails();
  const entries = currentPhotos();
  photoSummary.textContent = `${entries.length} / ${maxPhotos} 张`;
  photoAdd.disabled = photosLoading || appearanceSaving || entries.length >= maxPhotos;
  photoReplace.disabled = photoDefault.disabled = photosLoading || appearanceSaving;
  saveAppearance.disabled = photosLoading || appearanceSaving;
  for (let i = 0; i < entries.length; i++) {
    const photo = entries[i];
    const item = document.createElement('li');
    const thumb = document.createElement('img');
    thumb.alt = photo.name; thumb.title = photo.name;
    thumb.src = thumbnailSource(photo.source);
    const order = document.createElement('div');
    order.className = 'photo-order';
    const actions = [
      ['‹', '前移', i === 0, list => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }],
      ['›', '后移', i === entries.length - 1, list => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; }],
      ['×', '移除', false, list => list.splice(i, 1)]
    ];
    for (const [glyph, label, disabled, edit] of actions) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = glyph;
      button.setAttribute('aria-label', `${label}第 ${i + 1} 张照片`);
      button.disabled = disabled || photosLoading || appearanceSaving;
      button.addEventListener('click', () => {
        const entries = [...currentPhotos()];
        edit(entries);
        setDraftPhotos(entries);
        photoList.children[Math.min(i, entries.length - 1)]?.querySelector('button:not(:disabled)')?.focus();
      });
      order.append(button);
    }
    const replace = document.createElement('button');
    replace.type = 'button'; replace.textContent = '↺';
    replace.title = `替换第 ${i + 1} 张照片`;
    replace.setAttribute('aria-label', replace.title);
    replace.disabled = photosLoading || appearanceSaving;
    replace.addEventListener('click', () => choosePhotos(i));
    order.insertBefore(replace, order.lastChild);
    item.append(thumb, order);
    photoList.append(item);
  }
}
function setDraftPhotos(entries) {
  editorDraft.photos = entries;
  showPhotoList();
  selectAppearanceView('gallery');
  showPhotos(currentPhotos());
}
function selectAppearanceView(view) {
  appearancePreview.view = view;
  for (const button of previewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
}
for (const button of previewButtons) button.addEventListener('click', () => selectAppearanceView(button.dataset.view));

function renderAppearancePreview(delta) {
  const preview = appearancePreview;
  preview.time += delta;
  preview.angle += delta * .0048 * appearance.photoSpeed;
  const original = {time, phase, phaseStart, travel, orbit, orbitAngle, reveal, flightAge, letterStarted};
  try {
    time = preview.time;
    phase = preview.view;
    phaseStart = 0;
    travel = .36;
    orbit = phase === 'gallery' ? 1 : 0;
    orbitAngle = preview.angle;
    letterStarted = 0;
    renderFrame(delta);
  } finally {
    ({time, phase, phaseStart, travel, orbit, orbitAngle, reveal, flightAge, letterStarted} = original);
  }
}
function openAppearanceEditor() {
  if (appearancePreview) return;
  showHandPreview(false);
  resetPhotoInteraction();
  editorDraft = {theme: {...savedTheme}, photos: savedPhotos};
  appearancePreview = {time: 4, angle: orbitAngle, view: 'gallery', position: main.position.slice(), page: paperPage};
  bothOpenSince = null;
  appearanceMessage.textContent = '';
  document.body.classList.add('settings-open');
  appearancePanel.hidden = false;
  appearanceButton.setAttribute('aria-expanded', 'true');
  resize();
  invalidateLetter(true);
  selectAppearanceView('gallery');
  showAppearanceValues();
  showPhotoList();
  updateLabels();
  closeAppearance.focus();
}
function closeAppearanceEditor(keepChanges = false) {
  if (!appearancePreview || appearanceSaving) return;
  if (!keepChanges) {
    applyAppearance(savedTheme);
    if (editorDraft.photos !== savedPhotos) showPhotos(savedPhotos ?? defaultPhotos);
  }
  main.position.set(appearancePreview.position);
  paperPage = appearancePreview.page;
  invalidateLetter();
  appearancePreview = editorDraft = null;
  photosLoading = false;
  cleanThumbnails();
  appearancePanel.hidden = true;
  appearanceButton.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('settings-open');
  resize();
  updateLabels();
  appearanceButton.focus();
}
appearanceButton.addEventListener('click', openAppearanceEditor);
cancelAppearance.addEventListener('click', () => closeAppearanceEditor());
closeAppearance.addEventListener('click', () => closeAppearanceEditor());
addEventListener('keydown', event => { if (appearancePreview && event.key === 'Escape') closeAppearanceEditor(); });
function choosePhotos(replacement = null) {
  photoReplacement = replacement;
  photoInput.multiple = typeof replacement !== 'number';
  photoInput.click();
}
photoAdd.addEventListener('click', () => choosePhotos());
photoReplace.addEventListener('click', () => choosePhotos('all'));
photoDefault.addEventListener('click', () => setDraftPhotos(null));
photoInput.addEventListener('change', async () => {
  if (!editorDraft) return;
  const draft = editorDraft;
  const replacement = photoReplacement;
  const one = typeof replacement === 'number';
  const allFiles = [...photoInput.files];
  const existing = replacement === 'all' ? [] : [...currentPhotos()];
  const files = allFiles.slice(0, one ? 1 : maxPhotos - existing.length);
  photoInput.value = '';
  if (!files.length) return;
  photosLoading = true;
  appearanceMessage.textContent = '正在读取照片…';
  showPhotoList();
  const decoded = await Promise.allSettled(files.map(async file => {
    const image = await decodePhoto(file);
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d', {alpha: false}).drawImage(image, 0, 0, canvas.width, canvas.height);
    const source = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .89));
    if (!source) throw new Error('Photo encoding failed');
    return {name: file.name, source};
  }));
  if (editorDraft !== draft) return;
  photosLoading = false;
  const usable = decoded.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  appearanceMessage.textContent = usable.length < files.length ? `${files.length - usable.length} 张照片无法读取。` :
    allFiles.length > files.length ? `已按最多 ${maxPhotos} 张添加。` : '';
  if (!usable.length) { showPhotoList(); return; }
  if (one) existing[replacement] = usable[0];
  else existing.push(...usable);
  setDraftPhotos(existing);
});
photoSpeed.addEventListener('input', () => {
  editorDraft.theme.photoSpeed = Number(photoSpeed.value);
  speedValue.value = `${editorDraft.theme.photoSpeed / 100}×`;
  applyAppearance(editorDraft.theme);
  selectAppearanceView('gallery');
});
brightness.addEventListener('input', () => {
  editorDraft.theme.brightness = Number(brightness.value);
  brightnessValue.value = `${editorDraft.theme.brightness}%`;
  applyAppearance(editorDraft.theme);
});
backgroundEffect.addEventListener('change', () => {
  editorDraft.theme.backgroundEffect = backgroundEffect.value;
  applyAppearance(editorDraft.theme);
});
defaultColors.addEventListener('click', () => {
  for (const key of Object.keys(appearanceColorLabels)) editorDraft.theme[key] = appearanceDefaults[key];
  applyAppearance(editorDraft.theme);
  showAppearanceValues();
});
saveAppearance.addEventListener('click', async () => {
  if (!editorDraft || photosLoading || appearanceSaving) return;
  const draft = {theme: {...editorDraft.theme}, photos: editorDraft.photos};
  appearanceSaving = true;
  cancelAppearance.disabled = closeAppearance.disabled = defaultColors.disabled = true;
  for (const fieldset of appearanceFieldsets) fieldset.disabled = true;
  showPhotoList();
  let saved = false;
  try {
    await storeAppearance(draft);
    savedTheme = draft.theme;
    savedPhotos = draft.photos;
    applyAppearance(savedTheme);
    saved = true;
  } catch (error) {
    console.warn('Unable to store appearance', error);
    appearanceMessage.textContent = '浏览器没有保存这些设置，请重试。';
  } finally {
    appearanceSaving = false;
    cancelAppearance.disabled = closeAppearance.disabled = defaultColors.disabled = false;
    for (const fieldset of appearanceFieldsets) fieldset.disabled = false;
  }
  if (saved) closeAppearanceEditor(true);
  else showPhotoList();
});

appearanceButton.disabled = true;
const [folderResult, savedResult] = await Promise.allSettled([
  fetch('/api/photos').then(response => response.json()), readAppearance()
]);
if (folderResult.status === 'fulfilled' && Array.isArray(folderResult.value) && folderResult.value.length) {
  defaultPhotos = folderResult.value.slice(0, maxPhotos).map(source => ({source, name: decodeURIComponent(source.split('/').at(-1))}));
}
// 静态部署：按 config.js 里指定的顺序加载照片（支持内置冬景与真实照片混排）
if (window.CARD_CONFIG?.photoOrder) {
  defaultPhotos = window.CARD_CONFIG.photoOrder.map(item =>
    item.type === 'builtin'
      ? { name: item.name || `冬景 ${item.index + 1}`, source: item.index }
      : { name: item.name || String(item.url).split('/').pop(), source: item.url }
  );
}
if (savedResult.status === 'fulfilled' && savedResult.value) {
  const {theme, photos} = savedResult.value;
  for (const key of Object.keys(appearanceColorLabels)) {
    if (typeof theme?.[key] === 'string' && /^#[0-9a-f]{6}$/i.test(theme[key])) savedTheme[key] = theme[key].toLowerCase();
  }
  if (Number.isFinite(theme?.photoSpeed)) savedTheme.photoSpeed = clamp(theme.photoSpeed, 10, 200);
  if (Number.isFinite(theme?.brightness)) savedTheme.brightness = clamp(theme.brightness, 60, 200);
  if (['snow-meteors', 'fireworks', 'off'].includes(theme?.backgroundEffect)) savedTheme.backgroundEffect = theme.backgroundEffect;
  if (Array.isArray(photos)) savedPhotos = photos.filter(photo => photo && typeof photo.name === 'string' &&
    (photo.source instanceof Blob || typeof photo.source === 'number' || (typeof photo.source === 'string' && photo.source.startsWith('/photos/')))).slice(0, maxPhotos);
}
// 静态部署：应用 config.js 里的外观设置
if (window.CARD_CONFIG?.theme) {
  const cfgTheme = window.CARD_CONFIG.theme;
  for (const key of Object.keys(appearanceColorLabels)) {
    if (typeof cfgTheme[key] === 'string' && /^#[0-9a-f]{6}$/i.test(cfgTheme[key])) savedTheme[key] = cfgTheme[key].toLowerCase();
  }
  if (Number.isFinite(cfgTheme.photoSpeed)) savedTheme.photoSpeed = clamp(cfgTheme.photoSpeed, 10, 200);
  if (Number.isFinite(cfgTheme.brightness)) savedTheme.brightness = clamp(cfgTheme.brightness, 60, 200);
  if (['snow-meteors', 'fireworks', 'off'].includes(cfgTheme.backgroundEffect)) savedTheme.backgroundEffect = cfgTheme.backgroundEffect;
}
applyAppearance(savedTheme);
await showPhotos(savedPhotos ?? defaultPhotos);
appearanceButton.disabled = false;

let last = performance.now();
const preview = params.has('preview') ? Number(params.get('preview')) : NaN;
function animate(now) {
  const delta = clamp((now - last) * .001, 0, .10);
  last = now;
  update(delta);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
if (Number.isFinite(preview) && preview >= 0) {
  restart(true);
  const steps = Math.ceil(Math.min(preview, 30) * 30);
  for (let step = 0; step < steps; step++) update(1 / 30);
  update(0);
  renderer.render(scene, camera);
  document.documentElement.dataset.previewReady = phase;
} else {
  poll();
  requestAnimationFrame(animate);
}
