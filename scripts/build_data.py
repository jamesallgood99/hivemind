"""Build the Hivemind demo dataset for the fictional Acme Corp universe.

Every company, person, publication and number in this file is invented.
Run: python3 scripts/build_data.py  ->  writes data/hivemind.json
"""
import json
from datetime import date, timedelta
from pathlib import Path

TODAY = date(2026, 12, 12)


def d(days_ago):
    return (TODAY - timedelta(days=days_ago)).isoformat()


# Expiry rules (days) by claim type, from the PRD's freshness section.
EXPIRY = {
    "pricing": 30, "packaging": 60, "positioning": 90, "feature": 90,
    "objection": 60, "win_reason": 120, "loss_reason": 120, "persona_pain": 180,
    "message": 120, "market_event": 365, "partner": 120, "analyst": 365,
    "review_theme": 90, "search": 30, "finding": 90,
}

# ---------------------------------------------------------------- sources
SOURCES = [
    # internal
    {"id": "gong", "name": "Gong", "kind": "internal", "what": "Sales call transcripts and trackers",
     "method": "Gong API", "refresh": "Daily", "scope": "Discovery, demo and negotiation calls", "items": 1284},
    {"id": "granola", "name": "Granola", "kind": "internal", "what": "Win/loss interviews, CAB sessions, strategy meetings",
     "method": "Granola MCP", "refresh": "Daily", "scope": "Folders: Win-Loss, CAB, PMM", "items": 212},
    {"id": "slack", "name": "Slack", "kind": "internal", "what": "Field intel and deal-room threads",
     "method": "Slack API", "refresh": "Hourly", "scope": "#competitive, #wins, #losses, #deal-desk", "items": 3410},
    {"id": "decks", "name": "Decks", "kind": "internal", "what": "Positioning, launch and battlecard slides",
     "method": "Google Drive", "refresh": "On change", "scope": "PMM / Approved decks", "items": 46},
    {"id": "docs", "name": "Docs", "kind": "internal", "what": "PRDs, persona docs, message maps",
     "method": "Google Drive, Notion", "refresh": "On change", "scope": "PMM / Source of truth", "items": 118},
    {"id": "crm", "name": "HubSpot", "kind": "internal", "what": "Closed-won and closed-lost deals, reasons, competitors",
     "method": "HubSpot API", "refresh": "Daily", "scope": "Deals closed in the last 24 months", "items": 942},
    {"id": "survey", "name": "Surveys and CAB", "kind": "internal", "what": "Pricing and priority surveys",
     "method": "CSV upload", "refresh": "On upload", "scope": "Q4 pricing survey, CAB polls", "items": 3},
    {"id": "tools", "name": "Tool write-backs", "kind": "internal", "what": "Findings written back by connected tools",
     "method": "Context API", "refresh": "On event", "scope": "7 registered tools", "items": 64},
    # external
    {"id": "web", "name": "Competitor websites", "kind": "external", "what": "Pricing, packaging and positioning pages with diffs",
     "method": "Scheduled crawl", "refresh": "Weekly, pricing daily", "scope": "4 competitors, 61 pages", "items": 61},
    {"id": "content", "name": "Competitor content", "kind": "external", "what": "Launches, release notes, case studies",
     "method": "RSS, sitemap watch", "refresh": "Daily", "scope": "Blogs and changelogs", "items": 388},
    {"id": "press", "name": "Trade publications", "kind": "external", "what": "Industry and regulatory news",
     "method": "RSS, newsletter inbox", "refresh": "Daily", "scope": "CFO Signal, Finance Ops Weekly, AP Today", "items": 905},
    {"id": "analyst", "name": "Analyst research", "kind": "external", "what": "Category reports and vendor placements",
     "method": "Manual upload (licensed)", "refresh": "On upload", "scope": "Meridian Research, Corvid Advisory", "items": 7},
    {"id": "reviews", "name": "Review sites", "kind": "external", "what": "Praise and complaint themes",
     "method": "Review API", "refresh": "Weekly", "scope": "Two review marketplaces", "items": 1630},
    {"id": "search", "name": "Search and AI answers", "kind": "external", "what": "SERP and AI citation share",
     "method": "SEO data layer", "refresh": "Weekly", "scope": "140 tracked queries", "items": 140},
    {"id": "signals", "name": "Funding and hiring", "kind": "external", "what": "Rounds, job posts, exec moves",
     "method": "News and job board feeds", "refresh": "Weekly", "scope": "Tracked companies", "items": 274},
    {"id": "partners", "name": "Partners and frenemies", "kind": "external", "what": "Integrations, marketplaces, co-launches",
     "method": "Partner portals, news", "refresh": "Weekly", "scope": "NorthPeak, Harbor Bank, Brightwire", "items": 39},
]

