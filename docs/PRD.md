# Hivemind PRD

Dec 12, 2026 · James Allgood

## Summary

Hivemind is the operating system for product marketing: one governed knowledge layer that every product marketing tool reads from. It ingests internal signals (Gong, Granola, Slack, decks, docs, CRM) and external market intel (trade pubs, analysts, competitors, frenemies, partners). It turns them into entities and cited claims, then serves them through one API and MCP server to the Competitive Intel Tracker, Pricing Lab, GTM Simulator, Win/Loss Engine, Full-Funnel Attribution, AI Search Visibility tracker and Prospecting Agents.

## Problem

Every tool today starts cold. Each one needs its own copy of personas, competitor material, pricing, messaging and customer voice, pasted in or uploaded by hand. That creates four costs:

- **Duplicate setup.** The same persona doc and competitor teardown get loaded five or six times.
- **Drift.** The CI tracker learns a competitor cut prices; the Pricing Lab and GTM Simulator never hear about it.
- **No provenance.** A claim like "Competitor X lost on implementation time" arrives without the call, date or speaker behind it, so nobody trusts it in front of sales.
- **Lost signal.** Most market truth sits in Gong calls, Granola notes and Slack threads that no tool reads.

Hivemind fixes this by making context a shared service: captured once, kept fresh, cited, and pulled by each tool in the shape it needs.

## Goals and non-goals

**Goals**

1. One place to capture market and customer context, with every claim traceable to its source.
2. Every connected tool starts warm: it pulls a context pack instead of asking for uploads.
3. Changes propagate. A new competitor price, objection or win reason reaches every tool that cares within one refresh cycle.
4. Tools write back what they learn (scorecards, simulation results, win/loss themes), so the hub compounds.
5. Serve a founding PMM working alone and a scaled PMM team equally.

**Non-goals**

- Replacing Gong, Granola, Slack or the CRM as systems of record. The hub reads and indexes; it does not own those workflows.
- Building end-user deliverables (battlecards, decks, pricing pages). Those stay in the downstream tools.
- A general company wiki or intranet search.
- Redistributing licensed analyst content outside the license terms.

## Success metrics

| Metric | Target | How measured |
| --- | --- | --- |
| Setup time for a new tool session | Under 2 minutes, down from 20+ | Time from open to first useful output |
| Claims with a source link | 100% | Share of served claims carrying provenance |
| Freshness of competitor pricing and packaging | Under 7 days old | Age of newest verified claim per competitor |
| Tools connected | All 7 by end of Phase 3 | Consumers registered on the Context API |
| Context reuse | Each claim served to 2+ tools | Read logs by claim |
| Trust | 80%+ of reviewed claims rated accurate | Weekly sample review by the PMM owner |

## Users and jobs to be done

The hub has two kinds of users: people who curate it and tools that consume it.

| User | Main job | What they need from the hub |
| --- | --- | --- |
| Founding PMM | Cover CI, pricing, messaging and enablement alone | Zero-maintenance ingestion, a weekly "what changed" digest, one place to correct a wrong claim |
| PMM team lead | Keep a team of PMMs telling one story | Shared source of truth, ownership by competitor and segment, review queue |
| Sales enablement and RevOps | Arm reps with current answers | Fresh objections, win reasons and competitor moves with call evidence |
| Product and leadership | Make pricing and roadmap calls | Cited market evidence they can audit |
| Downstream tools and agents | Produce output without a cold start | A typed context pack per task, through API or MCP, plus a way to write findings back |

Core jobs, phrased the way users say them:

- "Tell me everything we know about Competitor X, with receipts."
- "What changed in the market since last Monday?"
- "What do buyers in this persona say about price?"
- "Load this tool with our current positioning, personas and top three competitors."
- "This claim is wrong. Fix it everywhere."

## Sources

V1 covers eight internal and eight external source types. Internal sources carry customer truth; external sources carry market truth. Every source gets a connector, an extraction recipe and a refresh cadence.

**Internal**

