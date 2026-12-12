import React, { useEffect, useMemo, useState } from 'react';
import H from '../lib.js';
import { Icon, variantVars } from './ui.jsx';

// Product tour for the public demo, built the same way as the GTM Simulator's: an intro and the
// four ideas worth seeing. It opens on a first visit (or with ?tour in the URL), and the
// "Take the tour" button in the project ribbon reopens it. Each step switches the view behind it.

const SEEN_KEY = 'hivemind-tour-seen';
const seen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode: fine */ } };

export default function Tour({ data, onGo }) {
  const [step, setStep] = useState(-1);

  const facts = useMemo(() => {
    const internal = data.sources.filter((s) => s.kind === 'internal');
    const external = data.sources.filter((s) => s.kind === 'external');
    const live = data.claims.filter((c) => H.servable(data, c)).length;
    const hot = H.whatsChanged(data, 7).filter((c) => c.impact === 'high');
    const conflict = data.claims.find((c) => c.status === 'disputed');
    const pricing = H.buildPack(data, 'pricing');
    return { internal, external, live, hot, conflict, pricing };
  }, [data]);

  const steps = [
    {
      view: 'overview', kicker: 'Hivemind', title: 'Every PMM tool starts cold. This one feeds them all.',
      body: `Hivemind collects what your calls, Slack, decks and the market say, turns it into ${facts.live} claims with receipts, and hands each tool the context it needs. Capture once, use everywhere.`,
      visual: (
        <div className="tv-hive">
          <div className="tv-col">
            {facts.internal.slice(0, 3).map((s) => <div key={s.id} className="tv-pull" style={variantVars(0)}><b style={{ color: 'var(--a)' }}>{s.name}</b><br /><span className="note">{s.what}</span></div>)}
            {facts.external.slice(0, 2).map((s) => <div key={s.id} className="tv-pull"><b style={{ color: 'var(--b)' }}>{s.name}</b><br /><span className="note">{s.what}</span></div>)}
          </div>
          <span className="tv-arrow">→</span>
          <div className="tv-store"><b>{facts.live}</b><span>cited claims</span></div>
          <span className="tv-arrow">→</span>
          <div className="tv-col">
            {data.packs.slice(0, 5).map((p, i) => <div key={p.id} className="tv-variant" style={variantVars(i)}><span className="tv-vid">{p.name[0]}</span>{p.name}</div>)}
          </div>
        </div>
      ),
    },
    {
      view: 'overview', kicker: 'This week', title: `${facts.hot.length} changes that matter, caught once`,
      body: 'A competitor price change, a partner shipping a rival module, a new objection on calls. Each lands in the hive once, with its evidence, and flows to every tool that cares. The coverage matrix shows which tools are working blind.',
      visual: (
        <ul className="tv-findings">{facts.hot.slice(0, 3).map((c) => <li key={c.id}>{c.text}</li>)}</ul>
      ),
    },
    {
      view: 'claims', kicker: 'Receipts', title: 'No source, no claim',
      body: 'Every claim carries the call, page or thread it came from, the speaker, the exact excerpt, a confidence level and an expiry date. Pricing expires in 30 days. Sales trusts what it can check.',
      visual: facts.conflict && (
        <div style={variantVars(0)}>
          <span className="tv-label">A conflict the hive caught</span>
          <div className="tv-pull" style={{ marginBottom: 8 }}>{data.claims.find((c) => c.id === facts.conflict.conflict)?.text}</div>
          <div className="tv-pull tv-weak">{facts.conflict.text}</div>
        </div>
      ),
    },
    {
      view: 'review', kicker: 'Review', title: 'A human stays in the loop',
      body: 'Low-confidence extractions, conflicts, expired claims and tool write-backs wait in one queue. Approve, correct or retire, and the change reaches every pack that served the old version.',
      visual: (
        <ul className="tv-modes">
          <li><Icon name="check" /><b>Approve</b><span>Verified in every pack</span></li>
          <li><Icon name="edit" /><b>Edit</b><span>Corrected everywhere</span></li>
          <li><Icon name="undo" /><b>Retire</b><span>Pulled from every pack</span></li>
          <li><Icon name="packs" /><b>Write back</b><span>Tools add findings</span></li>
        </ul>
      ),
    },
    {
      view: 'packs', kicker: 'Context packs', title: 'Start every tool warm',
      body: `Pick a tool and Hivemind builds its pack: the Pricing Lab gets ${facts.pricing.stats.claims} claims in ${facts.pricing.stats.tokens.toLocaleString()} tokens, ranked and filtered by segment and sensitivity. Agents pull the same pack over MCP.`,
      visual: (
        <div className="tv-adopt">
          <div>{data.packs.map((p, i) => { const k = H.buildPack(data, p.id); return (
            <div key={p.id} className="tv-bar"><span>{p.name}</span><span className="tv-bar-track"><span style={{ width: `${(k.stats.tokens / k.stats.budget) * 100}%`, background: `var(--${['a', 'b', 'c', 'd'][i % 4]})` }} /></span><b>{k.stats.claims}</b></div>
          ); })}</div>
          <div className="tv-curves">
            <div className="tv-curve tv-grow"><span className="tv-curve-name">get_context_pack</span><span className="tv-curve-nums">over MCP or REST</span></div>
            <div className="tv-curve"><span className="tv-curve-name">write_finding</span><span className="tv-curve-nums">tools teach the hive</span></div>
          </div>
        </div>
      ),
    },
  ];

  const start = () => { setStep(0); onGo(steps[0].view); };
  const close = () => { setStep(-1); markSeen(); };
  const goTo = (i) => { setStep(i); onGo(steps[i].view); };

  useEffect(() => {
    const forced = new URLSearchParams(location.search).has('tour');
    if (forced || !seen()) start();
    const onClick = (e) => { if (e.target.closest?.('[data-tour-open]')) start(); };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step < 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight' && step < steps.length - 1) goTo(step + 1);
      if (e.key === 'ArrowLeft' && step > 0) goTo(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (step < 0) return null;
  const s = steps[step];
  const last = step === steps.length - 1;
  return (
    <div className="tour">
      <div className="tour-backdrop" onClick={close} />
      <div className={`tour-dialog ${step === 0 ? 'is-intro' : ''}`} role="dialog" aria-modal="true" aria-label="Product tour">
        <div className="tour-bar">
          <span className="tour-kicker">{s.kicker}</span>
          <button className="btn ghost small" onClick={close} aria-label="Close tour"><Icon name="close" /></button>
        </div>
        {s.visual && <div className="tour-visual" key={step}>{s.visual}</div>}
        <div className="tour-copy"><h2>{s.title}</h2><p>{s.body}</p></div>
        <div className="tour-foot">
          <ol className="tour-steps">{steps.map((_, i) => <li key={i}><button aria-label={`Step ${i + 1}`} aria-current={i === step ? 'step' : undefined} onClick={() => goTo(i)} /></li>)}</ol>
          <div className="tour-buttons">
            {step > 0 && <button className="btn" onClick={() => goTo(step - 1)}>Back</button>}
            {last ? <button className="btn primary" onClick={close}>Explore the hive</button>
              : <button className="btn primary" onClick={() => goTo(step + 1)}>{step === 0 ? 'Show me how' : 'Next'}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