# ---------------------------------------------------------------- entities
COMPANIES = [
    {"id": "acme", "name": "Acme Corp", "domain": "acme.example", "relationship": {"all": "us"}, "tier": "us",
     "summary": "Acme Ledger: AP automation for mid-market finance teams. Platform fee plus invoice volume.",
     "owner": "PMM lead"},
    {"id": "paystream", "name": "Paystream", "domain": "paystream.example", "relationship": {"all": "competitor"}, "tier": 1,
     "summary": "Closest rival in mid-market. Strong brand with controllers, priced per invoice.",
     "owner": "PMM lead"},
    {"id": "ledgerly", "name": "Ledgerly", "domain": "ledgerly.example", "relationship": {"all": "competitor"}, "tier": 1,
     "summary": "Low-cost challenger with a free tier. Wins on price in sub-200 employee deals.",
     "owner": "PMM lead"},
    {"id": "tallyline", "name": "Tallyline", "domain": "tallyline.example", "relationship": {"all": "competitor"}, "tier": 2,
     "summary": "Enterprise incumbent. Long implementations, deep controls, annual contracts.",
     "owner": "Enterprise PMM"},
    {"id": "northpeak", "name": "NorthPeak ERP", "domain": "northpeak.example",
     "relationship": {"mid-market": "partner", "enterprise": "competitor"}, "tier": "frenemy",
     "summary": "Top ERP integration for Acme, and since November a competitor with its own AP module.",
     "owner": "Partner marketing"},
    {"id": "harbor", "name": "Harbor Bank", "domain": "harborbank.example", "relationship": {"all": "partner"}, "tier": "partner",
     "summary": "Embedded payments partner. Co-markets virtual card rebates.", "owner": "Partner marketing"},
    {"id": "brightwire", "name": "Brightwire", "domain": "brightwire.example",
     "relationship": {"all": "partner"}, "tier": "partner",
     "summary": "Spend management platform. Integration partner, overlapping on card programs.", "owner": "Partner marketing"},
]

PERSONAS = [
    {"id": "cfo", "name": "CFO", "segment": "mid-market",
     "pains": ["Per-invoice bills spike at quarter end", "Close takes too long", "No cash visibility", "Audit risk"],
     "criteria": ["Predictable total cost", "Time to value", "Controls"],
     "version": "v3", "updated": d(2), "doc": "persona-cfo"},
    {"id": "controller", "name": "Controller", "segment": "mid-market", "pains": ["Manual matching", "Approval bottlenecks", "Month-end crunch"],
     "criteria": ["Matching accuracy", "ERP sync", "Ease of use"]},
    {"id": "ap-manager", "name": "AP Manager", "segment": "mid-market", "pains": ["Paper invoices", "Vendor calls", "Duplicate payments"],
     "criteria": ["OCR accuracy", "Vendor portal", "Training time"]},
    {"id": "cio", "name": "CIO", "segment": "enterprise", "pains": ["Too many finance tools", "Security reviews", "Integration debt"],
     "criteria": ["SSO and SOC 2", "API depth", "Vendor consolidation"]},
]

PLANS = [
    {"company": "acme", "plan": "Core", "price": "$1,500 / month", "model": "Platform fee, up to 1,000 invoices"},
    {"company": "acme", "plan": "Pro", "price": "$3,500 / month", "model": "Platform fee, up to 4,000 invoices"},
    {"company": "paystream", "plan": "Standard", "price": "$2.40 / invoice", "model": "Per invoice, 500 minimum"},
    {"company": "ledgerly", "plan": "Free", "price": "$0", "model": "Up to 50 invoices / month"},
    {"company": "ledgerly", "plan": "Plus", "price": "$0.99 / invoice", "model": "Per invoice, no minimum"},
    {"company": "tallyline", "plan": "Enterprise", "price": "From $60,000 / year", "model": "Annual contract, custom"},
    {"company": "northpeak", "plan": "AP module", "price": "$18 / user / month", "model": "Add-on to NorthPeak ERP seats"},
]

FEATURES = [
    {"id": "ocr", "name": "Invoice capture (OCR)", "acme": "Win", "paystream": "Parity", "ledgerly": "Loss", "tallyline": "Parity", "northpeak": "Loss"},
    {"id": "matching", "name": "3-way matching", "acme": "Win", "paystream": "Parity", "ledgerly": "Loss", "tallyline": "Parity", "northpeak": "Parity"},
    {"id": "approvals", "name": "Approval workflows", "acme": "Parity", "paystream": "Parity", "ledgerly": "Parity", "tallyline": "Win", "northpeak": "Loss"},
    {"id": "erp-sync", "name": "ERP sync", "acme": "Parity", "paystream": "Parity", "ledgerly": "Loss", "tallyline": "Win", "northpeak": "Win"},
    {"id": "payments", "name": "Global payments", "acme": "Win", "paystream": "Parity", "ledgerly": "Loss", "tallyline": "Parity", "northpeak": "Loss"},
    {"id": "vendor-portal", "name": "Vendor portal", "acme": "Parity", "paystream": "Win", "ledgerly": "Parity", "tallyline": "Parity", "northpeak": "Loss"},
    {"id": "time-to-live", "name": "Time to go live", "acme": "Win", "paystream": "Parity", "ledgerly": "Win", "tallyline": "Loss", "northpeak": "Parity"},
]

