import { buoyPositions, buoyWidth, finish, gateWidth } from './slalom';
import type { Slalom } from './slalom';

const random = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return value - Math.floor(value);
};

export function makeRiver(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  const g = context;

  function ellipse(x: number, y: number, rx: number, ry: number, fill: string) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }

  return (run: Slalom, time: number) => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = Math.min(11, w / 45);
    const depth = Math.max(2.8, h / 132);
    const courseMid = w * .5;
    const skierY = h * .77;
    const camera = run.progress;
    const py = (position: number) => skierY - (position - camera) * depth;
    const px = (cross: number) => courseMid + cross * scale;
    const water = g.createLinearGradient(0, 0, w, h);
    water.addColorStop(0, '#4e857b');
    water.addColorStop(.52, '#29625f');
    water.addColorStop(1, '#204d4d');
    g.fillStyle = water;
    g.fillRect(0, 0, w, h);

    const bottom = camera + (skierY - h) / depth - 12;
    const top = camera + skierY / depth + 12;

    for (let i = Math.floor(bottom * 2); i < top * 2; i++) {
      for (let j = 0; j < 5; j++) {
        const seed = i * 19 + j;
        const x = w * random(seed + .3);
        const y = py(i / 2) + Math.sin(time + seed) * 2;
        g.strokeStyle = random(seed + 1) > .42 ? '#c1e1c319' : '#102d332b';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 12, y - 1.5, x + 17 + 27 * random(seed + 2), y + 1);
        g.stroke();
      }
    }

    for (const side of [-1, 1]) {
      const bank = (position: number) => courseMid + side * (scale * 16.8 + 5 * Math.sin(position * .034));
      const outer = side < 0 ? 0 : w;
      function strip(offset: number, fill: string) {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(outer, py(bottom));
        for (let position = bottom; position <= top + 3; position += 3) {
          g.lineTo(bank(position) + side * offset, py(position));
        }
        g.lineTo(outer, py(top + 3));
        g.fill();
      }
      strip(-13, '#1d4947');
      strip(-5, '#465c4a');
      strip(0, '#a29b79');
      strip(4, '#776f57');
      strip(18, '#7f8765');
      strip(24, '#4c6645');
      strip(49, '#415f43');
      for (let i = Math.floor(bottom / 2); i < top / 2; i++) {
        const y = py(i * 2);
        const rail = bank(i * 2) + side * 4;
        g.fillStyle = '#d1c6a4';
        g.fillRect(rail, y, 2, 2);
        g.fillStyle = '#d5ccaf45';
        g.fillRect(bank(i * 2) + side * 13, y, 3, 1);
        if (i % 3 !== 0) continue;
        const treeX = bank(i * 2) + side * (27 + random(i + side) * (w * .25));
        const radius = 8 + random(i * 3 + side) * 20;
        ellipse(treeX + 6, y + 7, radius + 1, radius * .76, '#203b328a');
        ellipse(treeX, y, radius, radius * .75, '#395e3d');
        for (let leaf = 0; leaf < 8; leaf++) {
          const angle = leaf * 2.4;
          const distance = radius * .67 * random(i * 7 + leaf);
          ellipse(treeX + Math.cos(angle) * distance, y + Math.sin(angle) * distance,
            radius * .39, radius * .32, leaf % 3 ? '#597d4970' : '#7b966264');
        }
      }
    }

    function marker(x: number, position: number, radius: number, color: string) {
      const y = py(position);
      if (y < -20 || y > h + 20) return;
      ellipse(x + 1, y + 3, radius + 4, radius * .77 + 3, '#d6f1d432');
      ellipse(x + 1.5, y + 1, radius + 1, radius, '#153d3d');
      ellipse(x, y - 1, radius, radius, color);
      ellipse(x - radius * .26, y - radius * .44, radius * .36, radius * .21, '#fff3d39c');
    }

    for (const gate of [0, finish]) {
      const y = py(gate);
      if (y < 0 || y > h) continue;
      g.strokeStyle = '#fff5dbb0';
      g.setLineDash([3, 4]);
      g.beginPath();
      g.moveTo(px(-gateWidth), y);
      g.lineTo(px(gateWidth), y);
      g.stroke();
      g.setLineDash([]);
      marker(px(-gateWidth), gate, 5, '#fb6a54');
      marker(px(gateWidth), gate, 5, '#fb6a54');
      g.fillStyle = '#e2eee2';
      g.font = 'bold 9px monospace';
      g.fillText(gate === 0 ? 'ENTRY GATE' : 'EXIT GATE', px(gateWidth) + 10, y + 3);
    }

    for (const [index, position] of buoyPositions.entries()) {
      const side = index % 2 === 0 ? 1 : -1;
      const x = px(side * buoyWidth);
      const y = py(position);
      const active = index === run.count && (run.phase === 'approach' || run.phase === 'course');
      marker(px(-1.15), position, 2.8, '#ebd37d');
      marker(px(1.15), position, 2.8, '#ebd37d');
      if (active) {
        g.strokeStyle = '#faffcaca';
        g.beginPath();
        g.arc(x, y - 1, 11 + Math.sin(time * 5), 0, Math.PI * 2);
        g.stroke();
      }
      marker(x, position, 6, index < run.count ? '#a4ce9b' : '#ff9756');
      if (y < -20 || y > h + 20) continue;
      g.fillStyle = '#f6f1db';
      g.font = 'bold 11px monospace';
      g.textAlign = side > 0 ? 'left' : 'right';
      g.fillText(String(index + 1), x + side * 15, y + 4);
      g.textAlign = 'left';
    }

    const boatY = py(run.boat);
    const skiY = py(run.progress);
    const skiX = px(run.x);
    const moving = run.speed > 1 && !['over', 'clear', 'won'].includes(run.phase);
    if (moving) {
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(courseMid + side * 4, boatY + 9);
        g.quadraticCurveTo(courseMid + side * 14, boatY + 32, courseMid + side * 62, boatY + 136);
        g.strokeStyle = '#c9ecdf48';
        g.lineWidth = 2;
        g.stroke();
        g.lineWidth = 1;
        for (let i = 0; i < 29; i++) {
          const age = (time * .72 + i / 29) % 1;
          ellipse(courseMid + side * (4 + age * 47 + random(i) * age * 8),
            boatY + 12 + age * 115, 1 + age * 3, 1, '#e1f4e04a');
        }
      }
      if (Math.abs(run.velocity) > 2) {
        for (let i = 0; i < 19; i++) {
          const age = (time * 2.2 + i / 19) % 1;
          const direction = Math.sign(run.velocity);
          ellipse(skiX - direction * age * (13 + random(i) * 13), skiY + age * (13 + random(i + 1) * 27),
            1.1 + age, .7 + age * .45, '#d5f7ea9b');
        }
      }
    }

    if (run.phase !== 'over') {
      g.strokeStyle = run.line.color;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(courseMid, boatY + 3);
      g.lineTo(px(run.handleX()), skiY - 5);
      g.stroke();
      g.lineWidth = 1;
    }

    g.save();
    g.translate(courseMid, boatY);
    ellipse(2, 2, 13, 23, '#163b3e8c');
    g.fillStyle = '#f1ead6';
    g.beginPath();
    g.moveTo(0, -21);
    g.quadraticCurveTo(9, -17, 10, -5);
    g.lineTo(9, 15);
    g.quadraticCurveTo(0, 19, -9, 15);
    g.lineTo(-10, -5);
    g.quadraticCurveTo(-9, -17, 0, -21);
    g.fill();
    g.fillStyle = '#273d3f';
    g.fillRect(-6, -6, 12, 4);
    g.fillRect(-6, 1, 12, 11);
    g.fillStyle = '#c2694e';
    g.fillRect(-8, 12, 16, 3);
    ellipse(3, 3, 2.3, 3, '#afc178');
    g.restore();

    const inWater = ['ready', 'tow', 'over'].includes(run.phase);
    g.save();
    g.translate(skiX, skiY);
    g.rotate(Math.max(-.8, Math.min(.8, run.velocity / 18)));
    if (inWater) ellipse(0, 2, 10, 7, '#c6e8df58');
    ellipse(0, 4, 2.7, inWater ? 7 : 12, '#202d30');
    ellipse(0, 0, 5.2, 5.5, '#e5c777');
    ellipse(0, -3, 3.2, 3.6, '#f2d5a5');
    g.restore();
  };
}
