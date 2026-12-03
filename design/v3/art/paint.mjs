// Tranh Hố Ghim. Các mặt phẳng chiếu qua cùng một điểm tụ. Ánh sáng và vết đá được vẽ bằng Canvas 2D.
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
  shape(ctx, [...side, project(innerX, top, z + depth), project(innerX, bottom, z + depth)], palette[1], '#0a0d12');
  shape(ctx, [a, b, c, d], gradient(ctx, [...d, ...b], [[0, palette[0]], [.42, palette[2]], [1, palette[1]]]), '#10141a');
  shape(ctx, [a, d, project(x + width * .08, top, z), project(x + width * .08, bottom, z)], palette[0]);
}

export function chamber() {
  const [canvas, ctx] = surface(1600, 900, 2.4);
  const next = random(41389);
  ctx.fillStyle = gradient(ctx, [0, 0, 0, 900], [[0, '#111522'], [.46, '#26343a'], [1, '#080a12']]);
  ctx.fillRect(0, 0, 1600, 900);
  glow(ctx, 800, 340, 720, 620, [[0, '#487c7f'], [.42, '#213038'], [1, '#11141b00']]);

  // Cửa cuối sảnh và các phù điêu chạy theo trục nhìn.
  const portal = [[682, 431], [682, 238], [708, 187], [800, 120], [892, 187], [918, 238], [918, 431]];
  shape(ctx, portal, '#0b111a', '#6d6146', 4);
  shape(ctx, [[722, 411], [722, 250], [800, 171], [878, 250], [878, 411]], '#18353a', '#393d3b', 3);
  glow(ctx, 800, 322, 128, 204, [[0, '#b4dcca80'], [.32, '#619e8e6a'], [1, '#26554e00']]);
  for (let bar = -3; bar <= 3; bar++) {
    shape(ctx, [[799 + bar * 18, 205 + Math.abs(bar) * 11], [803 + bar * 18, 208 + Math.abs(bar) * 11],
      [803 + bar * 18, 409], [799 + bar * 18, 409]], '#142b35', '#59888355', .7);
  }

  for (let z = 2540; z > -410; z -= 145) {
    const shift = Math.floor(z / 145) % 2 ? 89 : 0;
    for (let col = -8; col <= 8; col++) {
      const x = 180 * col + shift;
      const value = 21 + Math.floor(next() * 16) + Math.max(0, 12 - Math.abs(col) * 3);
      const tile = [project(x, 0, z), project(x + 177, 0, z), project(x + 177, 0, z + 142), project(x, 0, z + 142)];
      shape(ctx, tile, `rgb(${value - 4} ${value + 1} ${value + 6})`, '#0b1119');
      shape(ctx, [tile[0], project(x + 175, 0, z), project(x + 172, 0, z + 9), project(x + 4, 0, z + 9)], '#77847e20');
      if (next() > .48) shape(ctx, [project(x + 26, 0, z + 5), project(x + 46, 0, z + 74),
        project(x + 86, 0, z + 95), project(x + 66, 0, z + 67)], '#070c1380');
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
      gradient(ctx, [0, 0, 1600, 340], [[0, '#212833'], [.44, '#45423d'], [.58, '#4c4a38'], [1, '#111a24']]), '#111520', 2);
    shape(ctx, [...arch(46, 1049), ...arch(52, 1040).reverse()], '#a08b606b');
    for (const side of [-1, 1]) {
      const x = side < 0 ? -752 : 611;
      const body = ['#575345', '#1a202c', '#30333a'];
      const trim = ['#8a7956', '#282a31', '#4a4539'];
      masonry(ctx, x, z, 141, 270, 27, 580, body);
      for (let i = 0; i < 8; i++) {
        const y = 41 + i * 60;
        const a = project(x + 3, y, z);
        const b = project(x + 137, y, z);
        shape(ctx, [a, b, project(x + 137, y - 3, z), project(x + 3, y - 3, z)], '#080d15a0');
      }
      masonry(ctx, x - 17, z - 12, 175, 306, 0, 25, trim);
      masonry(ctx, x - 9, z - 7, 159, 291, 24, 51, body);
      masonry(ctx, x - 15, z - 12, 171, 306, 504, 522, trim);
      masonry(ctx, x - 24, z - 17, 189, 318, 568, 593, trim);

      if (z < 1930 && z > 0) {
        const [cx, cy] = project(x + 70, 245, z - 22);
        const size = 1050 / (z + 745);
        glow(ctx, cx, cy, 131 * size, 150 * size, [[0, '#89e7cb65'], [.34, '#3da08345'], [1, '#2d6c5900']]);
        shape(ctx, [[cx, cy - 30 * size], [cx + 13 * size, cy - 3 * size], [cx, cy + 24 * size], [cx - 13 * size, cy - 3 * size]],
          '#81d3b6', '#a8f1d9', size);
        shape(ctx, [[cx, cy + 21 * size], [cx + 27 * size, cy + 10 * size], [cx + 21 * size, cy + 31 * size],
          [cx, cy + 46 * size], [cx - 21 * size, cy + 31 * size], [cx - 27 * size, cy + 10 * size]], '#222831', '#847350', size * 2);
        shape(ctx, [[cx - 23 * size, cy + 17 * size], [cx, cy + 31 * size], [cx + 23 * size, cy + 17 * size],
          [cx, cy + 36 * size]], '#a29b736b');
      }
    }
  }

  glow(ctx, 800, 520, 612, 240, [[0, '#609c8b27'], [.45, '#345c6619'], [1, '#26474800']]);
  for (let i = 0; i < 90; i++) {
    const x = next() * 1600;
    const y = 210 + next() * 629;
    const radius = .35 + next() * 1.4;
    ctx.fillStyle = i % 3 ? '#d5bd824b' : '#a2f0d96b';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 800, 447, 1100, 660, [[0, '#06081100'], [.58, '#06081100'], [1, '#050710f5']]);
  grain(ctx, 1600, 900, 2918, 12);
  return canvas;
}

