import React from 'react';
import { AlienPixel } from './footer-alien.jsx';
import { PORTRAIT_TITLES } from './content/static-page-copy.mjs';

const TITLE_KEY = 'omar.portrait-title';
const HOLD_MS = 4000;
const longestTitle = PORTRAIT_TITLES.reduce((a, b) => a.length > b.length ? a : b);

function lastTitleIndex() {
  try {
    const last = Number.parseInt(sessionStorage.getItem(TITLE_KEY), 10);
    if (PORTRAIT_TITLES[last]) return last;
  } catch { /* Storage is optional. */ }
  return Math.floor(Math.random() * PORTRAIT_TITLES.length);
}

export function usePortraitTitle(visible, inView, reducedMotion) {
  const [index, next] = React.useReducer(i => (i + 1) % PORTRAIT_TITLES.length, null, lastTitleIndex);
  const [exiting, setExiting] = React.useState(false);

  // Start each reveal with a fresh title, including after a reload in this tab.
  React.useLayoutEffect(() => {
    if (visible) next();
  }, [visible]);

  React.useEffect(() => {
    try { sessionStorage.setItem(TITLE_KEY, String(index)); } catch { /* Cycle in memory. */ }
  }, [index]);

  React.useEffect(() => {
    if (!visible || !inView || reducedMotion) {
      setExiting(false);
      return;
    }
    if (exiting) return;
    const timer = setTimeout(() => setExiting(true), HOLD_MS);
    return () => clearTimeout(timer);
  }, [visible, inView, reducedMotion, exiting, index]);

  const advance = () => {
    setExiting(false);
    next();
  };
  const cycle = () => reducedMotion || exiting ? advance() : setExiting(true);
  return { text: PORTRAIT_TITLES[index], exiting, advance, cycle };
}

export function PortraitIdentity({ name, text, animate, exiting, advance }) {
  return <>
    <span className="hero-name-row">
      {name}
      <AlienPixel key={text} className="hero-name-alien" size="1em" title="" aria-hidden="true" />
    </span>
    <PortraitTitle text={text} animate={animate} exiting={exiting} advance={advance} />
  </>;
}

function PortraitTitle({ text, animate = false, exiting, advance }) {
  // Keep words together and give every title the same total stagger time.
  return (
    <span className="hero-name-title" data-sizing-title={longestTitle} aria-hidden="true">
      <span key={text} className={exiting ? 'is-exiting' : undefined}>
        {!animate ? text : Array.from(text.matchAll(/\S+/g), match => (
          <React.Fragment key={match.index}>
            {match.index > 0 && ' '}
            <span className="hero-title-word">
              {[...match[0]].map((letter, i) => {
                const progress = (match.index + i) / (text.length - 1);
                return <span key={i} className="hero-title-letter" style={{ '--letter-progress': progress }}
                  onAnimationEnd={progress === 1 && exiting ? event => {
                    if (event.animationName === 'letterExit') advance();
                  } : undefined}
                >{letter}</span>;
              })}
            </span>
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
