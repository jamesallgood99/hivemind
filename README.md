# Hivemind

**The operating system for product marketing.**

Every product marketing tool starts cold. The competitive tracker needs your competitor teardown, the pricing tool needs your personas, the messaging simulator needs your pillars, and each one gets them pasted in by hand. Then a competitor raises prices and only one of those tools hears about it.

Hivemind is one knowledge layer that every tool reads from. It collects internal signal (Gong, Granola, Slack, decks, docs, CRM) and market signal (competitor sites, trade pubs, analysts, review sites, partners and frenemies). It turns all of it into claims with receipts, then serves each tool a context pack built for its job.

**Live demo:** https://jamesallgood99.github.io/hivemind/

> Demo data only. Acme Corp and every competitor, person, publication and figure in this repo are fictional.

## What's in the demo

Built on the same design system as the [GTM Simulator](https://jamesallgood99.github.io/gtm-simulator/), with the same project ribbon and a guided tour on first visit.

| View | What it shows |
| --- | --- |
| Documents | The foundation: company knowledge base, personas, messaging framework, pitch deck, pricing sheet and PRDs. Flags where a doc is out of step, like a pitch deck that still opens on speed after the CFO persona changed. Shows what Hivemind extracted from each, version diffs and the evidence behind a change. Drop in a Markdown persona to see it parsed |
| Overview | The CFO persona update and why it matters, high-impact changes this week, and a coverage matrix showing which tools are working blind on which topics |
| Sources | 16 internal and external sources with scope, method and refresh cadence |
| Claims | Search every claim with its evidence: source, speaker, excerpt, confidence, freshness |
| Review | Conflicts, expired claims, low-confidence extractions and tool write-backs. Approve, edit or retire, with undo |
| Context packs | Build the pack for any tool by segment, company set, age and sensitivity, then copy or download the JSON |
| API and MCP | The five operations every tool uses, with a live sample |
| Companies and personas | Competitors, partners and frenemies with Win / Parity / Loss records. NorthPeak ERP is a partner in mid-market and a competitor in enterprise |

## The rules that make it trustworthy

- **Documents come first.** Every context pack starts from the company knowledge base and names the persona and messaging versions it was built on.
- **No source, no claim.** Nothing is served without evidence attached.
- **Everything expires.** Pricing claims expire in 30 days, positioning in 90. Expired claims drop out of packs until someone reverifies them.
- **Conflicts stay visible.** When two sources disagree, both claims stay and the conflict goes to a human.
- **Sensitivity travels with the claim.** Restricted call data can be excluded per pack. Licensed analyst content is served as a summary and citation only.
- **Tools write back.** Scorecards, simulation results and win/loss themes come back in as claims, so the hive compounds.

## Connected tools

| Tool | Pulls | Writes back |
| --- | --- | --- |
| [Competitive Intel Tracker](https://github.com/jamesallgood99/competitive-intel-tracker) | Pricing, packaging, positioning, features, market events | Win / Parity / Loss scorecards |
| Pricing Lab | Competitor plans, objections, win/loss reasons, survey sentiment | Recommended model and price bands |
| [GTM Simulator](https://github.com/jamesallgood99/gtm-simulator) | Personas, messaging pillars, competitor messaging | Variant scores by persona |
| [Win/Loss Engine](https://github.com/jamesallgood99/win-loss-engine) | Deal outcomes, interview and call excerpts | Stated vs real reasons |
| [Full-Funnel Attribution](https://github.com/jamesallgood99/full-funnel-attribution) | Messages, market events, partner programs | Winning assets and channels |
| [AI Search Visibility](https://github.com/jamesallgood99/ai-search-visibility) | Search claims, positioning, analyst placements | Citation share gaps |
| [Prospecting Agents](https://github.com/jamesallgood99/acme-prospecting-agents) | Personas, value props, objections | Reply rates by persona |

## Run it

The web app is React and Vite, like the GTM Simulator:

```bash
cd app && npm install && npm run dev
```

`npm run build` writes a static site to `app/dist`. The Pages workflow builds and deploys it on every push to `main`. Add `?tour` to the URL to replay the tour.

### Connect it to Claude or any agent (MCP)

```bash
cd mcp-server && npm install && npm test
```

Add it to your MCP client config:

```json
{
  "mcpServers": {
    "hivemind": {
      "command": "node",
      "args": ["/absolute/path/to/hivemind/mcp-server/server.js"]
    }
  }
}
```

Tools: `get_context_pack`, `search_claims`, `get_entity`, `whats_changed`, `write_finding`. Set `HIVEMIND_DATA` to point the server at your own data file.

## Repo layout

```
app/                       the web app (React + Vite)
core/hivemind-core.mjs     ranking, freshness, pack building; shared by app and MCP server
data/hivemind.json         the Acme Corp demo hive
scripts/build_data.py      regenerates the demo data
mcp-server/                MCP server and smoke test
docs/PRD.md                product requirements
```

## Roadmap

1. **Foundation.** Claim schema, docs and decks, competitor crawl, context packs over MCP. *(this demo)*
2. **Internal signal.** Live Gong, Granola, Slack and HubSpot connectors with LLM claim extraction.
3. **Market signal.** Trade pubs, reviews, analysts and partners, with change detection and webhooks.
4. **Compounding.** Tool write-backs, one-click corrections, coverage reports.

Built by [James Allgood](https://www.linkedin.com/in/jamesallgood).
