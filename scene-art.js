export const TAU = Math.PI * 2;
export const LEFT = -5.75;
export const RIGHT = 5.75;
export const BASE = -4.45;
export const TOP = 4.88;
export const HEIGHT = TOP - BASE;
export const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
export const smooth = x => { const u = clamp(x); return u * u * (3 - 2 * u); };
export const mix = (a, b, u) => a + (b - a) * u;

export function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function drawSleigh(ctx) {
  const stroke = (path, weight = 2, color = '#f9d395') => {
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke(new Path2D(path));
  };
  const fill = (path, color, alpha = .48) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
    ctx.globalAlpha = 1;
  };
  const gold = '#ffd693', silver = '#eef4ff', red = '#f57a69', fur = '#e9b884';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Painted interiors give the particle silhouette lighter and darker planes.
  fill('M62 346 Q49 328 61 332 C146 366 282 326 337 278 Q354 261 345 251 C371 258 348 309 309 336 Q224 391 104 389 Q74 387 62 346Z', '#ae404d');
  fill('M76 350 Q126 366 207 348 Q278 332 327 298 Q289 347 207 368 Q106 394 76 350Z', '#e97062', .63);
  fill('M114 332 Q108 313 118 291 Q122 274 144 270 Q162 267 180 297 L183 333Z', '#cf8561');
  fill('M67 310 L113 298 122 342 74 343Z', '#7998c4', .58);
  fill('M160 253 Q140 226 149 214 Q177 177 199 193 Q209 202 215 229 L220 240Z', red, .66);
  fill('M170 251 Q176 238 206 240 Q208 250 215 254 L224 257 216 264 217 269 206 278 185 278Z', '#ffe0b2', .75);
  fill('M175 254 Q185 269 205 264 Q210 267 215 265 Q216 280 205 288 Q196 297 181 287 Q167 280 167 263Z', silver, .70);
  fill('M173 281 Q157 290 154 313 L162 346 Q194 353 219 331 L236 307 Q252 302 274 283 L267 271 Q246 285 223 285 Q206 275 195 279Z', red, .64);
  fill('M177 312 Q193 318 219 307 L226 317 Q200 336 174 327Z', '#773846', .66);
  fill('M272 277 Q276 267 283 266 Q291 265 298 272 L301 277 293 281 278 285Z', '#efaa84', .72);
  stroke('M62 346 Q33 321 60 330 C148 365 278 327 333 287 Q356 265 345 253 Q338 246 331 253 Q325 262 336 265 M62 347 C75 389 117 397 188 382 Q272 366 325 322 Q358 297 354 266 M74 353 Q114 372 192 354 Q282 337 329 297 M92 389 Q92 404 82 416 M273 350 Q271 368 287 376 M55 421 C133 441 287 388 344 350 Q358 338 348 333 Q337 332 333 342 L339 346 M58 431 C144 450 300 393 348 354', 3);
  stroke('M83 357 Q132 381 193 365 Q222 356 229 347 Q231 339 220 342 Q209 346 215 350 M128 375 Q146 361 160 367 Q167 372 155 376 M245 353 Q278 348 303 325 M69 329 L64 310 112 298 119 332 M60 309 L116 295 M89 304 L96 340 M90 301 Q70 300 67 291 Q66 282 78 284 Q87 285 90 301 Q95 278 107 283 Q116 290 92 301 M114 320 Q108 296 122 282 Q144 266 163 285', 1.9);
  stroke('M158 232 Q145 223 145 213 Q166 182 190 194 Q206 197 213 230 M150 220 Q135 218 129 237 M129 236 Q116 231 115 243 Q116 254 128 252 Q138 248 129 236 M157 233 Q181 221 207 228 Q219 231 216 238 Q188 238 168 247Z M186 247 Q195 244 201 247 M201 252 L201 253 M212 251 L222 258 216 262 M195 265 Q202 261 210 265 M172 251 Q164 264 171 278 Q181 290 193 291 Q209 289 215 270 M175 266 Q181 279 191 282 M183 266 Q187 274 196 278 M176 283 Q154 291 154 313 L162 344 M195 289 Q206 287 219 295 Q245 289 263 274 M220 302 Q245 304 271 284 M265 271 L274 282 269 286 261 274Z M273 274 Q282 261 294 269 L300 275 289 283 277 283 M175 327 Q197 332 218 317 L215 311 Q201 321 171 318 M197 320 L201 326 208 322 204 316Z', 2, silver);
  stroke('M292 273 C366 306 467 318 562 255 M292 278 C376 323 481 313 562 260 M553 257 Q680 280 765 172 M554 266 Q681 284 767 178', 1.45, gold);

  function deer(x, y, scale, angle, lead) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
    const body = 'M12 132 Q5 124 -9 125 Q-7 138 11 142 C14 154 24 161 40 161 Q65 158 84 157 Q104 158 118 150 Q139 143 146 113 Q149 101 158 94 Q165 90 178 93 L190 92 Q197 89 194 82 L179 76 Q176 71 168 68 Q158 64 148 71 Q139 80 130 95 Q120 112 109 117 Q86 123 68 122 Q51 119 37 120 Q23 121 12 132Z';
    const legs = 'M28 156 Q19 171 10 178 L-17 185 -22 192 -14 195 18 189 Q38 181 53 158Z M43 159 Q47 177 58 185 L46 200 38 203 37 210 50 210 71 184 Q65 174 58 156Z M116 145 Q129 166 147 162 L171 149 177 141 168 140 145 151 130 136Z M103 152 Q113 177 131 179 Q145 176 157 166 L162 155 155 153 135 166 Q128 163 120 145Z';
    fill(legs, fur, .39);
    fill(body, fur, .58);
    fill('M15 132 Q26 121 45 124 Q92 133 115 118 Q127 106 142 82 Q136 108 134 122 Q127 142 109 142 Q80 135 60 142 Q35 152 15 132Z', '#a55d54', .68);
    fill('M56 151 Q91 151 102 142 Q121 135 132 111 Q144 103 149 96 Q139 133 128 143 Q106 162 56 151Z', '#fff0d9', .63);
    fill('M144 72 Q133 65 132 56 Q144 51 154 67Z M149 83 Q159 72 171 75 L180 82 193 84 191 90 178 90 163 86Z', '#ffd8a9', .65);
    stroke(body, 1.9, '#ffe4bb');
    stroke(legs, 1.7, '#d8a883');
    stroke('M30 151 Q23 139 34 133 Q50 129 55 145 M33 135 Q43 136 45 143 M102 151 Q112 145 117 133 Q121 121 133 120 M116 125 Q120 124 123 118 M132 101 Q139 110 148 111 L145 118 Q134 117 129 109 M135 100 L134 110 M141 106 L139 115 M145 70 Q134 65 133 57 Q144 55 152 65Z M147 68 Q154 62 154 54 Q163 54 161 66 M161 77 Q165 73 171 78 M166 79 L167 80 M179 87 Q186 90 193 87 M12 142 Q4 140 -3 135 M-18 186 L-12 191 M40 201 L47 206 M163 144 L169 149 M151 156 L156 160', 1.48, gold);
    stroke('M150 66 Q142 54 145 43 Q146 33 140 24 Q132 17 133 7 M145 44 Q134 41 127 27 Q123 21 126 13 M143 34 Q152 29 154 20 Q154 12 159 7 M150 29 Q160 31 166 24 M156 67 Q161 57 162 45 Q160 34 167 24 Q177 12 177 4 M162 49 Q174 47 178 39 Q184 33 183 24 M173 43 Q185 43 192 35 M165 33 Q160 23 165 15 M137 56 Q128 54 124 47', 2.05, '#ffe3ac');
    stroke('M165 79 L167 79', 2.35, silver);
    if (lead) stroke('M192 85 L193 85', 4.0, '#ff5e56');
    ctx.restore();
  }
  deer(466, 148, 1.07, -.18, false);
  deer(731, 72, 1.01, -.20, true);
}
function mask(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 460;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  draw(ctx);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const offset = (y * canvas.width + x) * 4;
      const alpha = data[offset + 3];
      if (alpha > 62) pixels.push([x, y, data[offset] / 255, data[offset + 1] / 255, data[offset + 2] / 255, alpha / 255]);
    }
  }
  return pixels;
}