MESSAGES = [
    {"id": "m1", "pillar": "Close faster", "value": "Cut month-end close by 4 days", "proof": "Median across 38 customers, 2026 benchmark", "owner": "PMM lead", "version": "v3"},
    {"id": "m2", "pillar": "Live in weeks", "value": "Go live in 21 days, not 6 months", "proof": "Implementation data, last 50 deployments", "owner": "PMM lead", "version": "v2"},
    {"id": "m3", "pillar": "Predictable cost", "value": "One platform fee, no per-invoice surprises", "proof": "Pricing page and CFO survey", "owner": "Pricing PMM", "version": "v1"},
    {"id": "m4", "pillar": "Controls built in", "value": "Audit trail on every approval and payment", "proof": "SOC 2 Type II, 2 audit customer stories", "owner": "PMM lead", "version": "v2"},
]

# ---------------------------------------------------------------- claims
# (type, text, entities, source, days_ago, title, speaker, excerpt, confidence, status, sensitivity, extra)
C = [
    # Pricing and packaging
    ("pricing", "Paystream raised its Standard plan from $2.10 to $2.40 per invoice.", ["paystream"], "web", 3,
     "paystream.example/pricing snapshot diff", None, "Standard: $2.40 per invoice (was $2.10)", "high", "verified", "public", {"impact": "high"}),
    ("pricing", "Paystream added a 500-invoice monthly minimum to Standard.", ["paystream"], "web", 3,
     "paystream.example/pricing snapshot diff", None, "500 invoice monthly minimum applies", "high", "verified", "public", {"impact": "high"}),
    ("pricing", "Ledgerly's Plus plan stays at $0.99 per invoice with no minimum.", ["ledgerly"], "web", 6,
     "ledgerly.example/pricing", None, "$0.99 per invoice. No minimums, cancel anytime.", "high", "verified", "public", {}),
    ("pricing", "NorthPeak prices its new AP module at $18 per user per month on top of ERP seats.", ["northpeak"], "web", 21,
     "northpeak.example/ap-module", None, "AP module: $18 per user per month", "high", "verified", "public", {"impact": "high"}),
    ("pricing", "Tallyline is discounting first-year contracts up to 30% in Q4 to close mid-market deals.", ["tallyline"], "slack", 9,
     "#deal-desk thread", "AE, West region", "they came in 30% off year one to get us out of the deal", "medium", "auto", "internal", {}),
    ("pricing", "Tallyline discounts are capped at 15% in Q4.", ["tallyline"], "gong", 12,
     "Negotiation call, Fernhill Logistics", "Prospect CFO", "their rep said fifteen percent is the most they can do this quarter", "low", "disputed", "restricted", {"conflict": "Tallyline is discounting first-year contracts up to 30% in Q4 to close mid-market deals."}),
    ("packaging", "Paystream moved its vendor portal from Standard into a paid Premium add-on.", ["paystream"], "content", 5,
     "Paystream changelog: Packaging update", None, "Vendor Portal is now part of Paystream Premium", "high", "verified", "public", {"impact": "high"}),
    ("packaging", "Ledgerly launched a Teams tier with approval workflows for companies over 200 employees.", ["ledgerly"], "content", 17,
     "Ledgerly blog: Introducing Teams", None, "Teams adds multi-step approvals for growing finance orgs", "high", "verified", "public", {}),
    ("pricing", "64% of surveyed mid-market CFOs prefer a flat platform fee over per-invoice pricing.", ["acme", "cfo"], "survey", 26,
     "Q4 pricing survey (n=112)", None, "Flat fee preferred: 64%. Per invoice: 22%. No preference: 14%.", "high", "verified", "internal", {}),
    ("pricing", "Controllers say they would pay 15 to 20% more for matching accuracy above 98%.", ["controller"], "survey", 26,
     "Q4 pricing survey (n=112)", None, "Willing to pay a premium for 98%+ match accuracy: 58%", "medium", "verified", "internal", {}),
    # Objections and pains
    ("objection", "Mid-market CFOs push back that Acme's platform fee is too high below 300 invoices a month.", ["acme", "cfo"], "gong", 4,
     "Pricing call, Orchard Freight", "CFO, Orchard Freight", "for our volume the platform fee is hard to justify", "high", "verified", "restricted", {"corroborations": 7}),
    ("objection", "Controllers worry NorthPeak's native AP module makes a separate AP tool redundant.", ["northpeak", "controller"], "gong", 2,
     "Discovery call, Pinecrest Supply", "Controller, Pinecrest Supply", "if NorthPeak does AP now, why would we add another tool", "high", "verified", "restricted", {"corroborations": 5, "impact": "high"}),
    ("objection", "AP managers ask whether OCR handles handwritten and multi-page invoices.", ["ap-manager", "acme"], "gong", 14,
     "Demo call, Lumen Dental Group", "AP Manager", "half our invoices are handwritten or ten pages long", "medium", "verified", "restricted", {"corroborations": 3}),
    ("objection", "CIOs require SSO and SCIM before security review starts.", ["cio"], "slack", 20,
     "#deal-desk thread", "Solutions engineer", "security won't even start without SCIM", "high", "verified", "internal", {}),
    ("persona_pain", "Controllers spend 6 to 9 hours a week on manual invoice matching.", ["controller"], "granola", 33,
     "CAB session, October", "Controller, CAB member", "I lose a full day a week to matching", "high", "verified", "internal", {"corroborations": 4}),
    ("persona_pain", "AP managers say vendor status calls are their top time sink.", ["ap-manager"], "granola", 40,
     "Customer interview, Redline Foods", "AP Manager", "vendors call every day asking where their payment is", "medium", "verified", "internal", {}),
    ("persona_pain", "CFOs cite audit findings on approvals as the trigger to buy AP automation.", ["cfo"], "granola", 52,
     "Win interview, Halverson Clinics", "CFO, Halverson Clinics", "the audit finding was what got the budget approved", "high", "verified", "internal", {}),
    ("persona_pain", "CIOs want fewer finance vendors and favor tools that consolidate spend and AP.", ["cio"], "analyst", 61,
     "Meridian Research: Finance Stack Consolidation 2026", None, "Licensed summary: consolidation is the top CIO priority for finance tooling", "medium", "verified", "licensed", {}),
    # Win / loss
    ("win_reason", "Acme wins on time to go live; median 21 days vs Tallyline's 5 months.", ["acme", "tallyline"], "crm", 8,
     "HubSpot closed-won analysis, H2", None, "Top closed-won reason vs Tallyline: implementation speed (41%)", "high", "verified", "internal", {"corroborations": 12}),
    ("win_reason", "Acme wins on matching accuracy in head-to-head trials against Paystream.", ["acme", "paystream"], "granola", 19,
     "Win interview, Cobalt Outdoor", "Controller, Cobalt Outdoor", "the match rate in the trial settled it", "high", "verified", "restricted", {"corroborations": 6}),
    ("win_reason", "Real reason behind 'price' wins: buyers fear per-invoice bills spiking at quarter end.", ["acme", "paystream"], "granola", 23,
     "Win/loss interviews, synthesis", None, "Stated reason: price. Real reason: unpredictable invoices at quarter end.", "high", "verified", "internal", {}),
    ("loss_reason", "Acme loses sub-200 employee deals to Ledgerly on price.", ["acme", "ledgerly"], "crm", 8,
     "HubSpot closed-lost analysis, H2", None, "Lost to Ledgerly: 18 deals, 15 cite price", "high", "verified", "internal", {"corroborations": 15}),
    ("loss_reason", "Acme lost 3 enterprise deals to NorthPeak's bundled AP module in November.", ["acme", "northpeak"], "crm", 6,
     "HubSpot closed-lost, November", None, "Competitor: NorthPeak ERP (3)", "high", "verified", "internal", {"impact": "high"}),
    ("loss_reason", "Stated loss reason 'no decision' often means the CFO never saw an ROI case.", ["acme", "cfo"], "granola", 30,
     "Loss interview, Westgate Mfg", "Controller, Westgate Mfg", "I liked it but never got the numbers in front of our CFO", "medium", "verified", "restricted", {}),
    # Positioning and features
    ("positioning", "Paystream repositioned its homepage from 'AP automation' to 'the finance operations platform'.", ["paystream"], "web", 11,
     "paystream.example homepage diff", None, "Headline now: The finance operations platform", "high", "verified", "public", {}),
    ("positioning", "Ledgerly positions on 'AP for everyone' and targets first-time finance hires.", ["ledgerly"], "web", 45,
     "ledgerly.example homepage", None, "AP for everyone. Set up in an afternoon.", "high", "verified", "public", {}),
    ("positioning", "Tallyline leads with controls and audit readiness for public companies.", ["tallyline"], "web", 70,
     "tallyline.example/platform", None, "Audit-ready AP for public companies", "high", "verified", "public", {}),
    ("feature", "NorthPeak's AP module lacks OCR and relies on email-forwarded PDFs.", ["northpeak"], "content", 20,
     "NorthPeak AP module docs", None, "Invoices are received via a dedicated inbox as PDF attachments", "medium", "verified", "public", {}),
    ("feature", "Paystream shipped AI-assisted coding of GL lines.", ["paystream"], "content", 15,
     "Paystream release notes 26.11", None, "Smart GL coding suggests accounts from invoice history", "high", "verified", "public", {}),
    ("feature", "Ledgerly does not support 3-way matching with receiving documents.", ["ledgerly"], "reviews", 28,
     "Review theme: matching", None, "Users note no PO or receipt matching", "medium", "verified", "public", {}),
    ("feature", "Acme's OCR accuracy benchmarked at 98.6% on the Q3 test set.", ["acme"], "docs", 50,
     "PRD: Capture v4 results", "Product manager, Capture", "Field-level accuracy 98.6% on 12k invoice set", "high", "verified", "internal", {}),
    # Messages
    ("message", "Approved pillar: 'Close faster' with proof of 4 days saved at month end.", ["acme"], "decks", 35,
     "Acme messaging framework v3, slide 6", None, "Close faster: 4 days back every month", "high", "verified", "internal", {}),
    ("message", "Approved pillar: 'Live in weeks' with a 21-day median go-live.", ["acme"], "decks", 35,
     "Acme messaging framework v3, slide 7", None, "Live in weeks: 21-day median", "high", "verified", "internal", {}),
    ("message", "Battlecard line vs Paystream: 'Your bill shouldn't grow faster than your business.'", ["acme", "paystream"], "decks", 4,
     "Paystream battlecard, updated", None, "Your bill shouldn't grow faster than your business", "high", "verified", "internal", {}),
    # Market events
    ("market_event", "Paystream raised a $90M Series D led by Cobalt Ridge Partners.", ["paystream"], "signals", 34,
     "Finance Ops Weekly", None, "Paystream closes $90M Series D", "high", "verified", "public", {}),
    ("market_event", "Paystream posted 14 enterprise AE roles in 30 days, signaling an upmarket push.", ["paystream"], "signals", 7,
     "Job board feed", None, "14 open roles: Enterprise Account Executive", "medium", "verified", "public", {}),
    ("market_event", "Ledgerly hired a former Tallyline VP as Chief Revenue Officer.", ["ledgerly", "tallyline"], "signals", 25,
     "CFO Signal: People moves", None, "Ledgerly names new CRO", "high", "verified", "public", {}),
    ("market_event", "New e-invoicing mandate proposals would require structured invoices for B2B by 2028.", [], "press", 10,
     "AP Today: E-invoicing mandates", None, "Regulators float structured e-invoicing timelines", "medium", "verified", "public", {}),
    ("analyst", "Meridian Research names Acme a 'Strong Performer' in mid-market AP automation.", ["acme", "paystream", "tallyline"], "analyst", 58,
     "Meridian Research: Mid-Market AP Automation Wave 2026", None, "Licensed. Summary only: Acme rated Strong Performer", "high", "verified", "licensed", {}),
    ("analyst", "Corvid Advisory expects ERP vendors to bundle AP and squeeze standalone tools by 2028.", ["northpeak"], "analyst", 18,
     "Corvid Advisory: ERP Suites Strike Back", None, "Licensed. Summary only: suite bundling pressure rises", "medium", "verified", "licensed", {}),
    # Partners and frenemies
    ("partner", "NorthPeak remains Acme's top integration: 61% of mid-market customers sync to NorthPeak.", ["northpeak", "acme"], "crm", 9,
     "HubSpot integration field report", None, "ERP = NorthPeak: 61% of mid-market accounts", "high", "verified", "internal", {}),
    ("partner", "NorthPeak's marketplace now lists its own AP module above partner apps.", ["northpeak"], "partners", 4,
     "NorthPeak marketplace, AP category", None, "Featured: NorthPeak AP (native)", "high", "verified", "public", {"impact": "high"}),
    ("partner", "Harbor Bank will co-fund a virtual card rebate campaign in Q1.", ["harbor", "acme"], "slack", 13,
     "#partners thread", "Partner manager", "Harbor confirmed co-funding for the Q1 card rebate push", "high", "verified", "internal", {}),
    ("partner", "Brightwire launched bill pay, overlapping with Acme for companies under 100 employees.", ["brightwire"], "partners", 16,
     "Brightwire launch post", None, "Brightwire Bill Pay is now available", "high", "verified", "public", {}),
    # Reviews
    ("review_theme", "Paystream reviewers complain about surprise overage charges.", ["paystream"], "reviews", 12,
     "Review theme: billing", None, "Recurring complaint: overage fees at quarter end (31 reviews)", "high", "verified", "public", {}),
    ("review_theme", "Ledgerly reviewers praise setup speed but flag weak support.", ["ledgerly"], "reviews", 12,
     "Review theme: onboarding and support", None, "Setup in a day; support replies slow (44 reviews)", "medium", "verified", "public", {}),
    ("review_theme", "Tallyline reviewers cite long implementations and consultant costs.", ["tallyline"], "reviews", 40,
     "Review theme: implementation", None, "Implementation took 6+ months (27 reviews)", "high", "verified", "public", {}),
    # Search and AI visibility
    ("search", "AI answers for 'best AP automation for mid-market' cite Paystream in 7 of 10 responses, Acme in 3.", ["paystream", "acme"], "search", 5,
     "AI answer sample, 10 runs", None, "Citation share: Paystream 70%, Acme 30%", "medium", "verified", "public", {}),
    ("search", "Acme ranks top 3 for 'invoice matching software' but not for 'AP automation pricing'.", ["acme"], "search", 5,
     "SERP tracker, weekly", None, "Pos 2: invoice matching software. Pos 14: AP automation pricing.", "high", "verified", "public", {}),
    # Foundation document updates
    ("persona_pain", "CFO persona v3: budget predictability replaced close speed as the CFO's top buying criterion.", ["cfo", "acme"], "docs", 2,
     "Persona: Mid-market CFO v3 (changed: buying criteria, pains, messaging)", "PMM lead", "Buying criteria, ranked: 1. Predictable total cost 2. Time to value 3. Controls", "high", "verified", "internal", {"impact": "high", "corroborations": 4}),
    # Tool write-backs
    ("finding", "CI Tracker scorecard: Paystream moved from Parity to Loss on vendor portal value after the packaging change.", ["paystream", "acme"], "tools", 4,
     "CI Tracker write-back", "CI Tracker", "Vendor portal: Parity -> Win for Acme (Paystream now paywalls it)", "medium", "auto", "internal", {"tool": "ci"}),
    ("finding", "GTM Simulator: 'Predictable cost' beat 'Close faster' with CFOs by 18 points.", ["acme", "cfo"], "tools", 6,
     "GTM Simulator run 42", "GTM Simulator", "Variant B (Predictable cost) preference 61% vs 43%", "medium", "auto", "internal", {"tool": "gtm"}),
    ("finding", "Win/Loss Engine: implementation fear appears in 38% of losses but only 9% of CRM loss reasons.", ["acme"], "tools", 9,
     "Win/Loss Engine theme report", "Win/Loss Engine", "Interview-coded 38% vs CRM-coded 9%", "medium", "auto", "internal", {"tool": "winloss"}),
    ("finding", "Attribution: the 'Paystream overage calculator' asset influenced 22% of Q4 pipeline vs Paystream.", ["acme", "paystream"], "tools", 7,
     "Attribution optimization tab", "Attribution", "Asset influence: 22% of competitive pipeline", "medium", "auto", "internal", {"tool": "attribution"}),
    ("finding", "Pricing Lab recommends a Starter plan near $750 a month to defend against Ledgerly below 300 invoices.", ["acme", "ledgerly"], "tools", 2,
     "Pricing Lab recommendation", "Pricing Lab", "Starter band $650 to $850, 300 invoice cap", "low", "auto", "internal", {"tool": "pricing"}),
    ("finding", "Prospecting Agents: CFO replies doubled when emails led with overage risk instead of close speed.", ["cfo"], "tools", 3,
     "Prospecting Agents weekly report", "Prospecting Agents", "Reply rate 4.1% vs 2.0%", "medium", "auto", "internal", {"tool": "prospecting"}),
    # Stale examples (expired) for freshness demo
    ("pricing", "Paystream Standard is $2.10 per invoice.", ["paystream"], "web", 64,
     "paystream.example/pricing snapshot", None, "Standard: $2.10 per invoice", "high", "retired", "public", {"superseded_by": "Paystream raised its Standard plan from $2.10 to $2.40 per invoice."}),
    ("objection", "Prospects ask whether Acme integrates with Brightwire cards.", ["brightwire", "acme"], "slack", 95,
     "#competitive thread", "AE, Central", "does Acme work with Brightwire cards?", "low", "auto", "internal", {}),
]

