/*
 * Hivemind core: the read logic shared by the web app and the MCP server.
 * A plain ES module, so Vite bundles it for the browser and Node imports it directly.
 */
const DAY = 864e5;
const CONF = { high: 3, medium: 2, low: 1 };
const IMPACT = { high: 2, normal: 1 };
const TYPE_LABEL = {
  pricing: 'Pricing', packaging: 'Packaging', positioning: 'Positioning', feature: 'Feature',
  objection: 'Objection', win_reason: 'Win reason', loss_reason: 'Loss reason', persona_pain: 'Persona pain',
  message: 'Message', market_event: 'Market event', partner: 'Partner', analyst: 'Analyst',
  review_theme: 'Review theme', search: 'Search', finding: 'Tool finding'
};

const day = s => Date.parse(s) / DAY;
const today = data => day(data.meta.as_of);

function freshness(data, c) {
  const left = day(c.expires) - today(data);
  if (left < 0) return 'expired';
  if (left < 7) return 'expiring';
  return 'fresh';
}

// A claim is servable only with evidence, not retired, not expired.
function servable(data, c) {
  return !!(c.evidence && c.evidence.title) && c.status !== 'retired' && freshness(data, c) !== 'expired';
}

function score(data, c) {
  const age = today(data) - day(c.observed);
  const recency = Math.max(0, 1 - age / 180);
  const verified = c.status === 'verified' ? 1 : c.status === 'disputed' ? 0.3 : 0.6;
  return +(CONF[c.confidence] * verified * (0.5 + recency) * IMPACT[c.impact] * (1 + Math.log2(c.corroborations || 1) / 4)).toFixed(3);
}

function needsReview(data, c) {
  if (c.status === 'retired') return null;
  if (c.status === 'disputed' || c.conflict) return 'Conflicts with another claim';
  if (freshness(data, c) === 'expired') return 'Expired, needs reverification';
  if (c.status === 'auto' && c.confidence === 'low') return 'Low confidence, auto-extracted';
  if (c.status === 'auto' && c.source === 'tools') return 'Tool write-back, not yet reviewed';
  if (c.status === 'auto') return 'Auto-extracted, not yet reviewed';
  return null;
}

// Segment filter: frenemies are competitors in one segment, partners in another.
function relationship(co, segment) {
  if (!co) return null;
  return co.relationship[segment] || co.relationship.all || Object.values(co.relationship)[0];
}

function estimateTokens(obj) { return Math.ceil(JSON.stringify(obj).length / 4); }

function cite(data, c) {
  const src = data.sources.find(s => s.id === c.source);
  return {
    id: c.id, type: c.type, claim: c.text, entities: c.entities,
    confidence: c.confidence, status: c.status, sensitivity: c.sensitivity,
    observed: c.observed, expires: c.expires,
    evidence: { source: src ? src.name : c.source, title: c.evidence.title, speaker: c.evidence.speaker || undefined, excerpt: c.evidence.excerpt }
  };
}

/**
 * Build a context pack for one consumer tool.
 * opts: { segment, competitors: [ids], maxAgeDays, allowRestricted, budget }
 */
