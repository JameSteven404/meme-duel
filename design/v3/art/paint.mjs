// Tranh Hố Ghim. Các mặt phẳng chiếu qua cùng một điểm tụ. Ánh sáng và vết đá được vẽ bằng Canvas 2D.
// Màu nguyên bản của tranh Canvas, theo các kênh RGB.
const pigment = (red, green, blue, alpha = 1) => `rgb(${red} ${green} ${blue} / ${alpha})`;

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

function surface(width, height, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  return [canvas, ctx];
}

function shape(ctx, points, fill, rim, thickness = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
}

function gradient(ctx, coords, stops) {
  const ink = ctx.createLinearGradient(...coords);
  stops.forEach(([offset, color]) => ink.addColorStop(offset, color));
  return ink;
}

function glow(ctx, x, y, rx, ry, stops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const ink = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  stops.forEach(([offset, color]) => ink.addColorStop(offset, color));
  ctx.fillStyle = ink;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function grain(ctx, width, height, seed, intensity) {
  const [tile, g] = surface(256, 256);
  const noise = g.createImageData(256, 256);
  const next = random(seed);
  for (let i = 0; i < noise.data.length; i += 4) {
    const color = next() < .5 ? 0 : 255;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = color;
    noise.data[i + 3] = Math.floor(next() * intensity);
  }
  g.putImageData(noise, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, width, height);
}

const project = (x, y, z) => {
  const size = 1050 / (z + 745);
  return [800 + x * size, 310 + (296 - y) * size];
};

function masonry(ctx, x, z, width, depth, bottom, top, palette) {
  const a = project(x, bottom, z);
  const b = project(x + width, bottom, z);
  const c = project(x + width, top, z);
  const d = project(x, top, z);
  const innerX = x < 0 ? x + width : x;
  const side = x < 0 ? [b, c] : [a, d];
  shape(ctx, [...side, project(innerX, top, z + depth), project(innerX, bottom, z + depth)], palette[1], pigment(10, 13, 18));
  shape(ctx, [a, b, c, d], gradient(ctx, [...d, ...b], [[0, palette[0]], [.42, palette[2]], [1, palette[1]]]), pigment(16, 20, 26));
  shape(ctx, [a, d, project(x + width * .08, top, z), project(x + width * .08, bottom, z)], palette[0]);
}

export function chamber() {
  const [canvas, ctx] = surface(1600, 900, 2.4);
  const next = random(41389);
  ctx.fillStyle = gradient(ctx, [0, 0, 0, 900], [[0, pigment(17, 21, 34)], [.46, pigment(38, 52, 58)], [1, pigment(8, 10, 18)]]);
  ctx.fillRect(0, 0, 1600, 900);
  glow(ctx, 800, 340, 720, 620, [[0, pigment(72, 124, 127)], [.42, pigment(33, 48, 56)], [1, pigment(17, 20, 27, 0)]]);

  // Cửa cuối sảnh và các phù điêu chạy theo trục nhìn.
  const portal = [[682, 431], [682, 238], [708, 187], [800, 120], [892, 187], [918, 238], [918, 431]];
  shape(ctx, portal, pigment(11, 17, 26), pigment(109, 97, 70), 4);
  shape(ctx, [[722, 411], [722, 250], [800, 171], [878, 250], [878, 411]], pigment(24, 53, 58), pigment(57, 61, 59), 3);
  glow(ctx, 800, 322, 128, 204, [[0, pigment(180, 220, 202, 0.50196078)], [.32, pigment(97, 158, 142, 0.41568627)], [1, pigment(38, 85, 78, 0)]]);
  for (let bar = -3; bar <= 3; bar++) {
    shape(ctx, [[799 + bar * 18, 205 + Math.abs(bar) * 11], [803 + bar * 18, 208 + Math.abs(bar) * 11],
      [803 + bar * 18, 409], [799 + bar * 18, 409]], pigment(20, 43, 53), pigment(89, 136, 131, 0.33333333), .7);
  }

  for (let z = 2540; z > -410; z -= 145) {
    const shift = Math.floor(z / 145) % 2 ? 89 : 0;
    for (let col = -8; col <= 8; col++) {
      const x = 180 * col + shift;
      const value = 21 + Math.floor(next() * 16) + Math.max(0, 12 - Math.abs(col) * 3);
      const tile = [project(x, 0, z), project(x + 177, 0, z), project(x + 177, 0, z + 142), project(x, 0, z + 142)];
      shape(ctx, tile, `rgb(${value - 4} ${value + 1} ${value + 6})`, pigment(11, 17, 25));
      shape(ctx, [tile[0], project(x + 175, 0, z), project(x + 172, 0, z + 9), project(x + 4, 0, z + 9)], pigment(119, 132, 126, 0.1254902));
      if (next() > .48) shape(ctx, [project(x + 26, 0, z + 5), project(x + 46, 0, z + 74),
        project(x + 86, 0, z + 95), project(x + 66, 0, z + 67)], pigment(7, 12, 19, 0.50196078));
    }
  }

  for (const z of [2460, 1830, 1330, 930, 600, 340, 118, -60]) {
    const arch = (inset, height) => [
      project(-680 + inset, 358, z), project(-680 + inset, 562, z),
      project(-479 + inset, 796, z), project(0, height, z),
      project(479 - inset, 796, z), project(680 - inset, 562, z),
      project(680 - inset, 358, z),
    ];
    shape(ctx, [...arch(0, 1105), ...arch(59, 1034).reverse()],
      gradient(ctx, [0, 0, 1600, 340], [[0, pigment(33, 40, 51)], [.44, pigment(69, 66, 61)], [.58, pigment(76, 74, 56)], [1, pigment(17, 26, 36)]]), pigment(17, 21, 32), 2);
    shape(ctx, [...arch(46, 1049), ...arch(52, 1040).reverse()], pigment(160, 139, 96, 0.41960784));
    for (const side of [-1, 1]) {
      const x = side < 0 ? -752 : 611;
      const body = [pigment(87, 83, 69), pigment(26, 32, 44), pigment(48, 51, 58)];
      const trim = [pigment(138, 121, 86), pigment(40, 42, 49), pigment(74, 69, 57)];
      masonry(ctx, x, z, 141, 270, 27, 580, body);
      for (let i = 0; i < 8; i++) {
        const y = 41 + i * 60;
        const a = project(x + 3, y, z);
        const b = project(x + 137, y, z);
        shape(ctx, [a, b, project(x + 137, y - 3, z), project(x + 3, y - 3, z)], pigment(8, 13, 21, 0.62745098));
      }
      masonry(ctx, x - 17, z - 12, 175, 306, 0, 25, trim);
      masonry(ctx, x - 9, z - 7, 159, 291, 24, 51, body);
      masonry(ctx, x - 15, z - 12, 171, 306, 504, 522, trim);
      masonry(ctx, x - 24, z - 17, 189, 318, 568, 593, trim);

      if (z < 1930 && z > 0) {
        const [cx, cy] = project(x + 70, 245, z - 22);
        const size = 1050 / (z + 745);
        glow(ctx, cx, cy, 131 * size, 150 * size, [[0, pigment(137, 231, 203, 0.39607843)], [.34, pigment(61, 160, 131, 0.27058824)], [1, pigment(45, 108, 89, 0)]]);
        shape(ctx, [[cx, cy - 30 * size], [cx + 13 * size, cy - 3 * size], [cx, cy + 24 * size], [cx - 13 * size, cy - 3 * size]],
          pigment(129, 211, 182), pigment(168, 241, 217), size);
        shape(ctx, [[cx, cy + 21 * size], [cx + 27 * size, cy + 10 * size], [cx + 21 * size, cy + 31 * size],
          [cx, cy + 46 * size], [cx - 21 * size, cy + 31 * size], [cx - 27 * size, cy + 10 * size]], pigment(34, 40, 49), pigment(132, 115, 80), size * 2);
        shape(ctx, [[cx - 23 * size, cy + 17 * size], [cx, cy + 31 * size], [cx + 23 * size, cy + 17 * size],
          [cx, cy + 36 * size]], pigment(162, 155, 115, 0.41960784));
      }
    }
  }

  glow(ctx, 800, 520, 612, 240, [[0, pigment(96, 156, 139, 0.15294118)], [.45, pigment(52, 92, 102, 0.09803922)], [1, pigment(38, 71, 72, 0)]]);
  for (let i = 0; i < 90; i++) {
    const x = next() * 1600;
    const y = 210 + next() * 629;
    const radius = .35 + next() * 1.4;
    ctx.fillStyle = i % 3 ? pigment(213, 189, 130, 0.29411765) : pigment(162, 240, 217, 0.41960784);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 800, 447, 1100, 660, [[0, pigment(6, 8, 17, 0)], [.58, pigment(6, 8, 17, 0)], [1, pigment(5, 7, 16, 0.96078431)]]);
  grain(ctx, 1600, 900, 2918, 12);
  return canvas;
}

export function basalt() {
  const [canvas, ctx] = surface(1024, 768, 2);
  const next = random(9213);
  ctx.fillStyle = gradient(ctx, [70, 20, 840, 768], [[0, pigment(59, 64, 61)], [.41, pigment(26, 36, 41)], [.7, pigment(37, 46, 50)], [1, pigment(15, 23, 30)]]);
  ctx.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 380; i++) {
    const x = next() * 1024;
    const y = next() * 768;
    const shade = i % 3 ? pigment(177, 165, 133, 0.04705882) : pigment(4, 7, 13, 0.34901961);
    glow(ctx, x, y, 42 + next() * 190, 12 + next() * 87, [[0, shade], [1, pigment(10, 16, 24, 0)]]);
  }
  for (let i = 0; i < 38; i++) {
    const x = next() * 1024;
    const y = next() * 768;
    const crack = [[x, y]];
    for (let j = 0; j < 6; j++) crack.push([crack.at(-1)[0] + next() * 34, crack.at(-1)[1] + next() * 28 - 16]);
    shape(ctx, [...crack, ...crack.slice(0, -1).reverse().map(([px, py]) => [px + 1, py + 2])], pigment(10, 14, 21, 0.56470588));
    shape(ctx, crack.map(([px, py]) => [px, py + 2]), null, pigment(155, 155, 142, 0.1254902), .7);
  }
  grain(ctx, 1024, 768, 733, 27);
  return canvas;
}

