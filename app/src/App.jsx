import React, { useCallback, useEffect, useMemo, useState } from 'react';
import H from './lib.js';
import Tour from './components/Tour.jsx';
import DocumentsView from './components/Documents.jsx';
import { Icon } from './components/ui.jsx';
import {
  OverviewView, SourcesView, CompaniesView, PersonasView, EntityView,
  ClaimsView, ReviewView, PacksView, ApiView,
} from './components/Views.jsx';

const REPO_URL = 'https://github.com/jamesallgood99/hivemind';
const EDITS_KEY = 'hivemind-review-v1';

const NAV = [
  { group: 'Start', items: [
    { id: 'overview', label: 'Overview', hint: 'this week', icon: 'overview' },
  ] },
  { group: 'Hive', items: [
    { id: 'documents', label: 'Documents', hint: 'foundation', icon: 'doc' },
    { id: 'sources', label: 'Sources', hint: 'inputs', icon: 'sources' },
    { id: 'claims', label: 'Claims', hint: 'with receipts', icon: 'claims' },
    { id: 'review', label: 'Review', hint: 'needs you', icon: 'review' },
  ] },
  { group: 'Serve', items: [
    { id: 'packs', label: 'Context packs', hint: 'per tool', icon: 'packs' },
    { id: 'api', label: 'API and MCP', hint: 'connect', icon: 'api' },
  ] },
  { group: 'Market', items: [
    { id: 'companies', label: 'Companies', icon: 'market' },
    { id: 'personas', label: 'Personas', icon: 'personas' },
  ] },
];
const VIEWS = NAV.flatMap((g) => g.items.map((i) => i.id));