export function treeRadius(level) {
  const u = clamp(level);
  return 4.30 * (1 - u) ** .91 * (1 + .13 * Math.sin(u * Math.PI));
}

function createBoughs(random) {
  const boughs = [];
  for (let tier = 0; tier < 16; tier++) {
    const level = .025 + tier * .059;
    const branches = 14 - Math.floor(tier * .58);
    for (let branch = 0; branch < branches; branch++) {
      const angle = TAU * (branch + (random() - .5) * .46) / branches + tier * 2.39996;
      boughs.push({angle, level: level + (random() - .5) * .032,
        radius: treeRadius(level) * (.82 + .22 * random()), lift: .37 + random() * .46});
    }
  }
  return boughs;
}

export function createNeedles(boughs, random, dense) {
  const positions = [], colors = [];
  function drawLine(x, y, z, dx, dy, dz, frost) {
    positions.push(x, y, z, x + dx, y + dy, z + dz);
    colors.push(.028, .17, .17, .04 + frost * .24, .27 + frost * .39, .29 + frost * .43);
  }
  for (const {angle, level, radius, lift} of boughs) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const shootCount = Math.round((dense ? 15 : 11) + radius * 3.6);
    for (let shoot = 1; shoot <= shootCount; shoot++) {
      const along = shoot / (shootCount + 1);
      const spine = radius * (.11 + .89 * along);
      const bend = BASE + level * HEIGHT + lift * (1 - along) - .21 * Math.sin(along * Math.PI);
      const fork = shoot % 2 ? 1 : -1;
      const spread = Math.min(.46, radius * .23) * (.20 + Math.sin(along * Math.PI) * .80) * (.70 + random() * .65);
      const twigX = cos * spread * .62 - sin * spread * fork;
      const twigZ = sin * spread * .62 + cos * spread * fork;
      const twigY = .073 + (random() - .44) * .15;
      const x = cos * spine, z = sin * spine;
      drawLine(x, bend, z, twigX, twigY, twigZ, .21);
      const twigAngle = Math.atan2(twigZ, twigX);
      const rows = dense ? 7 : 5;
      for (let needle = 0; needle < rows; needle++) {
        const row = (needle + .42) / rows;
        for (let side = -1; side <= 1; side += 2) {
          const direction = twigAngle + side * (.38 + .50 * random());
          const extent = Math.min(.21, radius * .21 + .036) * (.47 + random() * .70) * (1 - row * .49);
          const endY = (.4 + random() * .7) * extent * (needle % 2 ? 1 : -.52);
          drawLine(x + twigX * row, bend + twigY * row, z + twigZ * row,
            Math.cos(direction) * extent, endY, Math.sin(direction) * extent, .22 + random() ** 1.42 * .78);
        }
      }
    }
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
}

