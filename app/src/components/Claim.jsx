import React from 'react';
import H from '../lib.js';
import { variantVars } from './ui.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (s) => `${MONTHS[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}`;

// Colour a source by where its truth comes from: internal (blue), external (green), tool write-backs (violet).
export function sourceVars(data, id) {
  const s = data.sources.find((x) => x.id === id);
  return variantVars(id === 'tools' ? 2 : s?.kind === 'external' ? 1 : 0);
}

export const entityName = (data, id) =>
  (data.companies.find((c) => c.id === id) ?? data.personas.find((p) => p.id === id))?.name ?? id;

export default function Claim({ data, claim: c, onEntity, children, open }) {
  const src = data.sources.find((s) => s.id === c.source);
  const fresh = H.freshness(data, c);
  const tool = c.tool && data.packs.find((p) => p.id === c.tool);
  const conflict = c.conflict && data.claims.find((x) => x.id === c.conflict);
  const licensed = c.sensitivity === 'licensed';
  return (
    <div className="claim-item" style={sourceVars(data, c.source)}>
      <div className="claim-chips">
        <span className="chip neutral">{H.TYPE_LABEL[c.type]}</span>
        {c.impact === 'high' && <span className="chip hot">High impact</span>}
        {conflict && <span className="chip flagged">Conflict</span>}
        {fresh !== 'fresh' && <span className="chip flagged">{fresh === 'expired' ? 'Expired' : 'Expiring'}</span>}
        {c.status === 'retired' && <span className="chip neutral">Retired</span>}
      </div>
      <div className="claim-text">{c.text}</div>
      <div className="claim-meta">
        <span className="src">{src?.name}{tool ? ` · ${tool.name}` : ''}</span>
        <span>{fmtDate(c.observed)}</span>
        <span>{c.confidence} confidence</span>
        <span>{c.status === 'auto' ? 'unreviewed' : c.status}</span>
        <span>{c.sensitivity}</span>
        {c.corroborations > 1 && <span>{c.corroborations} sources agree</span>}
        {c.entities.length > 0 && (
          <span className="ents">
            {c.entities.map((e) => (
              <button key={e} className="toggle-link" onClick={() => onEntity?.(e)}>{entityName(data, e)}</button>
            ))}
          </span>
        )}
      </div>
      <details open={open}>
        <summary>Evidence</summary>
        <div className="evidence">
          <blockquote>{licensed ? c.evidence.excerpt : `“${c.evidence.excerpt}”`}</blockquote>
          <div className="who">{c.evidence.title}{c.evidence.speaker ? ` · ${c.evidence.speaker}` : ''} · expires {fmtDate(c.expires)}</div>
          {conflict && <div className="conf">Conflicts with: {conflict.text}</div>}
        </div>
      </details>
      {children}
    </div>
  );
}
