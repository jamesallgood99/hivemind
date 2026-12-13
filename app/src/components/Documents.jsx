import React, { useRef, useState } from 'react';
import Claim, { fmtDate } from './Claim.jsx';
import { Icon, variantVars } from './ui.jsx';

// Foundation documents: the company knowledge base, personas, messaging and pricing.
// Everything Hivemind learns from calls and the market is checked against these.

export const KIND = {
  company: { label: 'Company knowledge', v: 0 },
  persona: { label: 'Persona', v: 2 },
  messaging: { label: 'Messaging', v: 1 },
  pitch: { label: 'Pitch deck', v: 1 },
  pricing: { label: 'Pricing', v: 3 },
  product: { label: 'Product', v: 0 },
};
const GROUPS = [
  { title: 'Company', kinds: ['company'] },
  { title: 'Personas', kinds: ['persona'] },
  { title: 'Messaging and pitch', kinds: ['messaging', 'pitch'] },
  { title: 'Pricing and product', kinds: ['pricing', 'product'] },
];

function guessKind(name) {
  const n = name.toLowerCase();
  if (n.includes('persona')) return 'persona';
  if (n.includes('pitch') || n.includes('deck') || n.endsWith('.pptx') || n.endsWith('.key')) return 'pitch';
  if (n.includes('pric')) return 'pricing';
  if (n.includes('messag') || n.includes('position')) return 'messaging';
  if (n.includes('prd') || n.includes('spec')) return 'product';
  return 'company';
}

// Reads Markdown or plain text in the browser and splits it on headings. Word and PDF
// files are parsed server-side in production; the demo lists them without sections.
function parseText(text) {
  const sections = [];
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const h = line.match(/^#{1,4}\s+(.*)/);
    if (h) { cur = { heading: h[1], items: [] }; sections.push(cur); continue; }
    if (!cur) { cur = { heading: 'Overview', items: [] }; sections.push(cur); }
    if (cur.items.length < 8) cur.items.push(line.replace(/^[-*+]\s+|^\d+[.)]\s+/, ''));
  }
  return sections.slice(0, 12);
}

