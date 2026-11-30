// Rain: two layers of slanted streaks that read as weather without hiding the moor behind them.

export function drawSquall(ctx, intensity, seconds, height = 480) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const drop of DROPS) {
    const fall = (drop.y + seconds * drop.speed) % (height + 80);
    const y = fall - 40;
    const drift = seconds * 46 * drop.slant;
    const x = ((drop.x + drift) % (1420) + 1420) % 1420 - 70;
    ctx.strokeStyle = `rgba(198, 214, 236, ${(drop.alpha * intensity).toFixed(3)})`;
    ctx.lineWidth = drop.width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + drop.len * drop.slant, y + drop.len);
    ctx.stroke();
  }
  ctx.restore();
}

// The streaks themselves, seeded so a squall looks the same in every frame.
const DROPS = [];
const rand = (() => {
  let state = 0x9e3779b9;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 0x85ebca6b) + 0x27d4eb2f) >>> 0;
    return state / 4294967296;
  };
})();
for (let index = 0; index < 150; index += 1) {
  const near = index % 3 === 0;
  DROPS.push({
    x: rand() * 1420 - 70,
    y: rand() * 540,
    len: near ? 22 + rand() * 18 : 9 + rand() * 11,
    speed: near ? 900 + rand() * 220 : 620 + rand() * 160,
    alpha: near ? 0.24 + rand() * 0.14 : 0.12 + rand() * 0.1,
    width: near ? 1.7 : 1.1,
    slant: near ? 0.34 : 0.26,
  });
}

/** Draw the squall over the finished scene: `intensity` 0..1, `seconds` the world clock. */
