import React from 'react';
import { Pause, Play } from 'lucide-react';
import { AppIcon } from '../ui-icons.jsx';
import { usePrefersReducedMotion } from '../ui/hooks.js';
import { Button } from '../ui/controls.jsx';
import { PORTRAIT_TITLES } from '../content/static-page-copy.mjs';
import { createShapes } from './shapes.js';
import { createExposure, createCollage } from './photography.js';
import './study.css';

const studies = {
  shapes: { label: 'Shapes', create: createShapes },
  sides: { label: 'Sides', create: createCollage, choices: ['Artist', 'Designer', 'DJ'] },
  cinema: { label: 'Cinema', create: createExposure, choices: ['Page Builder', 'Disney'] },
  original: { label: 'Original' },
};

function readSelection() {
  const params = new URLSearchParams(location.search);
  const id = params.get('hero');
  const mode = Object.hasOwn(studies, id) ? id : 'shapes';
  const choices = studies[mode].choices;
  return { mode, choice: choices?.find(s => s.toLowerCase() === params.get('scene')) ?? choices?.[0] };
}

export default function Study({ Portrait, theme, galaxy }) {
  const [{ mode, choice }, select] = React.useState(readSelection);
  const [paused, setPaused] = React.useState(false);
  const reduced = usePrefersReducedMotion();
  const { choices, create } = studies[mode];
  const change = (id, scene = studies[id].choices?.[0]) => {
    const url = new URL(location.href);
    url.searchParams.set('hero', id);
    if (scene) url.searchParams.set('scene', scene.toLowerCase());
    else url.searchParams.delete('scene');
    history.replaceState(history.state, '', url);
    select({ mode: id, choice: scene });
  };

  return <div className="hero-study" data-study={mode}>
    <Portrait theme={theme} galaxy={galaxy} artwork={create && (props => (
      <Artwork key={mode + theme} {...props} mode={mode} theme={theme} choice={choice} paused={paused} />
    ))} />
    <div className="study-controls" role="group" aria-label="Compare hero portraits">
      {Object.entries(studies).map(([id, study]) => (
        <Button key={id} variant={mode === id ? 'primary' : 'quiet'} aria-pressed={mode === id}
          onClick={() => change(id)}>{study.label}</Button>
      ))}
    </div>
    {create && <div className="study-scenes" role="group" aria-label="Portrait scene">
      {choices?.map(name => <Button key={name} variant="quiet" aria-pressed={choice === name}
        onClick={() => change(mode, name)}>{name}</Button>)}
      {!reduced && !navigator.connection?.saveData && (
        <Button variant="quiet" aria-label={paused ? 'Play portrait artwork' : 'Pause portrait artwork'}
          onClick={() => setPaused(value => !value)}>
          <AppIcon icon={paused ? Play : Pause} size={14} />
          {!choices && (paused ? 'Play' : 'Pause')}
        </Button>
      )}
    </div>}
  </div>;
}

function Artwork({ mode, choice, theme, portraitRef, inView, statsVisible, title, prefersReducedMotion, paused }) {
  const canvasRef = React.useRef(null);
  const scene = React.useRef(null);
  const [visible, setVisible] = React.useState(!document.hidden);
  React.useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  const active = visible && inView;
  const still = paused || prefersReducedMotion || navigator.connection?.saveData === true;
  const identity = ['Designer', 'DJ', 'Artist', 'Designer', 'Artist', 'Designer', 'DJ'][PORTRAIT_TITLES.indexOf(title)];
  const shot = mode === 'sides' && statsVisible && !paused ? identity ?? choice : choice;
  const shotRef = React.useRef(shot);

  React.useEffect(() => {
    if (!active) return;
    const host = portraitRef.current;
    const image = host.querySelector('[data-hero-portrait]');
    const canvas = canvasRef.current;
    const styles = getComputedStyle(host);
    // Vite can shorten hex tokens. Canvas appends alpha and WebGL reads byte pairs.
    const token = name => styles.getPropertyValue(name).trim()
      .replace(/^#([\da-f])([\da-f])([\da-f])$/i, '#$1$1$2$2$3$3');
    const palette = {
      blue: token('--color-develop-blue'), pink: token('--color-preview-pink'), red: token('--color-ship-red'),
      fg: token('--fg-primary'), bg: token('--bg-page'), black: token('--color-omar-black'), white: token('--color-white'),
    };
    const cursor = { x: 0.5, y: 0.5, amount: 0 };
    const pointer = { ...cursor };
    const move = event => {
      const rect = host.getBoundingClientRect();
      cursor.x = (event.clientX - rect.left) / rect.width;
      cursor.y = (event.clientY - rect.top) / rect.height;
      cursor.amount = 1;
    };
    const leave = () => { cursor.amount = 0; };
    let disposed = false;
    let frame;
    let last = 0;
    let renderer;
    const draw = now => {
      if (disposed) return;
      if (still || now - last >= 1000 / 30 - 1) {
        last = now;
        for (const key of ['x', 'y', 'amount']) pointer[key] += (cursor[key] - pointer[key]) * 0.2;
        renderer.draw(still ? 0 : now * 0.001, pointer);
        if (!canvas.hasAttribute('data-ready')) canvas.dataset.ready = '';
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    function refresh() {
      if (!disposed && renderer && still) draw(performance.now());
    }
    const resize = () => {
      const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 2));
      if (!size || (size === canvas.width && size === canvas.height)) return;
      canvas.width = canvas.height = size;
      refresh();
    };
    const observer = new ResizeObserver(resize);
    const release = () => {
      if (disposed) return;
      disposed = true;
      delete canvas.dataset.ready;
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('webglcontextlost', release);
      scene.current = null;
      renderer?.dispose();
    };
    image.decode().then(() => {
      if (disposed) return;
      resize();
      renderer = studies[mode].create({ canvas, image, theme, palette, still, refresh });
      if (!renderer) return;
      scene.current = renderer;
      renderer.select?.(shotRef.current);
      observer.observe(canvas);
      canvas.addEventListener('webglcontextlost', release);
      if (!still) {
        host.addEventListener('pointermove', move);
        host.addEventListener('pointerleave', leave);
      }
      draw(performance.now());
    }).catch(release);
    return release;
  }, [active, mode, portraitRef, still, theme]);

  React.useEffect(() => {
    shotRef.current = shot;
    scene.current?.select?.(shot);
  }, [shot]);
  React.useEffect(() => {
    if (statsVisible && !still) scene.current?.pulse?.();
  }, [statsVisible, title, still]);

  return <canvas className="study-art" aria-hidden="true" ref={canvasRef} />;
}