| Source | What the hub extracts | Ingest method | Refresh |
| --- | --- | --- | --- |
| Gong | Competitor mentions, objections, pricing pushback, feature requests, verbatim quotes by persona | Gong API, call transcripts and trackers | Daily |
| Granola | Discovery calls, win/loss interviews, CAB sessions, internal strategy meetings | Granola MCP, notes and transcripts by folder | Daily |
| Slack | Field intel from #competitive, #wins, #losses, deal rooms; questions reps ask repeatedly | Slack API, allowlisted channels only | Hourly |
| Decks (PPT, Google Slides) | Positioning, messaging pillars, launch narratives, battlecards | Drive and Egnyte folders, parsed per slide | On change |
| Docs (PRDs, persona docs, message maps) | Personas, pains, value props, feature-benefit maps, roadmap themes | Drive, Egnyte, Notion | On change |
| CRM (HubSpot, Salesforce) | Closed-won and closed-lost reasons, competitor on deal, deal size, segment, cycle length | CRM API | Daily |
| Surveys and CAB feedback | Willingness to pay, satisfaction, priority rankings | CSV upload or survey tool API | On upload |
| Tool write-backs | CI scorecards, simulator results, win/loss themes, attribution winners | Context API write endpoint | On event |

**External**

| Source | What the hub extracts | Ingest method | Refresh |
| --- | --- | --- | --- |
| Competitor websites | Positioning, pricing and packaging pages, feature lists, customer logos; diffs over time | Scheduled crawl with change detection | Weekly, pricing pages daily |
| Competitor content | Launches, webinars, case studies, release notes | RSS, sitemap watch | Daily |
| Trade publications | Industry news, category trends, regulatory shifts | RSS and newsletter inbox parsing | Daily |
| Analyst research | Category definitions, vendor placements, buyer criteria | Manual upload of licensed PDFs, tagged with license terms | On upload |
| Review sites (G2, Capterra, TrustRadius) | Praise and complaint themes per competitor | API or scheduled crawl where terms allow | Weekly |
| Search and AI answers | SERP share, AI citation share, keyword gaps vs competitors | OpenRush or equivalent SEO data layer | Weekly |
| Funding, hiring and exec signals | Funding rounds, job postings by function, exec moves and posts | News API, job board crawl | Weekly |
| Partners and frenemies | Integrations, co-marketing, marketplace listings, overlapping product launches | Partner portals, marketplace pages, news | Weekly |

Frenemies get a dedicated treatment. A company can be a partner in one segment and a competitor in another, so the hub stores the relationship per context rather than as a single label.

## Knowledge model

The hub stores three layers: raw sources, entities, and claims that link them. Tools never read raw sources directly; they read claims about entities, each with its evidence attached.

**Entities**

| Entity | Examples of fields |
| --- | --- |
| Company | Name, domain, relationship per segment (competitor, partner, frenemy, customer, prospect), tier |
| Product and plan | Product lines, plans, list prices, packaging, pricing model (seat, usage, platform fee) |
| Feature and capability | Name, our status, each competitor's status, Win / Parity / Loss rating |
| Persona and segment | Role, industry, company size, pains, buying criteria, objections |
| Message | Pillar, value prop, proof point, approved wording, owner, version |
| Deal | Outcome, competitor, segment, size, stated reason, real reason |
| Market event | Launch, price change, funding, exec move, analyst placement, date |

**Claims**

A claim is one statement about one or more entities, such as "Competitor X raised its Pro plan to $49 per seat" or "Mid-market CFOs cite implementation time as the top objection." Every claim carries:

- **Evidence:** source type, link or file, timestamp, speaker or author, and the exact excerpt.
- **Confidence:** high, medium or low, set by source type and corroboration count.
- **Freshness:** observed date plus an expiry rule (pricing expires in 30 days; positioning in 90).
- **Sensitivity:** public, internal, restricted (customer names, deal values), or licensed (analyst content).
- **Status:** auto-extracted, human-verified, disputed, or retired.

When two claims conflict, both stay. The hub flags the conflict, ranks by confidence and recency, and routes it to the entity owner for review.

## Consumers