claims = []
for i, (ctype, text, ents, src, ago, title, speaker, excerpt, conf, status, sens, extra) in enumerate(C, 1):
    observed = d(ago)
    expires = (TODAY - timedelta(days=ago) + timedelta(days=EXPIRY[ctype])).isoformat()
    claims.append({
        "id": f"c{i:03d}", "type": ctype, "text": text, "entities": ents, "source": src,
        "evidence": {"title": title, "speaker": speaker, "excerpt": excerpt, "observed": observed},
        "confidence": conf, "status": status, "sensitivity": sens,
        "observed": observed, "expires": expires,
        "corroborations": extra.get("corroborations", 1), "impact": extra.get("impact", "normal"),
        "conflict": extra.get("conflict"), "superseded_by": extra.get("superseded_by"), "tool": extra.get("tool"),
    })

# Resolve conflict / superseded text to ids
by_text = {c["text"]: c["id"] for c in claims}
for c in claims:
    for k in ("conflict", "superseded_by"):
        if c[k]:
            c[k] = by_text[c[k]]
# Mirror the conflict on the other side
for c in claims:
    if c["conflict"]:
        other = next(x for x in claims if x["id"] == c["conflict"])
        other["conflict"] = c["id"]

# ---------------------------------------------------------------- consumer presets
PACKS = [
    {"id": "ci", "name": "Competitive Intel Tracker", "types": ["pricing", "packaging", "positioning", "feature", "market_event", "review_theme", "partner", "analyst", "finding"],
     "includes": ["companies", "features", "plans"], "budget": 8000, "writes": "Win / Parity / Loss scorecards, battlecard deltas"},
    {"id": "pricing", "name": "Pricing Lab", "types": ["pricing", "packaging", "objection", "win_reason", "loss_reason", "review_theme", "finding"],
     "includes": ["plans", "personas"], "budget": 8000, "writes": "Recommended model, price bands, value messaging"},
    {"id": "gtm", "name": "GTM Simulator", "types": ["message", "positioning", "persona_pain", "objection", "finding"],
     "includes": ["personas", "messages", "features"], "budget": 6000, "writes": "Variant scores by persona, losing claims"},
    {"id": "winloss", "name": "Win/Loss Engine", "types": ["win_reason", "loss_reason", "objection", "persona_pain", "finding"],
     "includes": ["personas", "companies"], "budget": 8000, "writes": "Win and loss themes, stated vs real reasons"},
    {"id": "attribution", "name": "Full-Funnel Attribution", "types": ["message", "market_event", "partner", "finding"],
     "includes": ["messages"], "budget": 4000, "writes": "Winning assets and channels, kill and double-down lists"},
    {"id": "aisearch", "name": "AI Search Visibility", "types": ["search", "positioning", "message", "analyst"],
     "includes": ["companies", "messages"], "budget": 4000, "writes": "Citation share by topic, gaps vs competitors"},
    {"id": "prospecting", "name": "Prospecting Agents", "types": ["message", "persona_pain", "objection", "win_reason", "review_theme", "finding"],
     "includes": ["personas", "messages"], "budget": 4000, "writes": "Reply rates and objections by persona"},
]