function buildPack(data, toolId, opts = {}) {
  const preset = data.packs.find(p => p.id === toolId);
  if (!preset) throw new Error('Unknown tool: ' + toolId);
  const segment = opts.segment || 'mid-market';
  const maxAge = opts.maxAgeDays || 120;
  const budget = opts.budget || preset.budget;
  const allowed = new Set(['public', 'internal', 'licensed'].concat(opts.allowRestricted === false ? [] : ['restricted']));
  const comps = opts.competitors && opts.competitors.length ? new Set(opts.competitors) : null;

  const companies = data.companies
    .filter(co => co.id === 'acme' || !comps || comps.has(co.id))
    .map(co => ({ id: co.id, name: co.name, relationship: relationship(co, segment), summary: co.summary }));
  const inScope = new Set(companies.map(c => c.id).concat(data.personas.map(p => p.id)));

  let candidates = data.claims
    .filter(c => servable(data, c))
    .filter(c => preset.types.includes(c.type))
    .filter(c => allowed.has(c.sensitivity))
    .filter(c => today(data) - day(c.observed) <= maxAge)
    .filter(c => !c.entities.length || c.entities.some(e => inScope.has(e)))
    .map(c => ({ c, s: score(data, c) }))
    .sort((a, b) => b.s - a.s);

  const pack = {
    pack: preset.name, tool: preset.id, company: data.meta.company, as_of: data.meta.as_of,
    filters: { segment, competitors: comps ? [...comps] : 'all', max_age_days: maxAge, restricted: allowed.has('restricted') },
    entities: { companies },
    claims: [],
    write_back: preset.writes
  };
  // Foundation: every pack starts from the company knowledge doc, and names the doc versions it was built on.
  const docs = data.documents || [];
  const kb = docs.find(d => d.kind === 'company');
  if (kb) {
    pack.foundation = {
      company: kb.sections.map(sec => ({ heading: sec.heading, items: sec.items })),
      documents: docs.filter(d => d.kind === 'company' || d.kind === 'pricing'
        || (d.kind === 'persona' && preset.includes.includes('personas'))
        || ((d.kind === 'messaging' || d.kind === 'pitch') && preset.includes.includes('messages')))
        .map(d => ({ title: d.title, version: d.version, updated: d.updated }))
    };
  }
  if (preset.includes.includes('personas')) pack.entities.personas = data.personas.filter(p => p.segment === segment || segment === 'all');
  if (preset.includes.includes('plans')) pack.entities.plans = data.plans.filter(p => companies.some(c => c.id === p.company));
  if (preset.includes.includes('features')) pack.entities.features = data.features;
  if (preset.includes.includes('messages')) pack.entities.messages = data.messages;

  let dropped = 0;
  for (const { c } of candidates) {
    const item = cite(data, c);
    if (estimateTokens(pack) + estimateTokens(item) > budget) { dropped++; continue; }
    pack.claims.push(item);
  }
  pack.stats = { claims: pack.claims.length, dropped_for_budget: dropped, tokens: 0, budget };
  pack.stats.tokens = estimateTokens(pack);
  return pack;
}

function searchClaims(data, q = '', f = {}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return data.claims.filter(c => {
    if (f.type && c.type !== f.type) return false;
    if (f.source && c.source !== f.source) return false;
    if (f.entity && !c.entities.includes(f.entity)) return false;
    if (f.status && c.status !== f.status) return false;
    if (!f.includeRetired && c.status === 'retired') return false;
    if (!words.length) return true;
    const hay = (c.text + ' ' + c.evidence.title + ' ' + c.evidence.excerpt + ' ' + c.entities.join(' ')).toLowerCase();
    return words.every(w => hay.includes(w));
  }).sort((a, b) => score(data, b) - score(data, a));
}

function whatsChanged(data, sinceDays = 7, entity) {
  return data.claims
    .filter(c => c.status !== 'retired')
    .filter(c => today(data) - day(c.observed) <= sinceDays)
    .filter(c => !entity || c.entities.includes(entity))
    .sort((a, b) => (IMPACT[b.impact] - IMPACT[a.impact]) || (day(b.observed) - day(a.observed)));
}

function getEntity(data, id) {
  const co = data.companies.find(c => c.id === id);
  const persona = data.personas.find(p => p.id === id);
  if (!co && !persona) return null;
  const claims = data.claims.filter(c => c.entities.includes(id) && c.status !== 'retired')
    .sort((a, b) => day(b.observed) - day(a.observed));
  return {
    kind: co ? 'company' : 'persona', profile: co || persona,
    plans: data.plans.filter(p => p.company === id),
    features: co ? data.features.map(f => ({ name: f.name, rating: f[id] || null })) : [],
    claims, conflicts: claims.filter(c => c.conflict)
  };
}

const api = { TYPE_LABEL, freshness, servable, score, needsReview, relationship, buildPack, searchClaims, whatsChanged, getEntity, estimateTokens, cite };
export default api;
export { TYPE_LABEL, freshness, servable, score, needsReview, relationship, buildPack, searchClaims, whatsChanged, getEntity, estimateTokens, cite };