Each tool pulls a context pack: a typed bundle of the entities and claims its task needs, filtered by segment, competitor set and freshness. Each tool also writes back what it produces, so the next tool starts smarter.

| Tool | Context pack it pulls | What it writes back |
| --- | --- | --- |
| Competitive Intel Tracker | Competitor profiles, feature parity, pricing, recent market events, field mentions from Gong and Slack | Win / Parity / Loss scorecards, battlecard deltas |
| Pricing Lab | Competitor plans and price points, pricing-model patterns, persona willingness to pay, pricing objections, survey sentiment | Recommended model, price bands, value-based messaging |
| GTM Simulator | Personas, current messaging pillars, competitor messaging by feature | Message variant scores by persona, losing claims |
| Win/Loss Engine | Deal outcomes, CRM reasons, interview and call excerpts, CAB feedback | Win and loss themes, gap between stated and real reasons |
| Full-Funnel Attribution | Campaign and asset catalog, channel definitions, trade pub syndication partners | Winning assets and channels, kill and double-down lists |
| AI Search Visibility | Brand and competitor names, priority topics, approved positioning | Citation share by topic, gaps vs competitors |
| Prospecting Agents | Personas, approved value props and proof points, competitor displacement angles | Reply rates and objections by persona |

Two access paths serve these tools:

- **MCP server** for agentic tools and Claude sessions: `get_context_pack`, `search_claims`, `get_entity`, `whats_changed`, `write_finding`.
- **REST API** for web apps and scheduled jobs, with the same five operations plus webhooks for change events.

## Functional requirements

P0 ships in the first release; P1 follows within the phase plan; P2 is later.

| ID | Requirement | Priority |
| --- | --- | --- |
| **Ingest** |  |  |
| FR-1 | Connect Gong, Granola, Slack, Drive or Egnyte, and HubSpot through OAuth, with per-source allowlists (channels, folders, call tags) | P0 |
| FR-2 | Parse PPT, Slides, PDF, Docx and CSV into text with slide and page references kept | P0 |
| FR-3 | Crawl competitor sites on a schedule and store dated snapshots with diffs | P0 |
| FR-4 | Ingest RSS and newsletter feeds for trade pubs and competitor blogs | P1 |
| FR-5 | Accept manual uploads of analyst reports with license tags that restrict downstream use | P1 |
| **Extract and link** |  |  |
| FR-6 | Extract claims with an LLM pipeline, one claim per statement, with excerpt and source pointer | P0 |
| FR-7 | Resolve entities across sources ("Acme", "Acme Corp", "acme.com" become one company) | P0 |
| FR-8 | Tag claims by entity, persona, segment, theme and sensitivity | P0 |
| FR-9 | Detect contradictions and duplicates; merge corroborating claims and raise confidence | P1 |
| **Serve** |  |  |
| FR-10 | Expose `get_context_pack` with presets per consumer tool and filters for segment, competitor set and max age | P0 |
| FR-11 | Expose `search_claims` with hybrid keyword and semantic search, always returning evidence | P0 |
| FR-12 | Expose `whats_changed` since a date, per entity or per pack | P0 |
| FR-13 | Accept `write_finding` from tools, stored as claims with the tool as source | P1 |
| FR-14 | Send webhooks on high-impact changes (competitor price change, new competitor on deals, new objection trend) | P1 |
| **Curate** |  |  |
| FR-15 | Review queue for low-confidence and disputed claims, with approve, edit and retire | P0 |
| FR-16 | Entity pages a human can read: profile, timeline, top claims, open conflicts | P1 |
| FR-17 | Weekly "what changed" digest to Slack or email, by owner | P1 |
| FR-18 | One-click correction that propagates to every pack that served the old claim | P1 |
| FR-19 | Coverage report: which competitors, personas and segments are thin or stale | P2 |

## Architecture