const store = {
  get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

// Views live in the hash (#packs, #entity-northpeak) so a link opens the same screen.
function readHash() {
  const h = location.hash.slice(1);
  if (h.startsWith('entity-')) return { view: 'entity', entity: h.slice(7) };
  return { view: VIEWS.includes(h) ? h : 'overview', entity: null };
}

export default function App() {
  const [base, setBase] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [route, setRoute] = useState(readHash);
  const [edits, setEdits] = useState(() => store.get(EDITS_KEY, {}));
  const [filters, setFilters] = useState({ q: '', type: '', source: '', retired: false });
  const [pack, setPack] = useState({ tool: 'ci', segment: 'mid-market', maxAgeDays: 120, allowRestricted: true, competitors: [] });
  const [toastMsg, setToastMsg] = useState(null);
  const [docSel, setDocSel] = useState(null);

  useEffect(() => {
    fetch('./data/hivemind.json').then((r) => r.json()).then(setBase)
      .catch(() => setLoadError('Could not load data/hivemind.json. Run npm run dev from app/.'));
  }, []);
  useEffect(() => {
    const on = () => { setRoute(readHash()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToastMsg(null), 5000); return () => clearTimeout(t); }, [toastMsg]);

  // Review decisions are layered over the demo data and kept in this browser only.
  const data = useMemo(() => {
    if (!base) return null;
    const d = structuredClone(base);
    for (const c of d.claims) if (edits[c.id]) Object.assign(c, edits[c.id]);
    return d;
  }, [base, edits]);

  const saveEdits = (next) => { setEdits(next); store.set(EDITS_KEY, next); };
  const toast = useCallback((msg, undo) => setToastMsg({ msg, undo }), []);
  const go = useCallback((view, tool, f, doc) => {
    if (tool) setPack((p) => ({ ...p, tool }));
    if (doc) setDocSel(doc);
    if (f) setFilters((x) => ({ ...x, q: '', type: '', ...f }));
    location.hash = view;
  }, []);
  const onEntity = useCallback((id) => { location.hash = `entity-${id}`; }, []);
  const decide = (id, change, msg) => {
    const prev = edits;
    saveEdits({ ...edits, [id]: { ...(edits[id] ?? {}), ...change } });
    toast(msg, () => saveEdits(prev));
  };
  const reset = () => { const prev = edits; saveEdits({}); toast('Demo decisions cleared', () => saveEdits(prev)); };

  if (loadError) return <div className="main"><div className="banner error">{loadError}</div></div>;
  if (!data) return <div className="main"><p className="note">Loading the hive…</p></div>;

  const fresh = { fresh: 0, expiring: 0, expired: 0 };
  for (const c of data.claims) if (c.status !== 'retired') fresh[H.freshness(data, c)]++;
  const total = fresh.fresh + fresh.expiring + fresh.expired;
  const queue = data.claims.filter((c) => H.needsReview(data, c)).length;
  const current = route.view === 'entity'
    ? (data.personas.some((p) => p.id === route.entity) ? 'personas' : 'companies')
    : route.view;

  const props = { data, go, onEntity, toast };
  const view = {
    overview: <OverviewView {...props} />,
    documents: <DocumentsView {...props} selected={docSel} select={setDocSel} />,
    sources: <SourcesView {...props} />,
    claims: <ClaimsView {...props} filters={filters} setFilters={setFilters} />,
    review: <ReviewView {...props} decide={decide} edits={edits} reset={reset} />,
    packs: <PacksView {...props} pack={pack} setPack={setPack} />,
    api: <ApiView {...props} />,
    companies: <CompaniesView {...props} />,
    personas: <PersonasView {...props} />,
    entity: <EntityView {...props} id={route.entity} back={() => history.length > 1 ? history.back() : go(current)} />,
  }[route.view];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--ink)" />
            <path d="M11 7.5l4 2.3v4.6l-4 2.3-4-2.3V9.8z" fill="var(--a)" />
            <path d="M21 7.5l4 2.3v4.6l-4 2.3-4-2.3V9.8z" fill="var(--b)" />
            <path d="M16 16.2l4 2.3v4.6l-4 2.3-4-2.3v-4.6z" fill="var(--c)" />
          </svg>
          <span className="brand-name">Hivemind</span>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.map((g) => (
            <React.Fragment key={g.group}>
              <div className="nav-group-label">{g.group}</div>
              {g.items.map((it) => (
                <button key={it.id} aria-current={current === it.id ? 'page' : undefined} onClick={() => go(it.id)}>
                  <Icon name={it.icon} />{it.label}
                  <span className="verb-hint">{it.id === 'review' && queue ? `${queue} waiting` : it.hint}</span>
                </button>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div className="side-card">
          <h4>Company</h4>
          <div className="big">{data.meta.company}</div>
          <div className="sub">{data.companies.length - 1} companies, {data.personas.length} personas tracked</div>
        </div>
        <div className="side-card">
          <h4>Freshness</h4>
          <div className="fresh-stack" aria-hidden="true">
            <span style={{ width: `${(fresh.fresh / total) * 100}%`, background: 'var(--b)' }} />
            <span style={{ width: `${(fresh.expiring / total) * 100}%`, background: 'var(--flag)' }} />
            <span style={{ width: `${(fresh.expired / total) * 100}%`, background: 'var(--hi)' }} />
          </div>
          <div className="spectrum-labels"><span>{fresh.fresh} fresh</span><span>{fresh.expiring} expiring</span><span>{fresh.expired} expired</span></div>
        </div>
        <div className="sidebar-foot">
          <span className="mode-pill demo">Demo data</span>
          <a className="btn small ghost" href={REPO_URL} target="_blank" rel="noreferrer"><Icon name="github" />Source and method</a>
        </div>
      </aside>

      <main className="main">
        {route.view === 'overview' && (
          <div className="banner">
            <span>You're looking at demo data for Acme Corp, a fictional AP automation company. Every competitor, person and number is made up; the connectors are simulated.</span>
          </div>
        )}
        {view}
      </main>

      {toastMsg && (
        <div className="toast" role="status">
          <span>{toastMsg.msg}</span>
          {toastMsg.undo && <button onClick={() => { toastMsg.undo(); setToastMsg(null); }}>Undo</button>}
        </div>
      )}
      <Tour data={data} onGo={(v) => go(v)} />
    </div>
  );
}