export function createShapes(count, random) {
  const text = mask(ctx => {
    ctx.font = 'italic 124px Georgia';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('Merry Christmas', 480, 205, 910);
  });
  const pixels = mask(drawSleigh);
  const highlights = pixels.filter(pixel => pixel[5] > .85);
  const shapes = Object.fromEntries(['intro', 'scatter', 'sleigh', 'tree'].map(key => [key, new Float32Array(3 * count)]));
  const treeColors = new Float32Array(count * 3);
  const sleighColors = new Float32Array(count * 3);
  const sleighLight = new Float32Array(count);
  const gaitWeights = new Float32Array(3 * count);
  const phases = new Float32Array(count);
  const boughs = createBoughs(random);
  const cellsAcross = Math.round(Math.sqrt(count / 1.27));
  const cellsDown = Math.ceil(count / cellsAcross);
  for (let i = 0; i < count; i++) {
    const j = i * 3;
    const [tx, ty] = text[Math.floor(random() * text.length)];
    shapes.intro.set([LEFT + (tx - 480) / 93, (228 - ty) / 91 + .28, (random() - .5) * .12], j);
    const source = random() < .64 ? highlights : pixels;
    const [sx, sy, r, g, b, light] = source[Math.floor(random() * source.length)];
    shapes.sleigh.set([(sx - 484) / 103, (235 - sy) / 91 + .03, (random() - .5) * .22], j);
    sleighColors.set([r, g, b], j);
    sleighLight[i] = light;
    if (sx >= 427) {
      const lead = Number(sx >= 706);
      const angle = lead ? -.20 : -.18;
      const localX = sx - (lead ? 731 : 466);
      const localY = sy - (lead ? 72 : 148);
      const unitX = Math.cos(angle) * localX + Math.sin(angle) * localY;
      const unitY = Math.cos(angle) * localY - Math.sin(angle) * localX;
      const hind = smooth((108 - unitX) / 27);
      const leg = smooth((unitY - mix(146, 156, hind)) / mix(25, 37, hind));
      gaitWeights.set([leg, unitX < 15 || (unitX > 144 && unitY < 165) ? -1 : 1, lead], j);
    }
    shapes.scatter.set([(i % cellsAcross + random()) / cellsAcross,
      (Math.floor(i / cellsAcross) + random()) / cellsDown, (random() - .5) * 4.2], j);

    const {angle, level, radius, lift} = boughs[Math.floor(random() * boughs.length)];
    const stem = random() ** .61;
    const plume = random();
    const fan = (random() - .5) * Math.sin(Math.PI * stem) * .93;
    const core = random() < .048;
    const tip = !core && random() < .017;
    const along = core ? .06 * random() : .10 + .90 * stem;
    const distance = tip ? .24 * random() : radius * along;
    const sideways = fan * radius * (plume ** .66) * .41;
    const height = tip ? mix(TOP - .98, TOP, random()) : core ? mix(BASE - .23, TOP - .30, random()) :
      BASE + level * HEIGHT + lift * (1 - stem) - .21 * Math.sin(stem * Math.PI) + (plume - .43) * (.10 + .48 * (1 - stem));
    const x = Math.cos(angle) * distance - Math.sin(angle) * sideways;
    const z = Math.sin(angle) * distance + Math.cos(angle) * sideways;
    shapes.tree.set([x, height, z], j);
    const edge = smooth((stem - .72) / .28);
    const tint = random();
    const colors = core ? [.35, .29, .25] : tint < .07 ? [1, .77, .48] : tint < .23 ? [.70, .88, 1] :
      [mix(.14, .46, edge), mix(.39, .75, edge), mix(.41, .88, edge)];
    treeColors.set(colors, j);
    phases[i] = random();
  }
  return { ...shapes, sleighColors, sleighLight, gaitWeights, treeColors, phases, boughs };
}