```mermaid
flowchart TD
  I[Internal sources<br/>Gong, Granola, Slack, decks and docs, CRM, surveys] --> X[Ingest and extract<br/>connectors, parsing, claim extraction, entity resolution]
  E[External sources<br/>competitor sites, trade pubs, analysts, reviews, search, partners] --> X
  X --> S[(Knowledge store<br/>entities and cited claims, review queue, audit log)]
  S --> M[MCP server]
  S --> R[REST API and webhooks]
  M --> T[Downstream tools<br/>CI Tracker, Pricing Lab, GTM Simulator, Win/Loss, Attribution, AI Visibility, Prospecting]
  R --> T
  T -. findings written back .-> S
```

Sources feed one extraction pipeline into a single store of cited claims; tools read through MCP or REST and write their findings back into the same store.

**Non-functional requirements**

- **Latency:** a context pack returns in under 3 seconds; `search_claims` in under 1 second.
- **Pack size:** packs fit a model context budget the caller sets (default 8,000 tokens), ranked by relevance and confidence.
- **Scale:** 50 tracked competitors, 10,000 calls a year, 500,000 claims without re-architecture.
- **Security:** SSO, role-based access by sensitivity tag, encryption at rest, connector tokens in a secrets vault.
- **Portability:** one schema and export format, so the store can move between Postgres, a vector index or a graph database.

## Governance, trust and freshness

The hub is only useful if sales and leadership trust what it says, so provenance is mandatory and nothing ships without a source.

- **No source, no claim.** The serve layer refuses to return a claim without evidence.
- **Owners.** Every competitor, persona and segment has a named owner who gets its review queue and digest.
- **Freshness rules.** Each claim type has an expiry. Expired claims stay searchable but drop out of context packs until reverified.
- **Sensitivity.** Restricted claims (customer names, deal values, call quotes) only flow to internal tools. Licensed analyst content returns summaries and citations, never full text.
- **PII handling.** Personal details of prospects and customers are redacted at extraction; speaker roles stay ("VP Finance, mid-market").
- **Ingestion scope.** Slack and Gong ingest only allowlisted channels and call types. DMs and HR or legal channels are excluded by default.
- **External collection.** Crawls respect robots.txt and site terms; review-site data comes through APIs where available.
- **Audit log.** Every read and write is logged by tool, user and claim, so a wrong claim can be traced to every output it touched.

## Roadmap

| Phase | When | Scope | Gate to move on |
| --- | --- | --- | --- |
| 0: Foundation | Weeks 1 to 3 | Claim schema, docs and decks, competitor crawl, context pack via MCP, CI Tracker connected | CI Tracker starts warm |
| 1: Internal | Weeks 4 to 8 | Gong, Granola, Slack, HubSpot, claim extraction, review queue, Pricing Lab connected | 80% of claims rated accurate |
| 2: Market | Weeks 9 to 13 | Trade pubs, reviews, analysts, partners, change detection, webhooks and digest, all 7 tools | Setup under 2 minutes |
| 3: Compound | Week 14 onward | Tool write-backs, one-click correction, conflict resolution, coverage report | |

Phase 0 proves the model with static docs and the CI Tracker alone. Each later phase adds sources only after the previous gate shows a tool working better on the hub than without it.

## Risks and open questions

| Risk | Mitigation |
| --- | --- |
| Extraction quality: the LLM invents or overstates claims | Excerpt required on every claim, weekly sample review, confidence capped for single-source claims |
| Signal drowns in noise from Slack and trade pubs | Allowlists, relevance scoring against tracked entities, digests ranked by impact |
| Sensitive call data leaks into external-facing outputs | Sensitivity tags enforced at the serve layer, not left to each tool |
| Analyst license violations | Licensed tag blocks full-text serving; citations only |
| Tools ignore the hub and keep local copies | Context packs must be faster than uploading; track setup time as a headline metric |

**Open questions**

- [ ] Build demo-first with a simulated Acme Corp source set, like the other portfolio tools, or start with live connectors?
- [ ] Storage: Postgres with pgvector, or a graph database for entity relationships?
- [ ] Who owns the review queue on a one-person team, and how much review is acceptable per week?
- [ ] Should tool write-backs be auto-trusted or always enter the review queue?
- [ ] Which CRM ships first: HubSpot or Salesforce?