# ---------------------------------------------------------------- foundation documents
# The ground truth every other claim is checked against: company knowledge, personas,
# messaging and pricing. Sections are what Hivemind extracted from each file.
def cid(text):
    return next(c["id"] for c in claims if c["text"] == text)

DOCUMENTS = [
    {"id": "company-knowledge", "kind": "company", "title": "Acme Corp company knowledge base", "file": "acme-company-knowledge-v4.docx",
     "source": "docs", "owner": "PMM lead", "version": "v4", "updated": d(18), "status": "ingested", "entities": ["acme"],
     "summary": "What Acme does, who it serves, the product line, features, differentiators and proof points. Every context pack starts here.",
     "sections": [
         {"heading": "What Acme does", "items": ["Acme Ledger automates accounts payable for mid-market finance teams: invoice capture, matching, approvals and payments in one platform.",
                                                  "Priced as a flat platform fee by invoice tier, not per invoice."]},
         {"heading": "Products", "items": ["Acme Ledger Core: capture, matching, approvals, up to 1,000 invoices a month", "Acme Ledger Pro: adds global payments and advanced controls, up to 4,000 invoices", "Acme Pay: virtual cards and payment rails, with Harbor Bank"]},
         {"heading": "Key features", "items": ["Invoice capture with 98.6% field accuracy", "3-way matching against POs and receipts", "Approval workflows with full audit trail", "Two-way ERP sync, NorthPeak ERP first", "Global payments in 40 currencies", "Vendor portal included in every plan"]},
         {"heading": "Ideal customer", "items": ["200 to 2,000 employees", "1,000 to 4,000 invoices a month", "Finance team of 3 to 15 on NorthPeak or a similar mid-market ERP"]},
         {"heading": "Differentiators", "items": ["Live in 21 days, median", "One predictable fee", "Matching accuracy above 98%"]},
         {"heading": "What we don't do", "items": ["Expense management and corporate cards for employees", "Full ERP general ledger"]},
     ]},
    {"id": "persona-cfo", "kind": "persona", "title": "Persona: Mid-market CFO", "file": "persona-cfo-v3.md",
     "source": "docs", "owner": "PMM lead", "version": "v3", "previous": "v2", "updated": d(2), "status": "updated", "entities": ["cfo"],
     "summary": "Budget predictability is now the CFO's first buying criterion, ahead of time to value. This changes what we lead with.",
     "sections": [
         {"heading": "Role", "items": ["Owns the AP budget and signs the contract", "Reports AP cost and close timing to the board"]},
         {"heading": "Pains", "items": ["Per-invoice bills spike at quarter end", "Close takes too long", "No cash visibility", "Audit risk"]},
         {"heading": "Buying criteria, ranked", "items": ["Predictable total cost", "Time to value", "Controls"]},
         {"heading": "Words they use", "items": ["\"I can't budget for a bill that moves\"", "\"Show me year two, not year one\""]},
         {"heading": "Messaging", "items": ["Lead with predictable cost, then speed", "Bring the overage math vs per-invoice pricing", "Don't open with close speed alone"]},
     ],
     "changes": [
         {"section": "Buying criteria, ranked", "before": ["Time to value", "Total cost", "Controls"], "after": ["Predictable total cost", "Time to value", "Controls"]},
         {"section": "Pains", "before": [], "after": ["Per-invoice bills spike at quarter end"]},
         {"section": "Messaging", "before": ["Lead with close speed"], "after": ["Lead with predictable cost, then speed", "Bring the overage math vs per-invoice pricing"]},
     ],
     "why": [cid("64% of surveyed mid-market CFOs prefer a flat platform fee over per-invoice pricing."),
             cid("Real reason behind 'price' wins: buyers fear per-invoice bills spiking at quarter end."),
             cid("GTM Simulator: 'Predictable cost' beat 'Close faster' with CFOs by 18 points."),
             cid("Prospecting Agents: CFO replies doubled when emails led with overage risk instead of close speed.")],
     "affects": ["gtm", "prospecting", "pricing", "winloss"]},
    {"id": "persona-controller", "kind": "persona", "title": "Persona: Mid-market Controller", "file": "persona-controller-v2.md",
     "source": "docs", "owner": "PMM lead", "version": "v2", "updated": d(41), "status": "ingested", "entities": ["controller"],
     "summary": "Runs the AP process day to day and decides on matching accuracy and ERP fit.",
     "sections": [
         {"heading": "Pains", "items": ["Manual matching, 6 to 9 hours a week", "Approval bottlenecks", "Month-end crunch"]},
         {"heading": "Buying criteria, ranked", "items": ["Matching accuracy", "ERP sync", "Ease of use"]},
     ]},
    {"id": "persona-ap-manager", "kind": "persona", "title": "Persona: AP Manager", "file": "persona-ap-manager-v2.md",
     "source": "docs", "owner": "PMM lead", "version": "v2", "updated": d(48), "status": "ingested", "entities": ["ap-manager"],
     "summary": "Lives in the tool. Cares about capture accuracy, vendor calls and training time.",
     "sections": [
         {"heading": "Pains", "items": ["Paper and handwritten invoices", "Vendor status calls", "Duplicate payments"]},
         {"heading": "Buying criteria, ranked", "items": ["OCR accuracy", "Vendor portal", "Training time"]},
     ]},
    {"id": "persona-cio", "kind": "persona", "title": "Persona: Enterprise CIO", "file": "persona-cio-v1.md",
     "source": "docs", "owner": "Enterprise PMM", "version": "v1", "updated": d(76), "status": "ingested", "entities": ["cio"],
     "summary": "Gatekeeper in enterprise deals. Security and vendor consolidation first.",
     "sections": [
         {"heading": "Pains", "items": ["Too many finance tools", "Security reviews", "Integration debt"]},
         {"heading": "Buying criteria, ranked", "items": ["SSO and SOC 2", "API depth", "Vendor consolidation"]},
     ]},
    {"id": "messaging-framework", "kind": "messaging", "title": "Acme messaging framework", "file": "acme-messaging-framework-v3.pptx",
     "source": "decks", "owner": "PMM lead", "version": "v3", "updated": d(35), "status": "ingested", "entities": ["acme"],
     "summary": "Four pillars with approved wording and proof. Pillar order predates the CFO persona update.",
     "sections": [{"heading": "Pillars", "items": [m["pillar"] + ": " + m["value"] for m in MESSAGES]}]},
    {"id": "pitch-deck", "kind": "pitch", "title": "Acme sales pitch deck", "file": "acme-pitch-deck-v5.pptx",
     "source": "decks", "owner": "PMM lead", "version": "v5", "updated": d(12), "status": "ingested", "entities": ["acme"],
     "summary": "The 14-slide first-call deck reps use. Hivemind reads the story arc, the claims on each slide and the proof behind them.",
     "sections": [
         {"heading": "Story arc", "items": ["Slide 2, the problem: AP is still manual and close runs late", "Slide 3, the promise: close 4 days faster", "Slide 5, why now: per-invoice pricing and ERP bundling squeeze finance teams", "Slide 7, how it works: capture, match, approve, pay", "Slide 10, proof: 21-day go-live, 98.6% capture accuracy", "Slide 12, pricing: one predictable fee by invoice tier", "Slide 14, next steps: 30-day pilot"]},
         {"heading": "Proof points used", "items": ["4 days back at month end, median across 38 customers", "21-day median go-live, last 50 deployments", "98.6% field accuracy on 12,000 invoices", "Halverson Clinics: audit finding closed in one quarter"]},
         {"heading": "Competitive slides", "items": ["Slide 11 vs Paystream: \"Your bill shouldn't grow faster than your business\"", "No NorthPeak AP module slide yet"]},
     ],
     "flags": ["Opens on close speed (slide 3). The CFO persona v3 says lead with predictable cost; pricing doesn't appear until slide 12.",
               "No answer to NorthPeak's bundled AP module, which cost 3 enterprise deals in November."]},
    {"id": "pricing-sheet", "kind": "pricing", "title": "Pricing and packaging sheet", "file": "acme-pricing-2026.xlsx",
     "source": "docs", "owner": "Pricing PMM", "version": "2026.2", "updated": d(60), "status": "ingested", "entities": ["acme"],
     "summary": "Plans, invoice tiers, list prices and discount guardrails.",
     "sections": [{"heading": "Plans", "items": [p["plan"] + ": " + p["price"] + ", " + p["model"] for p in PLANS if p["company"] == "acme"]},
                  {"heading": "Discount guardrails", "items": ["Up to 10% for annual prepay", "Up to 20% with deal desk approval"]}]},
    {"id": "prd-capture", "kind": "product", "title": "PRD: Capture v4", "file": "prd-capture-v4.md",
     "source": "docs", "owner": "Product manager, Capture", "version": "v4", "updated": d(50), "status": "ingested", "entities": ["acme"],
     "summary": "Invoice capture accuracy results and the handwritten-invoice roadmap.",
     "sections": [{"heading": "Results", "items": ["98.6% field accuracy on a 12,000 invoice test set"]},
                  {"heading": "Roadmap", "items": ["Handwritten invoices in Q2", "Multi-page invoices above 10 pages in Q3"]}]},
]
# Claims each document anchors: persona docs by persona, the rest by the claim types they define.
DOC_TYPES = {"company": {"feature", "positioning", "message", "win_reason"}, "messaging": {"message", "search"},
             "pitch": {"message", "win_reason", "loss_reason", "positioning"},
             "pricing": {"pricing", "packaging", "objection"}, "product": {"feature"}}
for doc in DOCUMENTS:
    if doc["kind"] == "persona":
        n = sum(1 for c in claims if set(c["entities"]) & set(doc["entities"]) and c["status"] != "retired")
    else:
        n = sum(1 for c in claims if "acme" in c["entities"] and c["type"] in DOC_TYPES[doc["kind"]] and c["status"] != "retired")
    doc["claims"] = n

data = {
    "meta": {"name": "Hivemind", "tagline": "The operating system for product marketing", "company": "Acme Corp",
             "as_of": TODAY.isoformat(), "demo": True,
             "note": "All companies, people, publications and figures are fictional demo data."},
    "sources": SOURCES, "companies": COMPANIES, "personas": PERSONAS, "plans": PLANS,
    "features": FEATURES, "messages": MESSAGES, "claims": claims, "packs": PACKS,
    "documents": DOCUMENTS,
}

out = Path(__file__).resolve().parent.parent / "data" / "hivemind.json"
out.write_text(json.dumps(data, indent=2))
print(f"wrote {out} with {len(claims)} claims")
