const els = {
  photoInput: document.getElementById('photoInput'),
  cropCanvas: document.getElementById('cropCanvas'),
  bannerCanvas: document.getElementById('bannerCanvas'),
  zoomRange: document.getElementById('zoomRange'),
  zoomIn: document.getElementById('zoomIn'),
  zoomOut: document.getElementById('zoomOut'),
  form: document.getElementById('bannerForm'),
  nameInput: document.getElementById('nameInput'),
  categoryInput: document.getElementById('categoryInput'),
  templateInput: document.getElementById('templateInput'),
  backgroundInput: document.getElementById('backgroundInput'),
  consentInput: document.getElementById('consentInput'),
  downloadButton: document.getElementById('downloadButton'),
  statusText: document.getElementById('statusText')
};

const BACKGROUNDS = {
  leftPortrait: {
    title: 'Plantilla 1: retrato vertical izquierdo',
    src: 'assets/backgrounds/fondo-01-retrato-izquierdo.png',
    slot: { shape: 'roundrect', x: 92, y: 315, w: 395, h: 455, r: 38 },
    badge: { x: 126, y: 706, w: 327, h: 56 }
  },
  rightPortrait: {
    title: 'Plantilla 2: retrato vertical derecho',
    src: 'assets/backgrounds/fondo-04-retrato-derecho.png',
    slot: { shape: 'roundrect', x: 620, y: 343, w: 390, h: 515, r: 34 },
    badge: { x: 660, y: 778, w: 310, h: 56 }
  },
  bottomLeft: {
    title: 'Plantilla 3: foto inferior izquierda',
    src: 'assets/backgrounds/fondo-05-inferior-izquierdo.png',
    slot: { shape: 'roundrect', x: 62, y: 500, w: 410, h: 430, r: 34 },
    badge: { x: 96, y: 844, w: 342, h: 56 }
  }
};

const state = {
  img: null,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  generated: false,
  bgCache: {}
};

const cropCtx = els.cropCanvas.getContext('2d');
const bannerCtx = els.bannerCanvas.getContext('2d');

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function getBackground(key) {
  if (!state.bgCache[key]) state.bgCache[key] = await loadImage(BACKGROUNDS[key].src);
  return state.bgCache[key];
}

function roundedRect(ctx, x, y, width, height, radius, fill, stroke) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function clipSlot(ctx, slot) {
  ctx.beginPath();
  if (slot.shape === 'circle') {
    ctx.arc(slot.x, slot.y, slot.r, 0, Math.PI * 2);
  } else {
    const { x, y, w, h, r } = slot;
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
  }
}

function drawSlotBorder(ctx, slot) {
  ctx.save();
  ctx.shadowColor = 'rgba(247,196,50,.8)';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#ffe88a';
  ctx.lineWidth = 7;
  clipSlot(ctx, slot);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a5200';
  ctx.lineWidth = 2;
  clipSlot(ctx, slot);
  ctx.stroke();
  ctx.restore();
}

function fitCover(img, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  return { w: img.width * s, h: img.height * s };
}

function textWithStroke(ctx, text, x, y, font, fill = '#fff', stroke = '#06144b', align = 'left', width = 6) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBadge(ctx, cfg, name, category) {
  const b = cfg.badge;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = 'rgba(2,6,23,.76)';
  roundedRect(ctx, b.x, b.y, b.w, b.h, 16, true, false);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,232,138,.6)';
  ctx.lineWidth = 2;
  roundedRect(ctx, b.x, b.y, b.w, b.h, 16, false, true);
  const displayName = name ? name.toUpperCase() : 'TU NOMBRE';
  const small = category ? category.toUpperCase() : 'CATEGORÍA';
  textWithStroke(ctx, displayName, b.x + b.w / 2, b.y + 25, '900 22px Arial Black', '#fff', '#06144b', 'center', 4);
  textWithStroke(ctx, small, b.x + b.w / 2, b.y + 48, '900 18px Arial Black', '#f7c432', '#06144b', 'center', 3);
  ctx.restore();
}

function fitImageToSquare(img, canvasSize) {
  const baseScale = Math.max(canvasSize / img.width, canvasSize / img.height);
  const w = img.width * baseScale * state.scale;
  const h = img.height * baseScale * state.scale;
  const x = (canvasSize - w) / 2 + state.offsetX;
  const y = (canvasSize - h) / 2 + state.offsetY;
  return { x, y, w, h };
}

function drawCrop() {
  const c = els.cropCanvas;
  cropCtx.clearRect(0, 0, c.width, c.height);
  const g = cropCtx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, '#123bba');
  g.addColorStop(1, '#020617');
  cropCtx.fillStyle = g;
  cropCtx.fillRect(0, 0, c.width, c.height);

  if (!state.img) {
    cropCtx.fillStyle = '#aeb9d6';
    cropCtx.textAlign = 'center';
    cropCtx.font = '700 18px system-ui';
    cropCtx.fillText('Sube una foto frontal', c.width / 2, c.height / 2 - 6);
    cropCtx.font = '500 13px system-ui';
    cropCtx.fillText('Ajusta el rostro con zoom y flechas', c.width / 2, c.height / 2 + 20);
    return;
  }

  const { x, y, w, h } = fitImageToSquare(state.img, c.width);
  cropCtx.drawImage(state.img, x, y, w, h);
  cropCtx.save();
  cropCtx.fillStyle = 'rgba(0,0,0,.30)';
  cropCtx.fillRect(0, 0, c.width, c.height);
  cropCtx.globalCompositeOperation = 'destination-out';
  roundedRect(cropCtx, 54, 35, 312, 350, 52, true, false);
  cropCtx.restore();
  cropCtx.strokeStyle = '#ffe88a';
  cropCtx.lineWidth = 5;
  roundedRect(cropCtx, 54, 35, 312, 350, 52, false, true);
  cropCtx.fillStyle = 'rgba(247,196,50,.95)';
  roundedRect(cropCtx, 78, 348, 264, 28, 14, true, false);
  cropCtx.fillStyle = '#06144b';
  cropCtx.font = '900 13px system-ui';
  cropCtx.textAlign = 'center';
  cropCtx.fillText('ZONA RECOMENDADA DEL ROSTRO', 210, 367);
}

