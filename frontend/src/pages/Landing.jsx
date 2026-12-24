import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { SECTIONS } from '../scene/sections';
import { hasWebGL } from '../scene/webgl';

const Scene = lazy(() => import('../scene/Scene'));

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const prefersReducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [webgl, setWebgl] = useState(() => hasWebGL());
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [section, setSection] = useState(0);
  const progress = useRef(0);
  const reduced = useMemo(prefersReducedMotion, []);
  const enter = user ? '/notes' : '/login';

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const next = Math.round(progress.current * (SECTIONS.length - 1));
      setSection((prev) => (prev === next ? prev : next));
      setPinned(null);
      setHover(null); // the camera moved, so any hovered object is stale
      document.body.style.cursor = '';
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.body.style.cursor = '';
    };
  }, []);

  const goTo = useCallback((id) => {
    const el = document.getElementById(`sec-${id}`);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [reduced]);

  // Clicking the ledger enters the app; clicking any other part flies to its section.
  const api = useMemo(() => ({
    setHover,
    select: (id) => { if (id === 'book') navigate(enter); else { setPinned(id); goTo(id); } },
  }), [navigate, enter, goTo]);

  const active = hover || pinned || SECTIONS[section].id;
  const current = SECTIONS.find((s) => s.id === active) || SECTIONS[0];

  return (
    <div className={`landing${webgl ? '' : ' no-webgl'}`}>
      <div className="stage" aria-hidden="true">
        {webgl && (
          <SceneBoundary onFail={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <Scene progress={progress} active={active} api={api} reduced={reduced} onFail={() => setWebgl(false)} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>

      <header className="landing-bar">
        <Link to="/" className="brand">Foolscap</Link>
        <nav aria-label="Account">
          <Link to={enter}>{user ? 'Open my notes' : 'Log in'}</Link>
        </nav>
      </header>

      <main>
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={`sec-${s.id}`} className="stop" aria-labelledby={`h-${s.id}`}>
            <div className="stop-copy">
              <p className="eyebrow">{s.eyebrow}</p>
              {i === 0 ? <h1 id={`h-${s.id}`}>{s.title}</h1> : <h2 id={`h-${s.id}`}>{s.title}</h2>}
              <p>{s.body}</p>
              {i === 0 && (
                <div className="cta">
                  <Link to={enter} className="button primary">Open the ledger</Link>
                  <button onClick={() => goTo('cards')}>Take the tour</button>
                </div>
              )}
              {i === 0 && webgl && <p className="hint">Click the ledger to begin. Scroll to explore.</p>}
              {i === SECTIONS.length - 1 && (
                <div className="cta"><Link to={enter} className="button primary">Open the ledger</Link></div>
              )}
            </div>
          </section>
        ))}
      </main>

      <aside className="plate" data-active={active} data-source={hover ? 'hover' : pinned ? 'pinned' : 'scroll'} aria-live="polite">
        <p className="plate-label">{current.label}</p>
        <ul>{current.specs.map((spec) => <li key={spec}>{spec}</li>)}</ul>
      </aside>

      <nav className="rail" aria-label="Sections">
        <ol>
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <button aria-label={s.label} aria-current={i === section ? 'true' : undefined} onClick={() => goTo(s.id)} />
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
