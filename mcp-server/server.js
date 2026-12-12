#!/usr/bin/env node
/*
 * Hivemind MCP server.
 * Serves the same five operations as the web app, over stdio:
 * get_context_pack, search_claims, get_entity, whats_changed, write_finding.
 *
 * Data: ../data/hivemind.json (demo). Point HIVEMIND_DATA at another file to use your own.
 * Findings written by tools go to HIVEMIND_FINDINGS (default ../data/findings.local.json)
 * and enter the review queue with status "auto".
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import H from '../core/hivemind-core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATA_PATH = process.env.HIVEMIND_DATA || path.join(__dirname, '..', 'data', 'hivemind.json');
const FINDINGS_PATH = process.env.HIVEMIND_FINDINGS || path.join(__dirname, '..', 'data', 'findings.local.json');

function readFindings() {
  try { return JSON.parse(fs.readFileSync(FINDINGS_PATH, 'utf8')); } catch { return []; }
}

// Reload on every call so edits to the data file show up without a restart.
function loadData() {
  const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  data.claims = data.claims.concat(readFindings());
  return data;
}

const json = obj => ({ content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }] });
const toolIds = () => loadData().packs.map(p => p.id);

const server = new McpServer({ name: 'hivemind', version: '0.1.0' });

server.tool(
  'get_context_pack',
  'Get a context pack for one product marketing tool: the entities it needs and the freshest cited claims, ranked and trimmed to a token budget. Tools: ' + toolIds().join(', '),
  {
    tool: z.string().describe('Consumer tool id, e.g. ci, pricing, gtm, winloss, attribution, aisearch, prospecting'),
    segment: z.enum(['mid-market', 'enterprise']).optional(),
    competitors: z.array(z.string()).optional().describe('Company ids to keep in scope; omit for all'),
    max_age_days: z.number().int().positive().optional(),
    allow_restricted: z.boolean().optional().describe('Include restricted call data (customer names, deal details). Default true.'),
    budget: z.number().int().positive().optional().describe('Token budget; defaults to the tool preset')
  },
  async (a) => {
    const data = loadData();
    return json(H.buildPack(data, a.tool, {
      segment: a.segment, competitors: a.competitors, maxAgeDays: a.max_age_days,
      allowRestricted: a.allow_restricted, budget: a.budget
    }));
  }
);

server.tool(
  'search_claims',
  'Search every claim in Hivemind. Results are ranked and always include evidence (source, title, speaker, excerpt).',
  {
    query: z.string().default(''),
    type: z.string().optional(),
    source: z.string().optional(),
    entity: z.string().optional(),
    limit: z.number().int().positive().max(100).default(20)
  },
  async (a) => {
    const data = loadData();
    const hits = H.searchClaims(data, a.query, { type: a.type, source: a.source, entity: a.entity });
    return json({ total: hits.length, claims: hits.slice(0, a.limit).map(c => H.cite(data, c)) });
  }
);

server.tool(
  'get_entity',
  'Get a company or persona: profile, relationship by segment, plans, feature scorecard, claim timeline and open conflicts.',
  { id: z.string().describe('Entity id, e.g. paystream, northpeak, cfo') },
  async ({ id }) => {
    const data = loadData();
    const e = H.getEntity(data, id);
    if (!e) return { isError: true, content: [{ type: 'text', text: `No entity "${id}". Known: ${data.companies.concat(data.personas).map(x => x.id).join(', ')}` }] };
    return json({ ...e, claims: e.claims.map(c => H.cite(data, c)), conflicts: e.conflicts.map(c => c.id) });
  }
);

server.tool(
  'whats_changed',
  'New claims since N days ago, high impact first. Use for weekly digests and to refresh a tool after market moves.',
  { since_days: z.number().int().positive().default(7), entity: z.string().optional() },
  async ({ since_days, entity }) => {
    const data = loadData();
    const list = H.whatsChanged(data, since_days, entity);
    return json({ since_days, total: list.length, changes: list.map(c => ({ impact: c.impact, ...H.cite(data, c) })) });
  }
);

server.tool(
  'write_finding',
  'Write a finding back into Hivemind from a tool (a scorecard change, a simulation result, a win/loss theme). It is stored as a claim with the tool as its source and waits in the review queue.',
  {
    tool: z.string().describe('The writing tool id'),
    text: z.string().min(10).describe('One statement, one claim'),
    entities: z.array(z.string()).default([]),
    excerpt: z.string().describe('The evidence: the exact output or data point behind the finding'),
    title: z.string().default('Tool write-back'),
    confidence: z.enum(['high', 'medium', 'low']).default('medium')
  },
  async (a) => {
    const findings = readFindings();
    const today = new Date().toISOString().slice(0, 10);
    const expires = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
    const claim = {
      id: `f${String(findings.length + 1).padStart(3, '0')}`, type: 'finding', text: a.text, entities: a.entities,
      source: 'tools', evidence: { title: a.title, speaker: a.tool, excerpt: a.excerpt, observed: today },
      confidence: a.confidence, status: 'auto', sensitivity: 'internal', observed: today, expires,
      corroborations: 1, impact: 'normal', conflict: null, superseded_by: null, tool: a.tool
    };
    findings.push(claim);
    fs.writeFileSync(FINDINGS_PATH, JSON.stringify(findings, null, 2));
    return json({ stored: claim.id, status: 'queued for review' });
  }
);

server.connect(new StdioServerTransport()).catch(err => {
  console.error('Hivemind MCP failed to start:', err);
  process.exit(1);
});
