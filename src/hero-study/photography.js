import { ABOUT_PHOTOS } from '../content/about-photos.js';
import { CASE_STUDIES } from '../case-studies.js';
import { getCaseStudyCoverImage, getResponsiveCaseStudyImage } from '../case-study-media.mjs';

// Work in a 1000-unit artboard regardless of the responsive image selected.
const board = 1000;
function surface(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / board;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, board, board);
  return ctx;
}

function layer(width) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = width;
  return surface(canvas);
}

function portrait(ctx, image, fade) {
  const ratio = image.naturalWidth / image.naturalHeight;
  const w = Math.min(880, 940 * ratio);
  const h = w / ratio;
  ctx.drawImage(image, (board - w) / 2, board - h, w, h);
  const mask = ctx.createLinearGradient(0, fade, 0, board);
  mask.addColorStop(0, 'black');
  mask.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, board, board);
  ctx.globalCompositeOperation = 'source-over';
}

function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color + '00');
  disc(ctx, x, y, radius, g);
}

// A reproducible torn edge, so the paper doesn't shimmer between frames.
function paper(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    const steps = Math.ceil(Math.hypot(u - x, v - y) / 4);
    for (let n = 1; n <= steps; n++) {
      ctx.lineTo(x + (u - x) * n / steps + Math.sin(n * 37) * 4,
        y + (v - y) * n / steps + Math.cos(n * 71) * 4);
    }
  });
  ctx.closePath();
}

// Print the artwork once per scene or resolution. Only the layers move.
function printCollage(width, image, art, name, palette) {
  const { blue, pink, red, fg, bg, black, white } = palette;
  const back = layer(width);
  const cutout = layer(width);
  const front = layer(width);
  const dj = name === 'DJ';
  const designer = name === 'Designer';
  const accent = dj ? pink : designer ? blue : red;

  if (dj) {
    disc(back, 585, 469, 384, black);
    for (let radius = 190; radius < 382; radius += 4) {
      back.beginPath();
      back.arc(585, 469, radius, 0, Math.PI * 2);
      back.strokeStyle = white + (radius % 7 ? '36' : '9a');
      back.stroke();
    }
    disc(back, 585, 469, 188, accent);
  } else {
    disc(back, 618, 421, 315, accent);
  }
  // A second ink pass, slightly out of register with the photographic cutout.
  for (let y = 170; y < 843; y += 12) {
    for (let x = 90; x < 925; x += 12) {
      const weight = 1 - Math.hypot(x - 468, y - 520) / 400;
      if (weight > 0) disc(back, x, y, 5 * Math.sqrt(weight), fg);
    }
  }
  if (art) {
    back.save();
    paper(back, [[47, 362], [705, 130], [802, 568], [183, 794]]);
    back.clip();
    back.translate(53, 325);
    back.rotate(-.25);
    back.drawImage(art, -20, -22, designer ? 970 : 775, designer ? 545 : 775);
    back.restore();
    front.save();
    paper(front, [[285, 749], [896, 555], [941, 732], [323, 892]]);
    front.clip();
    front.translate(260, 660);
    front.rotate(-.27);
    front.drawImage(art, -100, designer ? -207 : -90, 885, designer ? 498 : 885);
    front.restore();
  }

  portrait(cutout, image, 746);
  const silhouette = layer(width);
  silhouette.drawImage(cutout.canvas, 0, 0, board, board);
  silhouette.globalCompositeOperation = 'source-in';
  silhouette.fillStyle = white;
  silhouette.fillRect(0, 0, board, board);
  const outline = silhouette.createLinearGradient(0, 565, 0, 740);
  outline.addColorStop(0, 'black');
  outline.addColorStop(1, 'transparent');
  silhouette.globalCompositeOperation = 'destination-in';
  silhouette.fillStyle = outline;
  silhouette.fillRect(0, 0, board, board);
  back.drawImage(silhouette.canvas, -9, 5, board, board);
  // Screen-printed tape across the bottom of the torn photograph.
  paper(front, [[129, 718], [390, 807], [374, 849], [108, 780]]);
  front.fillStyle = dj ? red : blue;
  front.fill();
  if (dj) {
    for (let i = 0; i < 100; i++) {
      const height = 18 + 85 * Math.pow(Math.sin(i * 12.81) * Math.sin(i * .2), 2);
      front.fillStyle = bg;
      front.fillRect(140 + i * 7, 705 - height / 2, 4, height);
    }
  }
  return [back.canvas, cutout.canvas, front.canvas];
}