const letterFont = '"Microsoft YaHei", "PingFang SC", sans-serif';
const letterSerif = '"Songti SC", SimSun, Georgia, serif';

function wrapLetter(ctx, text, width) {
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', {granularity: 'grapheme'}) : null;
  return text.split('\n').flatMap(paragraph => {
    const tokens = paragraph.match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*|[^A-Za-z0-9]+/gu) || [];
    const units = [];
    function append(part) {
      const previous = units.at(-1);
      const closes = /^[、。，．：；？！）】》〉」』〕…,.!?:;)]/u.test(part);
      const opens = /[（【《〈「『〔(]$/u.test(previous || '');
      if (previous && (closes || opens) && ctx.measureText(previous + part).width <= width) units[units.length - 1] += part;
      else units.push(part);
    }
    for (const token of tokens) {
      if (/^[A-Za-z0-9]/.test(token) && ctx.measureText(token).width <= width) append(token);
      else {
        const graphemes = segmenter ? Array.from(segmenter.segment(token), item => item.segment) : Array.from(token);
        for (const grapheme of graphemes) append(grapheme);
      }
    }
    const lines = [];
    let line = '';
    for (const unit of units) {
      if (line && ctx.measureText(line + unit).width > width) {
        lines.push(line.trimEnd());
        line = '';
      }
      line += line ? unit : unit.trimStart();
    }
    return [...lines, line.trimEnd()];
  });
}

export function letterLayout(letter, width, maxHeight) {
  const ctx = document.createElement('canvas').getContext('2d');
  const pad = Math.round(clamp(width * .069, 9, 41));
  const bodySize = Math.round(clamp(width * .038, 12, 23));
  const titleSize = Math.round(clamp(width * .063, 16, 40));
  const signatureSize = Math.round(clamp(width * .038, 12, 22));
  const lineHeight = Math.round(bodySize * 1.76);
  const contentWidth = width - 2 * pad;
  ctx.font = `600 ${titleSize}px ${letterSerif}`;
  const title = wrapLetter(ctx, letter.title, contentWidth).filter(Boolean);
  ctx.font = `400 ${signatureSize}px ${letterSerif}`;
  const signature = wrapLetter(ctx, letter.signature, contentWidth).filter(Boolean);
  ctx.font = `400 ${bodySize}px ${letterFont}`;
  const lines = wrapLetter(ctx, letter.body, contentWidth);
  const headerHeight = title.length ? title.length * Math.ceil(titleSize * 1.25) + 24 : 13;
  const footerHeight = signature.length ? signature.length * Math.ceil(signatureSize * 1.35) + 21 : 12;
  const perPage = Math.max(2, Math.floor((maxHeight - 2 * pad - headerHeight - footerHeight) / lineHeight));
  const pages = [];
  while (lines.length) {
    const page = lines.splice(0, perPage);
    while (lines.length && !lines[0]) lines.shift();
    pages.push(page);
  }
  return {pages, title, signature, titleSize, bodySize, signatureSize, pad, lineHeight, headerHeight, footerHeight, width};
}