export function DocChange({ change }) {
  const removed = change.before.filter((x) => !change.after.includes(x));
  return (
    <div className="doc-change">
      <div className="doc-change-head">{change.section}</div>
      <div className="doc-diff">
        {change.after.map((x, i) => {
          const was = change.before.indexOf(x);
          const moved = was >= 0 && was !== i;
          const added = was < 0;
          return (
            <div key={x} className={`diff-row ${added ? 'add' : ''}`}>
              <span className="diff-mark">{added ? '+' : moved ? '↑' : ''}</span>
              <span>{x}</span>
              {moved && <span className="note">was #{was + 1}</span>}
            </div>
          );
        })}
        {removed.map((x) => (
          <div key={x} className="diff-row del"><span className="diff-mark">−</span><span>{x}</span></div>
        ))}
      </div>
    </div>
  );
}

export default function DocumentsView({ data, selected, select, onEntity, toast }) {
  const [uploads, setUploads] = useState([]);
  const [drag, setDrag] = useState(false);
  const input = useRef(null);
  const docs = [...uploads, ...data.documents];
  const doc = docs.find((d) => d.id === selected) ?? docs.find((d) => d.status === 'updated') ?? docs[0];
  const byId = Object.fromEntries(data.claims.map((c) => [c.id, c]));
  const used = data.packs.filter((p) => doc.affects?.includes(p.id) || doc.kind === 'company');

  const ingest = (files) => {
    for (const f of files) {
      const id = `upload-${Date.now()}-${f.name}`;
      const textual = /\.(md|markdown|txt)$/i.test(f.name);
      const base = {
        id, kind: guessKind(f.name), title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), file: f.name,
        source: 'docs', owner: 'You', version: 'v1', updated: data.meta.as_of, status: 'processing', entities: [],
        summary: 'Uploaded in this session.', sections: [], claims: 0, upload: true,
      };
      setUploads((u) => [base, ...u]);
      select(id);
      const done = (parsed) => setUploads((u) => u.map((d) => {
        if (d.id !== id) return d;
        // A leading "# Title" with nothing under it names the document.
        let sections = parsed, title = d.title;
        if (sections[0] && !sections[0].items.length) { title = sections[0].heading; sections = sections.slice(1); }
        return {
        ...d, title, status: 'ingested', sections,
        claims: sections.reduce((n, s) => n + s.items.length, 0),
        summary: textual ? `Read ${sections.length} sections in the browser. In production each line becomes a cited claim, checked against the existing personas.` : 'Word and PDF files are parsed on the server in production. The demo reads Markdown and text files only.',
        };
      }));
      if (textual) f.text().then((t) => setTimeout(() => done(parseText(t)), 700));
      else setTimeout(() => done([]), 700);
    }
    toast(`${files.length} document${files.length === 1 ? '' : 's'} added`);
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Documents</h1>
          <p>The foundation. Company knowledge, personas, messaging, the pitch deck and pricing docs set what Acme believes. Every claim from calls and the market is checked against them, and every context pack starts from them.</p>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={() => input.current?.click()}><Icon name="upload" />Add document</button>
          <input ref={input} type="file" multiple accept=".md,.markdown,.txt,.docx,.pdf,.pptx,.key" hidden onChange={(e) => { if (e.target.files.length) ingest([...e.target.files]); e.target.value = ''; }} />
        </div>
      </header>

      <div
        className={`doc-drop ${drag ? 'drag' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) ingest([...e.dataTransfer.files]); }}
      >
        <Icon name="upload" />
        <span><b>Drop a company knowledge base, persona doc, messaging framework or pitch deck.</b> Markdown and text are read in the browser in this demo; Word, PDF and slides are parsed on the server in production.</span>
      </div>

      <div className="two-col section doc-layout">
        <section>
          {GROUPS.map((g) => {
            const list = docs.filter((d) => g.kinds.includes(d.kind));
            if (!list.length) return null;
            return (
              <div key={g.title} style={{ marginBottom: 18 }}>
                <div className="section-head"><h2>{g.title}</h2><p>{list.length}</p></div>
                <div className="panel doc-list">
                  {list.map((d) => (
                    <button key={d.id} className="doc-row" aria-current={d.id === doc.id ? 'true' : undefined} onClick={() => select(d.id)} style={variantVars(KIND[d.kind].v)}>
                      <span className="doc-ico" aria-hidden="true">{d.file.split('.').pop().slice(0, 4)}</span>
                      <span className="doc-main">
                        <b>{d.title}</b>
                        <span className="note">{d.version} · {d.owner} · {d.status === 'processing' ? 'reading…' : fmtDate(d.updated)}</span>
                      </span>
                      {d.status === 'updated' && <span className="chip hot">Updated</span>}
                      {d.upload && d.status !== 'processing' && <span className="chip src-a">New</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        <section>
          <div className="panel doc-detail" style={variantVars(KIND[doc.kind].v)}>
            <div className="trace" style={{ marginTop: 0 }}>
              <span className="chip neutral">{KIND[doc.kind].label}</span>
              <span className="chip neutral">{doc.version}{doc.previous ? ` (was ${doc.previous})` : ''}</span>
              {doc.status === 'updated' && <span className="chip hot">Changed {fmtDate(doc.updated)}</span>}
            </div>
            <h2 className="doc-title">{doc.title}</h2>
            <p className="note" style={{ margin: '2px 0 10px' }}>{doc.file} · {doc.owner} · {doc.claims} claim{doc.claims === 1 ? '' : 's'} linked</p>
            <p className="doc-summary">{doc.summary}</p>

            {doc.flags && (
              <div className="doc-block">
                <div className="panel-title">Out of step with the foundation</div>
                {doc.flags.map((f) => (
                  <div key={f} className="reco" style={{ ...variantVars(3), marginTop: 8 }}>
                    <span className="reco-icon"><Icon name="stress" /></span>
                    <div><p>{f}</p></div>
                  </div>
                ))}
              </div>
            )}

            {doc.changes && (
              <div className="doc-block">
                <div className="panel-title">What changed in {doc.version}</div>
                {doc.changes.map((c) => <DocChange key={c.section} change={c} />)}
              </div>
            )}

            {doc.why && (
              <div className="doc-block">
                <div className="panel-title">Why: the evidence behind the change</div>
                <div className="claim-list">{doc.why.map((id) => byId[id] && <Claim key={id} data={data} claim={byId[id]} onEntity={onEntity} />)}</div>
              </div>
            )}

            {doc.sections.length > 0 && (
              <div className="doc-block">
                <div className="panel-title">What Hivemind extracted</div>
                {doc.sections.map((s) => (
                  <div key={s.heading} className="doc-sec">
                    <div className="doc-sec-head">{s.heading}</div>
                    <ul className="checks small">{s.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}
            {doc.status === 'processing' && <p className="note">Reading the file…</p>}

            {!doc.upload && (
              <div className="doc-block">
                <div className="panel-title">{doc.affects ? 'Tools that pick up this change' : 'Used by'}</div>
                <div className="trace" style={{ marginTop: 0 }}>{used.map((p) => <span key={p.id} className="chip src-a">{p.name}</span>)}</div>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