export function createCollage({ canvas, image, palette, refresh, still }) {
  let art, name, layers, start;
  const images = new Map();
  const src = { Artist: ABOUT_PHOTOS.drawings.src, Designer: ABOUT_PHOTOS.designsystem.src, DJ: ABOUT_PHOTOS.flyers.src };
  return {
    select(next) {
      if (name === next) return;
      name = next;
      start = performance.now() / 1000;
      if (!images.has(name)) {
        const photo = new Image();
        images.set(next, photo);
        photo.onload = () => {
          if (name === next) { art = photo; layers = null; refresh(); }
        };
        photo.src = src[name];
      }
      art = images.get(name).naturalWidth ? images.get(name) : null;
      layers = null;
      if (art) refresh();
    },
    draw(t, pointer) {
      if (!layers || layers[0].width !== canvas.width) layers = printCollage(canvas.width, image, art, name, palette);
      const ctx = surface(canvas);
      const travel = still ? 0 : Math.pow(Math.max(0, 1 - (t - start) / .52), 3);
      const dx = (pointer.x - .5) * pointer.amount * 52;
      const dy = (pointer.y - .5) * pointer.amount * 42;
      ctx.drawImage(layers[0], -dx - 52 * travel, -dy + 14 * travel, board, board);
      ctx.drawImage(layers[1], 0, 0, board, board);
      ctx.drawImage(layers[2], dx + 78 * travel, dy + 5 * Math.sin(t * 1.65), board, board);
    },
    dispose() { images.forEach(photo => { photo.onload = null; }); },
  };
}

export function createExposure({ canvas, image, palette, still, refresh, theme }) {
  const { blue, red, white } = palette;
  const light = theme === 'light';
  let media, poster, plate, exposure;
  function unload() {
    if (poster) poster.onload = null;
    if (!media) return;
    media.pause();
    media.removeAttribute('src');
    media.load();
    media = null;
  }
  return {
    select(shot) {
      unload();
      const project = CASE_STUDIES.find(c => c.id === (shot === 'Disney' ? 'disney-uap' : 'page-builder'));
      poster = new Image();
      poster.onload = refresh;
      poster.src = getResponsiveCaseStudyImage(getCaseStudyCoverImage(project), 960);
      if (still || !project.coverVideo) return;
      media = document.createElement('video');
      media.muted = true;
      media.playsInline = true;
      media.loop = true;
      media.src = project.coverVideo;
      media.play().catch(() => { /* The poster stays visible if playback is blocked. */ });
    },
    draw(t, pointer) {
      const ctx = surface(canvas);
      const dx = (pointer.x - .5) * pointer.amount * 70 + Math.sin(t * .65) * 16;
      if (!plate || plate.canvas.width !== canvas.width) {
        plate = layer(canvas.width);
        exposure = layer(canvas.width);
        portrait(plate, image, 676);
      }
      // A backlit rim and a moving, narrow shaft of light behind the face.
      ctx.globalAlpha = light ? .6 : .95;
      glow(ctx, 365 + dx, 416, 307, blue);
      glow(ctx, 631 + dx, 418, 305, red);
      ctx.save();
      ctx.translate(500 + dx, 420 + (pointer.y - .5) * pointer.amount * 75);
      ctx.rotate(-.14);
      ctx.scale(1, .19);
      glow(ctx, 64, 0, 375, light ? red : white);
      ctx.scale(1, .055);
      glow(ctx, 42, 0, 381, white);
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.drawImage(plate.canvas, 0, 0, board, board);
      const frame = media?.readyState >= 2 ? media : poster.naturalWidth ? poster : null;
      if (!frame) return;
      const strip = surface(exposure.canvas);
      strip.drawImage(frame, 99 - dx * .25, 447, 813, 457);
      strip.globalCompositeOperation = 'multiply';
      const grade = strip.createLinearGradient(200 + dx, 0, 810 + dx, 0);
      grade.addColorStop(0, blue);
      grade.addColorStop(.52, white);
      grade.addColorStop(1, red);
      strip.fillStyle = grade;
      strip.fillRect(0, 450, board, 480);
      strip.globalCompositeOperation = 'destination-in';
      const rolloff = strip.createLinearGradient(0, 447, 0, 904);
      rolloff.addColorStop(0, 'transparent');
      rolloff.addColorStop(.3, 'black');
      rolloff.addColorStop(.63, 'black');
      rolloff.addColorStop(1, 'transparent');
      strip.fillStyle = rolloff;
      strip.fillRect(0, 0, board, board);
      strip.drawImage(plate.canvas, 0, 0, board, board);
      strip.globalCompositeOperation = 'source-over';
      ctx.globalCompositeOperation = light ? 'multiply' : 'screen';
      ctx.globalAlpha = light ? .97 : .75;
      ctx.drawImage(strip.canvas, 0, 0, board, board);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
    dispose: unload,
  };
}