export function paintLetter(layout, page, tint = null) {
  const {pages, title, signature, titleSize, bodySize, signatureSize, pad, lineHeight, headerHeight, footerHeight, width} = layout;
  const lines = pages[page];
  const ending = page === pages.length - 1 ? signature : [];
  const height = 2 * pad + headerHeight + lines.length * lineHeight + (ending.length ? footerHeight : 18);
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.scale(scale, scale);
  ctx.textBaseline = 'top';
  ctx.lineWidth = .8;
  ctx.strokeStyle = tint ? `${tint}b8` : 'rgba(234,191,141,.72)';
  const inset = Math.max(2, Math.round(pad * .24));
  const hook = Math.max(8, Math.round(pad * .61));
  for (const side of [-1, 1]) for (const vertical of [-1, 1]) {
    const x = side < 0 ? inset : width - inset;
    const y = vertical < 0 ? inset : height - inset;
    ctx.beginPath(); ctx.moveTo(x - side * hook, y); ctx.lineTo(x, y); ctx.lineTo(x, y - vertical * hook); ctx.stroke();
  }
  ctx.fillStyle = tint || '#ffd2a1';
  ctx.font = `600 ${titleSize}px ${letterSerif}`;
  for (let i = 0; i < title.length; i++) ctx.fillText(title[i], pad, pad + i * Math.ceil(titleSize * 1.25));
  const ruleY = pad + headerHeight - 13;
  const rule = ctx.createLinearGradient(pad, 0, width - pad, 0);
  rule.addColorStop(0, tint ? `${tint}cf` : '#f2bb7fcf'); rule.addColorStop(.52, tint ? `${tint}44` : '#d99c5f44'); rule.addColorStop(1, tint ? `${tint}00` : '#d99c5f00');
  ctx.strokeStyle = rule;
  ctx.beginPath(); ctx.moveTo(pad, ruleY); ctx.lineTo(width - pad, ruleY); ctx.stroke();
  ctx.fillStyle = tint || '#fff2df';
  ctx.font = `400 ${bodySize}px ${letterFont}`;
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], pad, pad + headerHeight + i * lineHeight);
  ctx.fillStyle = tint || '#ffd8b7';
  ctx.font = `400 ${signatureSize}px ${letterSerif}`;
  ctx.textAlign = 'right';
  for (let i = 0; i < ending.length; i++) ctx.fillText(ending[i], width - pad, pad + headerHeight + lines.length * lineHeight + 10 + i * Math.ceil(signatureSize * 1.35));
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const marks = [];
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const offset = (y * canvas.width + x) * 4;
    if (image[offset + 3] >= 115) marks.push(x / canvas.width, y / canvas.height, image[offset] / 255, image[offset + 1] / 255, image[offset + 2] / 255);
  }
  return {canvas, marks, width, height};
}

export function winterTexture(index) {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 380;
  const ctx = canvas.getContext('2d');
  const random = randomSource(7129 + index * 9781);
  const palettes = [['#102645','#798ba5','#dbe3e9'], ['#372e51','#c68983','#f7dcca'], ['#17283f','#4a707b','#c7e5e4'], ['#362941','#95728e','#f0c9ae'], ['#132442','#506b9a','#e7ebff'], ['#233337','#79887d','#e1e5d6'], ['#1a233f','#6983ac','#c9d2ec']];
  const [dark, middle, light] = palettes[index % palettes.length];
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  sky.addColorStop(0, dark); sky.addColorStop(.61, middle); sky.addColorStop(1, light);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 300, 380);
  ctx.fillStyle = light; ctx.beginPath(); ctx.arc(60 + random() * 170, 53 + random() * 80, 11 + random() * 17, 0, TAU); ctx.fill();
  for (let layer = 0; layer < 4; layer++) {
    ctx.beginPath(); ctx.moveTo(0, 380);
    const ridge = 170 + layer * 53;
    for (let x = 0; x <= 300; x += 12) ctx.lineTo(x, ridge + Math.sin(x * .039 + layer) * (28 - layer * 4) + random() * 15);
    ctx.lineTo(300, 380); ctx.fillStyle = [middle, dark, '#8c9db2', light][layer]; ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = random() * 300, y = 224 + random() * 150, h = 12 + random() * 86 * (y / 380) ** 3;
    ctx.fillStyle = i % 3 ? dark : middle;
    for (let b = 0; b < 4; b++) {
      const top = y - h + h * b * .19, half = h * (.14 + b * .045);
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - half, top + h * .45); ctx.lineTo(x + half, top + h * .45); ctx.fill();
    }
  }
  for (let i = 0; i < 165; i++) {
    ctx.fillStyle = `rgba(247,244,253,${random() * .56})`;
    ctx.fillRect(random() * 300, random() * 380, 1 + random() * 2, 1 + random() * 2);
  }
  return canvas;
}