function getCroppedPhotoImage() {
  const out = document.createElement('canvas');
  out.width = 1200;
  out.height = 1500;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#06144b';
  ctx.fillRect(0, 0, out.width, out.height);
  if (state.img) {
    const { x, y, w, h } = fitImageToSquare(state.img, 420);
    const ratio = out.width / 420;
    ctx.drawImage(state.img, x * ratio, (y - 55) * ratio, w * ratio, h * ratio);
  }
  return loadImage(out.toDataURL('image/png'));
}

function drawUserPhoto(ctx, userImg, cfg) {
  const slot = cfg.slot;
  ctx.save();
  clipSlot(ctx, slot);
  ctx.clip();
  let box;
  if (slot.shape === 'circle') {
    box = { x: slot.x - slot.r, y: slot.y - slot.r, w: slot.r * 2, h: slot.r * 2 };
  } else {
    box = slot;
  }
  const size = fitCover(userImg, box.w, box.h);
  const dx = box.x + (box.w - size.w) / 2;
  const dy = box.y + (box.h - size.h) / 2;
  ctx.drawImage(userImg, dx, dy, size.w, size.h);
  const fade = ctx.createLinearGradient(0, box.y + box.h * .55, 0, box.y + box.h);
  fade.addColorStop(0, 'rgba(2,6,23,0)');
  fade.addColorStop(1, 'rgba(2,6,23,.38)');
  ctx.fillStyle = fade;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.restore();
  drawSlotBorder(ctx, slot);
}

async function renderBanner() {
  const key = els.backgroundInput.value;
  const cfg = BACKGROUNDS[key];
  const ctx = bannerCtx;
  const bg = await getBackground(key);
  ctx.clearRect(0, 0, 1080, 1080);
  ctx.drawImage(bg, 0, 0, 1080, 1080);

  if (state.img) {
    const userImg = await getCroppedPhotoImage();
    drawUserPhoto(ctx, userImg, cfg);
    drawBadge(ctx, cfg, els.nameInput.value.trim(), els.categoryInput.value);
  } else {
    drawSlotBorder(ctx, cfg.slot);
  }

  state.generated = true;
}

els.photoInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  state.img = await loadImage(url);
  state.scale = 1;
  state.offsetX = 0;
  state.offsetY = 0;
  els.zoomRange.value = '1';
  drawCrop();
  await renderBanner();
  updateStatus();
});

els.zoomRange.addEventListener('input', async () => {
  state.scale = Number(els.zoomRange.value);
  drawCrop();
  await renderBanner();
});
els.zoomIn.addEventListener('click', async () => {
  els.zoomRange.value = Math.min(2.6, Number(els.zoomRange.value) + .08);
  state.scale = Number(els.zoomRange.value);
  drawCrop();
  await renderBanner();
});
els.zoomOut.addEventListener('click', async () => {
  els.zoomRange.value = Math.max(.7, Number(els.zoomRange.value) - .08);
  state.scale = Number(els.zoomRange.value);
  drawCrop();
  await renderBanner();
});
document.querySelectorAll('[data-move]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const dir = btn.dataset.move;
    if (dir === 'left') state.offsetX -= 12;
    if (dir === 'right') state.offsetX += 12;
    if (dir === 'up') state.offsetY -= 12;
    if (dir === 'down') state.offsetY += 12;
    drawCrop();
    await renderBanner();
  });
});

function validateReadyForDownload() {
  const name = els.nameInput.value.trim();
  if (!state.img) {
    els.statusText.textContent = 'Sube una foto para generar tu banner.';
    els.photoInput.focus();
    return false;
  }
  if (!name) {
    els.statusText.textContent = 'El nombre es obligatorio para descargar el banner.';
    els.nameInput.focus();
    return false;
  }
  if (!els.consentInput.checked) {
    els.statusText.textContent = 'Debes confirmar que tienes autorización para usar esta imagen.';
    els.consentInput.focus();
    return false;
  }
  return true;
}

function updateStatus() {
  if (!state.img) {
    els.statusText.textContent = 'Sube una foto para empezar.';
    return;
  }
  if (!els.nameInput.value.trim()) {
    els.statusText.textContent = 'Foto cargada. Ahora escribe el nombre obligatorio.';
    return;
  }
  if (!els.consentInput.checked) {
    els.statusText.textContent = 'Vista previa lista. Marca la autorización para poder descargar.';
    return;
  }
  els.statusText.textContent = 'Banner listo. Puedes descargar el PNG.';
}

els.downloadButton.addEventListener('click', async () => {
  if (!validateReadyForDownload()) return;
  await renderBanner();
  const bgName = els.backgroundInput.value;
  const safeName = els.nameInput.value.trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'usuario';
  const link = document.createElement('a');
  link.download = `banner-lista3-${safeName}-${bgName}.png`;
  link.href = els.bannerCanvas.toDataURL('image/png');
  link.click();
  els.statusText.textContent = 'PNG descargado correctamente.';
});


['nameInput', 'categoryInput', 'templateInput', 'backgroundInput', 'consentInput'].forEach(id => {
  ['input', 'change'].forEach(eventName => {
    els[id].addEventListener(eventName, async () => {
      await renderBanner();
      updateStatus();
    });
  });
});

drawCrop();
renderBanner();
