import React, { useMemo, useState } from 'react';
import H from '../lib.js';
import Claim, { fmtDate, sourceVars, entityName } from './Claim.jsx';
import { Icon, scoreTint, variantVars } from './ui.jsx';
import { DocChange } from './Documents.jsx';

// Claim types grouped the way a PMM thinks about them; used by the coverage matrix.
export const GROUPS = [
  { key: 'pricing', label: 'Pricing', types: ['pricing', 'packaging'] },
  { key: 'competitive', label: 'Competitive', types: ['positioning', 'feature', 'review_theme'] },
  { key: 'voice', label: 'Customer voice', types: ['objection', 'persona_pain', 'win_reason', 'loss_reason'] },
  { key: 'messaging', label: 'Messaging', types: ['message', 'search'] },
  { key: 'market', label: 'Market', types: ['market_event', 'analyst', 'partner'] },
  { key: 'findings', label: 'Tool findings', types: ['finding'] },
];

function Head({ title, sub, children }) {
  return (
    <header className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

function Section({ title, sub, children }) {
  return (
    <section className="section">
      <div className="section-head"><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ Overview */
export function OverviewView({ data, go, onEntity, toast }) {
  const [all, setAll] = useState(false);
  const changed = H.whatsChanged(data, 7);
  const hot = changed.filter((c) => c.impact === 'high');
  const live = data.claims.filter((c) => H.servable(data, c));
  const queue = data.claims.filter((c) => H.needsReview(data, c));
  const packs = useMemo(() => data.packs.map((p) => ({ p, k: H.buildPack(data, p.id) })), [data]);

  // Coverage: how many claims of each group each tool's pack carries.
  const cov = packs.map(({ p, k }) => {
    const byId = Object.fromEntries(data.claims.map((c) => [c.id, c]));
    const cells = GROUPS.map((g) => {
      const inScope = g.types.some((t) => p.types.includes(t));
      const items = k.claims.filter((x) => g.types.includes(x.type)).map((x) => byId[x.id]);
      const flag = items.some((c) => c.status !== 'verified' || c.conflict);
      return { g, inScope, n: items.length, flag };
    });
    return { p, cells };
  });
  const max = Math.max(...cov.flatMap((r) => r.cells.map((c) => c.n)), 1);

  const digest = () => {
    const lines = [`Hivemind digest, week of ${fmtDate(data.meta.as_of)}`, '', ...changed.map((c) => `- ${c.impact === 'high' ? '[High] ' : ''}${c.text} (${data.sources.find((s) => s.id === c.source)?.name}, ${fmtDate(c.observed)})`)];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => toast('Weekly digest copied'), () => toast('Copy is blocked in this window'));
  };

  return (
    <>
      <Head title="This week in the hive" sub={`${hot.length} high-impact changes landed once, with evidence, and reached the ${data.packs.length} tools that read from Hivemind.`}>
        <button className="btn" onClick={digest}><Icon name="copy" />Copy digest</button>
        <button className="btn primary" onClick={() => go('review')}><Icon name="review" />Review {queue.length} claims</button>
      </Head>

      <div className="kpis">
        <div className="kpi"><b>{live.length}</b><span>claims served, every one cited</span></div>
        <div className="kpi"><b>{data.sources.length}</b><span>sources feeding the hive</span></div>
        <div className="kpi"><b>{changed.length}</b><span>new claims in the last 7 days</span></div>
        <div className="kpi"><b style={{ color: 'var(--flag-ink)' }}>{queue.length}</b><span>waiting for a human</span></div>
      </div>

      {(() => {
        const doc = (data.documents || []).find((d) => d.status === 'updated' && d.kind === 'persona');
        if (!doc) return null;
        const crit = doc.changes.find((c) => c.section.startsWith('Buying criteria')) ?? doc.changes[0];
        const tools = data.packs.filter((p) => doc.affects?.includes(p.id));
        return (
          <section className="section">
            <div className="section-head"><h2>Persona updated</h2><p>{fmtDate(doc.updated)} · {doc.title.replace('Persona: ', '')} {doc.previous} → {doc.version}</p></div>
            <div className="panel persona-update">
              <div>
                <span className="chip hot">Significant change</span>
                <h3>CFOs now buy on predictable cost first, not speed.</h3>
                <p>The CFO persona moved budget predictability to the top of the buying criteria and added quarter-end bill spikes as a pain. Four sources point the same way: the pricing survey, win/loss interviews, a GTM Simulator run and Prospecting Agents reply rates.</p>
                <p>The messaging framework and the pitch deck still lead with “Close faster.” The {tools.length} tools that read this persona get v3 in their next context pack.</p>
                <div className="trace" style={{ marginTop: 0 }}>{tools.map((t) => <span key={t.id} className="chip src-a">{t.name}</span>)}</div>
                <div className="actions">
                  <button className="btn primary small" onClick={() => go('documents', null, null, doc.id)}>See the change and evidence</button>
                  <button className="btn small" onClick={() => go('packs', 'gtm')}>Open GTM Simulator pack</button>
                </div>
              </div>
              <DocChange change={crit} />
            </div>
          </section>
        );
      })()}

      <Section title="Coverage by tool" sub="Read this before you trust a tool's output. A thin cell means that tool is working blind on that topic.">
        <div className="panel matrix-wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th>Tool</th>
                {GROUPS.map((g) => <th key={g.key} className="vcol cov-col" style={{ color: 'var(--ink-2)' }}>{g.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {cov.map(({ p, cells }) => (
                <tr key={p.id}>
                  <td className="seg"><button className="seg-btn" onClick={() => go('packs', p.id)}>{p.name}</button></td>
                  {cells.map(({ g, inScope, n, flag }) => (
                    <td key={g.key} className="cell">
                      {inScope
                        ? <div className={`cell-inner ${flag ? 'flag' : ''}`} style={scoreTint(15 + (n / max) * 75)}>{n}</div>
                        : <div className="cell-inner none">not needed</div>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="matrix-legend">
            <span>Claims in pack<span className="ramp" style={{ background: 'linear-gradient(90deg, rgb(236,239,243), rgb(31,74,168))' }} />more</span>
            <span><span className="swatch" style={{ boxShadow: 'inset 0 0 0 2px var(--flag)' }} />Includes an unreviewed or disputed claim</span>
          </div>
        </div>
      </Section>

      <div className="two-col section">
        <section>
          <div className="section-head"><h2>What changed, last 7 days</h2><p>High impact first</p></div>
          <div className="panel claim-list">
            {(all ? changed : changed.slice(0, 6)).map((c) => <Claim key={c.id} data={data} claim={c} onEntity={onEntity} />)}
            {changed.length > 6 && (
              <div style={{ paddingTop: 10 }}>
                <button className="toggle-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${changed.length} changes`}</button>
              </div>
            )}
          </div>
        </section>
        <section>
          <div className="section-head"><h2>Context packs</h2><p>Tokens used of each budget</p></div>
          <div className="panel">
            {packs.map(({ p, k }, i) => (
              <div key={p.id} className="hbar" style={{ gridTemplateColumns: '150px 1fr 64px', cursor: 'pointer' }} onClick={() => go('packs', p.id)}>
                <span>{p.name}</span>
                <span className="track"><span className="fill" style={{ width: `${Math.min(100, (k.stats.tokens / k.stats.budget) * 100)}%`, background: `var(--${['a', 'b', 'c', 'd'][i % 4]})` }} /></span>
                <span className="n">{k.stats.claims} claims</span>
              </div>
            ))}
          </div>
          <div className="reco" style={variantVars(3)}>
            <span className="reco-icon"><Icon name="stress" /></span>
            <div>
              <p><b>NorthPeak ERP turned frenemy.</b> Its new AP module shows up in calls, deals lost and its own marketplace in the same week.</p>
              <p className="caveat">Still a partner in mid-market. Check the enterprise battlecard before the next QBR.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Sources */
export function SourcesView({ data, go }) {
  const counts = {};
  for (const c of data.claims) counts[c.source] = (counts[c.source] ?? 0) + 1;
  const table = (kind) => (
    <div className="table-wrap">
      <table className="data">
        <thead><tr><th>Source</th><th>What Hivemind extracts</th><th>Method</th><th>Scope</th><th>Refresh</th><th>Items</th><th>Claims</th><th>Status</th></tr></thead>
        <tbody>
          {data.sources.filter((s) => s.kind === kind).map((s) => (
            <tr key={s.id} className="clickable" onClick={() => go('claims', null, { source: s.id })} style={sourceVars(data, s.id)}>
              <td><b><span className="dot-src" />{s.name}</b></td>
              <td className="pain-cell">{s.what}</td>
              <td>{s.method}</td>
              <td className="pain-cell">{s.scope}</td>
              <td>{s.refresh}</td>
              <td>{s.items.toLocaleString()}</td>
              <td><b>{counts[s.id] ?? 0}</b></td>
              <td><span className="status-live">Synced</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      <Head title="Sources" sub="Internal sources carry customer truth. External sources carry market truth. Each has a connector, an allowlisted scope and a refresh cadence. Connectors are simulated in this demo." />
      <div className="reco" style={{ ...variantVars(2), marginTop: 0, marginBottom: 20 }}>
        <span className="reco-icon"><Icon name="doc" /></span>
        <div style={{ flex: 1 }}>
          <p><b>Foundation documents come first.</b> {(data.documents || []).length} documents, including the company knowledge base and {(data.documents || []).filter((d) => d.kind === 'persona').length} personas, define what Acme believes. Every source below is checked against them.</p>
          <p className="caveat"><button className="toggle-link" onClick={() => go('documents')}>Open documents</button></p>
        </div>
      </div>
      <Section title="Internal" sub="Calls, notes, Slack, decks, docs, CRM and tool write-backs">{table('internal')}</Section>
      <Section title="External" sub="Competitors, trade press, analysts, reviews, search and partners">{table('external')}</Section>
    </>
  );
}

/* ------------------------------------------------------------------ Companies and personas */
const REL_CHIP = { competitor: 'flagged', partner: 'src-a', us: 'neutral' };

export function CompaniesView({ data, onEntity }) {
  const order = ['us', 1, 2, 'frenemy', 'partner'];
  const list = [...data.companies].sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));
  return (
    <>
      <Head title="Companies" sub="Each company carries a relationship per segment, so a frenemy can be a partner in mid-market and a competitor in enterprise." />
      <div className="brand-row">
        {list.map((co) => {
          const rec = { Win: 0, Parity: 0, Loss: 0 };
          for (const f of data.features) if (f[co.id]) rec[f[co.id]]++;
          const n = data.claims.filter((c) => c.entities.includes(co.id) && c.status !== 'retired').length;
          return (
            <button key={co.id} className="panel brand-card" onClick={() => onEntity(co.id)}>
              <h3>{co.name} {co.id === 'acme' && <span className="us-tag">us</span>}</h3>
              <div className="rels">
                {Object.entries(co.relationship).filter(([, r]) => r !== 'us').map(([seg, r]) => (
                  <span key={seg} className={`chip ${REL_CHIP[r] ?? 'neutral'}`}>{seg === 'all' ? r : `${seg}: ${r}`}</span>
                ))}
              </div>
              <p className="summary">{co.summary}</p>
              <div className="record">
                <span className="h2h-delta win">{rec.Win} win</span>
                <span className="h2h-delta tie">{rec.Parity} parity</span>
                <span className="h2h-delta loss">{rec.Loss} loss</span>
                <span className="note">{n} claim{n === 1 ? '' : 's'}</span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}

export function PersonasView({ data, onEntity }) {
  return (
    <>
      <Head title="Personas" sub="Who buys, what hurts and how they decide, built from calls, interviews and CAB sessions." />
      <div className="role-pains">
        {data.personas.map((p) => {
          const n = data.claims.filter((c) => c.entities.includes(p.id) && c.status !== 'retired').length;
          return (
            <div key={p.id} className="panel">
              <h3><button className="seg-btn toggle-link" style={{ fontSize: 14, color: 'var(--ink)' }} onClick={() => onEntity(p.id)}>{p.name}</button></h3>
              <div className="sub">{p.segment} · {n} claims</div>
              <div className="panel-title" style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 6 }}>Pains</div>
              <ul className="checks small" style={{ marginTop: 0 }}>{p.pains.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="panel-title" style={{ fontSize: 12, color: 'var(--ink-3)', margin: '12px 0 6px' }}>Buys on</div>
              <div className="trace" style={{ marginTop: 0 }}>{p.criteria.map((x) => <span key={x} className="chip neutral">{x}</span>)}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function EntityView({ data, id, back, onEntity }) {
  const e = H.getEntity(data, id);
  if (!e) return <p className="empty">No entity called {id}.</p>;
  const p = e.profile;
  const RATE = { Win: 'win', Parity: 'tie', Loss: 'loss' };
  return (
    <>
      <button className="btn ghost small" onClick={back} style={{ marginBottom: 10 }}><Icon name="back" />Back</button>
      <Head title={p.name} sub={p.summary ?? `${p.segment} buyer. Buys on ${p.criteria.join(', ').toLowerCase()}.`} />
      {e.kind === 'company' && (
        <div className="trace" style={{ marginTop: -8, marginBottom: 16 }}>
          {Object.entries(p.relationship).map(([seg, r]) => <span key={seg} className={`chip ${REL_CHIP[r] ?? 'neutral'}`}>{seg === 'all' ? r : `${seg}: ${r}`}</span>)}
        </div>
      )}
      <div className="kpis">
        <div className="kpi"><b>{e.claims.length}</b><span>live claims</span></div>
        <div className="kpi"><b>{new Set(e.claims.map((c) => c.source)).size}</b><span>sources</span></div>
        <div className="kpi"><b style={e.conflicts.length ? { color: 'var(--flag-ink)' } : undefined}>{e.conflicts.length}</b><span>open conflicts</span></div>
        <div className="kpi"><b>{e.claims[0] ? fmtDate(e.claims[0].observed) : '–'}</b><span>last signal</span></div>
      </div>
      <div className="two-col section">
        <section>
          <div className="section-head"><h2>Timeline</h2><p>Newest first</p></div>
          <div className="panel claim-list">{e.claims.map((c) => <Claim key={c.id} data={data} claim={c} onEntity={onEntity} />)}</div>
        </section>
        <section>
          {e.plans.length > 0 && (
            <>
              <div className="section-head"><h2>Plans and pricing</h2></div>
              <div className="table-wrap">
                <table className="data"><thead><tr><th>Plan</th><th>Price</th><th>Model</th></tr></thead>
                  <tbody>{e.plans.map((x) => <tr key={x.plan}><td><b>{x.plan}</b></td><td>{x.price}</td><td className="pain-cell">{x.model}</td></tr>)}</tbody>
                </table>
              </div>
            </>
          )}
          {e.features.some((f) => f.rating) && (
            <div className="section">
              <div className="section-head"><h2>Feature scorecard</h2><p>From the CI Tracker</p></div>
              <div className="panel">
                {e.features.map((f) => (
                  <div key={f.name} className="score-row"><span>{f.name}</span><span className={`h2h-delta ${RATE[f.rating] ?? 'tie'}`}>{f.rating}</span></div>
                ))}
              </div>
            </div>
          )}
          {e.kind === 'persona' && (
            <div className="panel">
              <div className="panel-title">Pains</div>
              <ul className="checks">{p.pains.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="panel-title" style={{ marginTop: 14 }}>Buying criteria</div>
              <ul className="checks">{p.criteria.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Claims */
export function ClaimsView({ data, filters, setFilters, onEntity }) {
  const types = [...new Set(data.claims.map((c) => c.type))];
  const list = H.searchClaims(data, filters.q, { type: filters.type, source: filters.source, includeRetired: filters.retired });
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <>
      <Head title="Claims" sub="Every statement Hivemind knows, ranked by confidence, impact and recency. Each one shows where it came from, who said it and when it expires." />
      <div className="filters">
        <input type="search" placeholder="Search claims, e.g. NorthPeak pricing" value={filters.q} onChange={set('q')} style={{ flex: 1, minWidth: 220 }} aria-label="Search claims" />
        <select value={filters.type} onChange={set('type')} aria-label="Type"><option value="">All types</option>{types.map((t) => <option key={t} value={t}>{H.TYPE_LABEL[t]}</option>)}</select>
        <select value={filters.source} onChange={set('source')} aria-label="Source"><option value="">All sources</option>{data.sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <label className="check"><input type="checkbox" checked={filters.retired} onChange={set('retired')} />Show retired</label>
      </div>
      <p className="note" style={{ marginBottom: 8 }}>{list.length} claim{list.length === 1 ? '' : 's'}</p>
      <div className="panel claim-list">
        {list.length ? list.map((c) => <Claim key={c.id} data={data} claim={c} onEntity={onEntity} />) : <p className="empty">No claims match. Try fewer words.</p>}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Review */
export function ReviewView({ data, decide, edits, reset, onEntity }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const queue = data.claims.filter((c) => H.needsReview(data, c));
  return (
    <>
      <Head title="Review queue" sub="Low-confidence extractions, conflicts, expired claims and tool write-backs wait here. Approve to verify, edit to correct it everywhere it was served, or retire it from every pack.">
        {Object.keys(edits).length > 0 && <button className="btn" onClick={reset}><Icon name="undo" />Reset demo decisions</button>}
      </Head>
      <div className="banner"><span>Your decisions stay in this browser. In production they write back to the store and every tool's next pack.</span></div>
      <div className="panel claim-list">
        {queue.length === 0 && <p className="empty">Queue clear. New claims show up here as sources sync.</p>}
        {queue.map((c) => (
          <Claim key={c.id} data={data} claim={c} onEntity={onEntity} open={!!c.conflict}>
            {editing === c.id ? (
              <div className="composer" style={{ marginTop: 10 }}>
                <textarea rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Corrected claim" autoFocus />
                <div className="row">
                  <button className="btn primary small" onClick={() => { decide(c.id, { text: draft.trim() || c.text, status: 'verified', conflict: null }, 'Corrected everywhere it was served'); setEditing(null); }}><Icon name="check" />Save and verify</button>
                  <button className="btn small" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="claim-actions">
                <span className="reason">{H.needsReview(data, c)}</span>
                <span style={{ flex: 1 }} />
                <button className="btn primary small" onClick={() => decide(c.id, { status: 'verified', conflict: null }, 'Approved. Every pack now serves it as verified.')}><Icon name="check" />Approve</button>
                <button className="btn small" onClick={() => { setEditing(c.id); setDraft(c.text); }}><Icon name="edit" />Edit</button>
                <button className="btn small" onClick={() => decide(c.id, { status: 'retired' }, 'Retired. Pulled from every pack.')} style={{ color: 'var(--danger)' }}>Retire</button>
              </div>
            )}
          </Claim>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Context packs */
export function PacksView({ data, pack, setPack, toast, onEntity }) {
  const pk = H.buildPack(data, pack.tool, pack);
  const preset = data.packs.find((p) => p.id === pack.tool);
  const comps = data.companies.filter((c) => c.id !== 'acme');
  const inScope = (id) => !pack.competitors.length || pack.competitors.includes(id);
  const toggle = (id) => {
    const cur = pack.competitors.length ? pack.competitors : comps.map((c) => c.id);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setPack({ ...pack, competitors: next.length === comps.length ? [] : next });
  };
  const json = JSON.stringify(pk, null, 2);
  const copy = () => navigator.clipboard?.writeText(json).then(() => toast('Pack copied'), () => toast('Copy is blocked in this window'));
  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `hivemind-${pack.tool}-pack.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const pct = (pk.stats.tokens / pk.stats.budget) * 100;
  const byId = Object.fromEntries(data.claims.map((c) => [c.id, c]));
  return (
    <>
      <Head title="Context packs" sub="Pick a tool. Hivemind assembles the entities it needs and the freshest cited claims, ranked by confidence and impact and trimmed to its token budget.">
        <button className="btn" onClick={download}><Icon name="download" />Download JSON</button>
        <button className="btn primary" onClick={copy}><Icon name="copy" />Copy pack</button>
      </Head>
      <div className="tabs" role="tablist" aria-label="Tool" style={{ marginBottom: 14 }}>
        {data.packs.map((p) => <button key={p.id} role="tab" aria-selected={p.id === pack.tool} onClick={() => setPack({ ...pack, tool: p.id })}>{p.name}</button>)}
      </div>
      <div className="filters">
        <select value={pack.segment} onChange={(e) => setPack({ ...pack, segment: e.target.value })} aria-label="Segment"><option value="mid-market">Mid-market</option><option value="enterprise">Enterprise</option></select>
        <select value={pack.maxAgeDays} onChange={(e) => setPack({ ...pack, maxAgeDays: +e.target.value })} aria-label="Max age"><option value={30}>Last 30 days</option><option value={60}>Last 60 days</option><option value={120}>Last 120 days</option></select>
        <label className="check"><input type="checkbox" checked={pack.allowRestricted} onChange={(e) => setPack({ ...pack, allowRestricted: e.target.checked })} />Include restricted call data</label>
      </div>
      <div className="row" style={{ marginBottom: 16, gap: 6 }}>
        <span className="note" style={{ marginRight: 4 }}>Companies in scope</span>
        {comps.map((c) => <button key={c.id} className="chip-toggle" aria-pressed={inScope(c.id)} onClick={() => toggle(c.id)}>{c.name}</button>)}
      </div>
      <div className="kpis">
        <div className="kpi"><b>{pk.stats.claims}</b><span>cited claims</span></div>
        <div className="kpi"><b>{pk.stats.tokens.toLocaleString()}</b><span>of {pk.stats.budget.toLocaleString()} tokens</span><div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${Math.min(100, pct)}%` }} /></div></div>
        <div className="kpi"><b>{pk.entities.companies.length}</b><span>companies, as {pack.segment} sees them</span></div>
        <div className="kpi"><b>{pk.stats.dropped_for_budget}</b><span>claims cut for budget</span></div>
      </div>
      <div className="two-col section">
        <section>
          <div className="section-head"><h2>{preset.name} pack</h2><p>Writes back: {preset.writes.toLowerCase()}</p></div>
          <div className="panel"><pre className="pack-json">{json}</pre></div>
        </section>
        <section>
          <div className="section-head"><h2>Top claims in this pack</h2></div>
          <div className="panel claim-list">{pk.claims.slice(0, 8).map((x) => <Claim key={x.id} data={data} claim={byId[x.id]} onEntity={onEntity} />)}</div>
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ API and MCP */
export function ApiView({ data }) {
  const sample = { since_days: 7, changes: H.whatsChanged(data, 7).filter((c) => c.impact === 'high').slice(0, 2).map((c) => H.cite(data, c)) };
  const ops = [
    ['get_context_pack', 'tool, segment?, competitors?, max_age_days?, allow_restricted?, budget?', 'Entities and cited claims for one tool, trimmed to budget'],
    ['search_claims', 'query, type?, source?, entity?', 'Ranked claims, always with evidence'],
    ['get_entity', 'id', 'Profile, plans, scorecard, timeline, conflicts'],
    ['whats_changed', 'since_days?, entity?', 'New claims, high impact first'],
    ['write_finding', 'tool, text, entities, excerpt, confidence', 'Stores a tool finding as a claim, queued for review'],
  ];
  return (
    <>
      <Head title="API and MCP" sub="Agents and Claude connect through the MCP server in mcp-server/. Web apps and scheduled jobs use the same five operations over REST, plus webhooks for high-impact changes." />
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>MCP tool</th><th>REST</th><th>Arguments</th><th>Returns</th></tr></thead>
          <tbody>{ops.map(([t, a, r]) => (
            <tr key={t}><td><b><code>{t}</code></b></td><td><code>{t === 'write_finding' ? 'POST' : 'GET'} /v1/{t.replace(/_/g, '-')}</code></td><td className="pain-cell"><code>{a}</code></td><td className="pain-cell">{r}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="two-col section">
        <section>
          <div className="section-head"><h2>Connect from Claude</h2></div>
          <div className="panel">
            <pre className="pack-json">{`{
  "mcpServers": {
    "hivemind": {
      "command": "node",
      "args": ["/path/to/hivemind/mcp-server/server.js"]
    }
  }
}`}</pre>
            <p className="note" style={{ marginTop: 10 }}>Then ask: “Load the Pricing Lab pack for mid-market, Paystream and Ledgerly only.”</p>
          </div>
        </section>
        <section>
          <div className="section-head"><h2>Live sample: whats_changed</h2></div>
          <div className="panel"><pre className="pack-json">{JSON.stringify(sample, null, 2)}</pre></div>
        </section>
      </div>
    </>
  );
}