export function seal() {
  const [canvas, ctx] = surface(750, 750, 2);
  const next = random(91);
  const center = 375;
  glow(ctx, center, center, 340, 355, [[0, pigment(54, 173, 132, 0.42745098)], [.34, pigment(32, 116, 106, 0.3254902)], [.68, pigment(43, 89, 69, 0.13333333)], [1, pigment(10, 16, 24, 0)]]);
  for (const r of [218, 241, 253, 279, 306]) {
    ctx.strokeStyle = r === 253 ? pigment(193, 173, 116, 0.7372549) : pigment(188, 157, 96, 0.28235294);
    ctx.lineWidth = r === 253 ? 2.5 : 1;
    ctx.beginPath();
    ctx.arc(center, center, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(i * Math.PI / 24);
    const long = i % 4 === 0;
    shape(ctx, [[0, -270], [long ? 5 : 1.2, -280], [0, long ? -300 : -288], [long ? -5 : -1.2, -280]],
      long ? pigment(222, 200, 148, 0.66666667) : pigment(194, 163, 107, 0.51372549));
    ctx.restore();
  }

  shape(ctx, [[375, 75], [581, 371], [375, 674], [169, 371]], pigment(14, 39, 44), pigment(205, 179, 119), 5);
  shape(ctx, [[375, 75], [581, 371], [499, 373], [375, 182], [251, 373], [169, 371]],
    gradient(ctx, [180, 106, 558, 396], [[0, pigment(247, 220, 149)], [.22, pigment(123, 99, 62)], [.67, pigment(70, 53, 36)], [1, pigment(155, 128, 87)]]), pigment(239, 207, 139), 1.8);
  shape(ctx, [[169, 371], [251, 373], [375, 567], [499, 373], [581, 371], [375, 674]],
    gradient(ctx, [215, 391, 542, 648], [[0, pigment(95, 74, 44)], [.31, pigment(201, 167, 113)], [.54, pigment(66, 56, 43)], [1, pigment(161, 140, 100)]]), pigment(186, 154, 97), 2);
  shape(ctx, [[375, 190], [495, 373], [375, 560], [255, 373]], pigment(16, 31, 39), pigment(218, 228, 179), 2);
  const facets = [
    [[[375, 190], [375, 367], [255, 373]], pigment(35, 93, 86), pigment(131, 214, 181)],
    [[[375, 190], [495, 373], [375, 367]], pigment(7, 42, 47), pigment(91, 182, 154)],
    [[[255, 373], [375, 367], [375, 560]], pigment(22, 53, 51), pigment(80, 155, 118)],
    [[[375, 367], [495, 373], [375, 560]], pigment(61, 159, 134), pigment(17, 62, 62)],
  ];
  for (const [points, top, bottom] of facets) shape(ctx, points, gradient(ctx, [300, 200, 484, 535], [[0, top], [1, bottom]]), pigment(152, 214, 180), 1.3);
  shape(ctx, [[375, 281], [427, 373], [375, 462], [323, 373]], pigment(43, 120, 86, 0.31372549), pigment(210, 245, 186), 1.5);
  glow(ctx, center, center, 106, 132, [[0, pigment(196, 246, 203, 0.69019608)], [.3, pigment(118, 214, 152, 0.52156863)], [1, pigment(103, 187, 140, 0)]]);
  shape(ctx, [[375, 328], [402, 373], [375, 415], [348, 373]], pigment(182, 245, 203), pigment(239, 255, 202));
  for (let i = 0; i < 86; i++) {
    const angle = next() * Math.PI * 2;
    const distance = 122 + next() * 239;
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    const r = .4 + next() * 1.35;
    ctx.fillStyle = i % 4 ? pigment(223, 197, 140, 0.57647059) : pigment(197, 255, 222);
    ctx.fillRect(x, y, r, r);
  }
  return canvas;
}

export function icon() {
  const [canvas, ctx] = surface(64, 64);
  shape(ctx, [[32, 2], [62, 32], [32, 62], [2, 32]], pigment(19, 31, 39), pigment(211, 185, 134), 2);
  shape(ctx, [[32, 10], [54, 32], [32, 54], [10, 32]], pigment(54, 107, 96), pigment(129, 159, 129), 1);
  shape(ctx, [[32, 20], [44, 32], [32, 44], [20, 32]], pigment(173, 243, 208), pigment(227, 249, 210), 1);
  return canvas;
}