export function basalt() {
  const [canvas, ctx] = surface(1024, 768, 2);
  const next = random(9213);
  ctx.fillStyle = gradient(ctx, [70, 20, 840, 768], [[0, '#3b403d'], [.41, '#1a2429'], [.7, '#252e32'], [1, '#0f171e']]);
  ctx.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 380; i++) {
    const x = next() * 1024;
    const y = next() * 768;
    const shade = i % 3 ? '#b1a5850c' : '#04070d59';
    glow(ctx, x, y, 42 + next() * 190, 12 + next() * 87, [[0, shade], [1, '#0a101800']]);
  }
  for (let i = 0; i < 38; i++) {
    const x = next() * 1024;
    const y = next() * 768;
    const crack = [[x, y]];
    for (let j = 0; j < 6; j++) crack.push([crack.at(-1)[0] + next() * 34, crack.at(-1)[1] + next() * 28 - 16]);
    shape(ctx, [...crack, ...crack.slice(0, -1).reverse().map(([px, py]) => [px + 1, py + 2])], '#0a0e1590');
    shape(ctx, crack.map(([px, py]) => [px, py + 2]), null, '#9b9b8e20', .7);
  }
  grain(ctx, 1024, 768, 733, 27);
  return canvas;
}

export function seal() {
  const [canvas, ctx] = surface(750, 750, 2);
  const next = random(91);
  const center = 375;
  glow(ctx, center, center, 340, 355, [[0, '#36ad846d'], [.34, '#20746a53'], [.68, '#2b594522'], [1, '#0a101800']]);
  for (const r of [218, 241, 253, 279, 306]) {
    ctx.strokeStyle = r === 253 ? '#c1ad74bc' : '#bc9d6048';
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
      long ? '#dec894aa' : '#c2a36b83');
    ctx.restore();
  }

  shape(ctx, [[375, 75], [581, 371], [375, 674], [169, 371]], '#0e272c', '#cdb377', 5);
  shape(ctx, [[375, 75], [581, 371], [499, 373], [375, 182], [251, 373], [169, 371]],
    gradient(ctx, [180, 106, 558, 396], [[0, '#f7dc95'], [.22, '#7b633e'], [.67, '#463524'], [1, '#9b8057']]), '#efcf8b', 1.8);
  shape(ctx, [[169, 371], [251, 373], [375, 567], [499, 373], [581, 371], [375, 674]],
    gradient(ctx, [215, 391, 542, 648], [[0, '#5f4a2c'], [.31, '#c9a771'], [.54, '#42382b'], [1, '#a18c64']]), '#ba9a61', 2);
  shape(ctx, [[375, 190], [495, 373], [375, 560], [255, 373]], '#101f27', '#dae4b3', 2);
  const facets = [
    [[[375, 190], [375, 367], [255, 373]], '#235d56', '#83d6b5'],
    [[[375, 190], [495, 373], [375, 367]], '#072a2f', '#5bb69a'],
    [[[255, 373], [375, 367], [375, 560]], '#163533', '#509b76'],
    [[[375, 367], [495, 373], [375, 560]], '#3d9f86', '#113e3e'],
  ];
  for (const [points, top, bottom] of facets) shape(ctx, points, gradient(ctx, [300, 200, 484, 535], [[0, top], [1, bottom]]), '#98d6b4', 1.3);
  shape(ctx, [[375, 281], [427, 373], [375, 462], [323, 373]], '#2b785650', '#d2f5ba', 1.5);
  glow(ctx, center, center, 106, 132, [[0, '#c4f6cbb0'], [.3, '#76d69885'], [1, '#67bb8c00']]);
  shape(ctx, [[375, 328], [402, 373], [375, 415], [348, 373]], '#b6f5cb', '#efffca');
  for (let i = 0; i < 86; i++) {
    const angle = next() * Math.PI * 2;
    const distance = 122 + next() * 239;
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    const r = .4 + next() * 1.35;
    ctx.fillStyle = i % 4 ? '#dfc58c93' : '#c5ffde';
    ctx.fillRect(x, y, r, r);
  }
  return canvas;
}

export function icon() {
  const [canvas, ctx] = surface(64, 64);
  shape(ctx, [[32, 2], [62, 32], [32, 62], [2, 32]], '#131f27', '#d3b986', 2);
  shape(ctx, [[32, 10], [54, 32], [32, 54], [10, 32]], '#366b60', '#819f81', 1);
  shape(ctx, [[32, 20], [44, 32], [32, 44], [20, 32]], '#adf3d0', '#e3f9d2', 1);
  return canvas;
}
