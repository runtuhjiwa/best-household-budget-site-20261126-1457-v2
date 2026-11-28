// NestEgg charts — plain canvas, no library. Both draw from real figures
// and scale crisply on retina screens (devicePixelRatio).

function setupCanvas(canvas, heightCss) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || canvas.parentElement.clientWidth;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(heightCss * dpr);
  canvas.style.height = heightCss + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, width, height: heightCss };
}

export function drawDonut(canvas, slices) {
  const { ctx, width, height } = setupCanvas(canvas, 220);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(width, height) / 2 - 14;
  const inner = r * 0.62;
  ctx.clearRect(0, 0, width, height);
  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ece6d4';
    ctx.fill();
    ctx.fillStyle = '#5c6656';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No spending yet', cx, cy);
    return;
  }
  let start = -Math.PI / 2;
  for (const s of slices) {
    const sweep = (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + sweep);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    start += sweep;
  }
  // Punch the hole and label the middle.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#22301f';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$' + Math.round(total).toLocaleString('en-US'), cx, cy - 8);
  ctx.fillStyle = '#5c6656';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('spent this month', cx, cy + 16);
}

export function drawBars(canvas, months) {
  const { ctx, width, height } = setupCanvas(canvas, 200);
  const max = Math.max(...months.map((m) => Math.max(m.income, m.spent)), 1);
  const padL = 8;
  const padB = 26;
  const padT = 12;
  const plotW = width - padL * 2;
  const plotH = height - padT - padB;
  const groupW = plotW / months.length;
  const barW = Math.min(26, (groupW - 14) / 2);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  months.forEach((m, i) => {
    const gx = padL + i * groupW + groupW / 2;
    const inH = (m.income / max) * plotH;
    const spH = (m.spent / max) * plotH;
    ctx.fillStyle = '#2e6b3e';
    ctx.fillRect(gx - barW - 2, padT + plotH - inH, barW, inH);
    ctx.fillStyle = '#c2571f';
    ctx.fillRect(gx + 2, padT + plotH - spH, barW, spH);
    ctx.fillStyle = '#5c6656';
    ctx.fillText(m.label, gx, height - 8);
  });
  // Baseline
  ctx.strokeStyle = '#e3dcc9';
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH + 0.5);
  ctx.lineTo(width - padL, padT + plotH + 0.5);
  ctx.stroke();
}
