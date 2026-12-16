# Browserless Web Intel MCP Server & n8n Workflow Kit

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/Protocol-MCP%202024--11--05-0ea5e9.svg)](https://modelcontextprotocol.io/)

A **zero-dependency Model Context Protocol (MCP) server** and **ready-to-import n8n workflow kit** for fast, browserless B2B website enrichment, AI Search (GEO / `/llms.txt`) audits, domain email deliverability (SPF/DMARC/MX/SSL), Shopify store intelligence, SaaS pricing monitoring, GitHub OSS due diligence, and Apple App Store ASO intelligence.

Designed for **Claude Desktop**, **Cursor**, **Windsurf**, **n8n**, and **AI agents** that need deterministic JSON and compact `ai_summary` outputs without spinning up heavy Chromium browsers.

---

## Available MCP Tools (7 Browserless Intelligence Tools)

| MCP Tool Name | What It Returns | Backend Options |
| --- | --- | --- |
| `audit_email_security` | MX, SPF, DMARC, HTTPS/SSL deliverability score & recommendations | [RapidAPI Edge API](https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api) · [Apify Actor](https://apify.com/peaty_sincerity_7cq/domain-email-security-auditor-mcp) |
| `audit_ai_search_geo` | AI crawler permissions (`GPTBot`, `ClaudeBot`, `PerplexityBot`), `/llms.txt` validation, JSON-LD schemas, 0–100 GEO score | [RapidAPI Edge API](https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api) · [Apify Actor](https://apify.com/peaty_sincerity_7cq/ai-seo-llms-txt-auditor-mcp) |
| `analyze_shopify_store` | `/products.json` price stats (min/max/avg), 18 commercial Shopify apps (Klaviyo, Recharge, Triple Whale, Gorgias), paid ad pixels | [RapidAPI Edge API](https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api) · [Apify Actor](https://apify.com/peaty_sincerity_7cq/shopify-store-intel-mcp) |
| `monitor_saas_pricing` | Structured plan tiers, currencies, billing flags, deterministic SHA-256 `pricing_hash` | [RapidAPI Edge API](https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api) · [Apify Actor](https://apify.com/peaty_sincerity_7cq/saas-pricing-monitor-mcp) |
| `enrich_b2b_website` | Crawls `/contact`, `/pricing`, `/careers`, `/about` for prioritized emails, social profiles, 20+ tech stack & buying signals | [Apify Actor](https://apify.com/peaty_sincerity_7cq/b2b-website-enricher-mcp) |
| `analyze_github_repo` | Activity health (`active`/`maintained`/`stale`/`archived`), stars, forks, license, latest release, top contributors | [Apify Actor](https://apify.com/peaty_sincerity_7cq/github-oss-intel-mcp) |
| `analyze_app_store_aso` | Apple App Store ratings, reviews, pricing, bundle ID, categories & ASO competitor signals | [Apify Actor](https://apify.com/peaty_sincerity_7cq/app-store-aso-intel-mcp) |

---

## Quick Start

### Option 1: Run the Zero-Dependency Local MCP Server (Node.js 18+)

```bash
git clone https://github.com/F117S117/browserless-web-intel-mcp.git
cd browserless-web-intel-mcp
npm test
```

Add to **Claude Desktop** (`claude_desktop_config.json`) or **Cursor** MCP settings (see [`mcp-configs/claude_desktop_config.json`](mcp-configs/claude_desktop_config.json)):

```json
{
  "mcpServers": {
    "browserless-web-intel": {
      "command": "node",
      "args": ["/absolute/path/to/browserless-web-intel-mcp/src/server.mjs"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY",
        "RAPIDAPI_HOST": "YOUR_RAPIDAPI_HOST",
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

- **Start Free on RapidAPI (Edge REST API):** Subscribe to the free **BASIC ($0/month, 50 reqs/mo)** tier or upgrade to PRO ($9.99/mo), ULTRA ($29.99/mo), or MEGA ($79.99/mo) on [RapidAPI Hub](https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api).
- **Or Pay-Per-Event on Apify ($0.005 / successful item, $0 on failures):** Grab an API token from [Apify](https://apify.com/peaty_sincerity_7cq).

### Option 2: Connect Directly to Hosted Apify MCP (No Local Clone Needed)

```json
{
  "mcpServers": {
    "apify-web-intel-suite": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp.apify.com/?actors=peaty_sincerity_7cq/b2b-website-enricher-mcp,peaty_sincerity_7cq/ai-seo-llms-txt-auditor-mcp,peaty_sincerity_7cq/saas-pricing-monitor-mcp,peaty_sincerity_7cq/shopify-store-intel-mcp,peaty_sincerity_7cq/github-oss-intel-mcp,peaty_sincerity_7cq/domain-email-security-auditor-mcp,peaty_sincerity_7cq/app-store-aso-intel-mcp",
        "--header",
        "Authorization: Bearer YOUR_APIFY_TOKEN"
      ]
    }
  }
}
```

---

## Ready-to-Import n8n Workflows

Import any JSON file from [`n8n-workflows/`](n8n-workflows/) directly into **n8n** (`Workflows -> Import from File`):

1. [`b2b-geo-outbound-pipeline.json`](n8n-workflows/b2b-geo-outbound-pipeline.json) — Audits target domains for AI Search (GEO) / `/llms.txt` gaps, then enriches low-scoring prospects with business emails and tech stack.
2. [`saas-pricing-hash-monitor.json`](n8n-workflows/saas-pricing-hash-monitor.json) — Runs a daily schedule calling `/v1/saas-pricing` and returns a deterministic `pricing_hash` so you only trigger Slack alerts when pricing genuinely changes.
3. [`shopify-and-email-security-intel.json`](n8n-workflows/shopify-and-email-security-intel.json) — Runs Shopify catalog/app detection alongside domain SPF/DMARC/MX/SSL deliverability checks in parallel.

---

## License

MIT — see [LICENSE](LICENSE).
