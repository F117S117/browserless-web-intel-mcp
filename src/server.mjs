#!/usr/bin/env node
/**
 * Browserless Web Intel MCP Server (stdio JSON-RPC 2.0, zero dependencies).
 *
 * Connects Claude Desktop, Cursor, Windsurf, or any MCP client to 7 lightweight
 * browserless commercial intelligence tools backed by:
 *   - RapidAPI Edge REST API (free BASIC tier + monthly plans):
 *     https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api
 *   - Apify Store Browserless Actors (Pay-per-Event, $0.005/success):
 *     https://apify.com/peaty_sincerity_7cq
 */

import readline from "node:readline";

const SERVER_INFO = {
  name: "browserless-web-intel-mcp",
  version: "1.0.0",
};

const PROTOCOL_VERSION = "2024-11-05";
const APIFY_BASE = "https://api.apify.com/v2/acts";
const RAPIDAPI_LISTING_URL =
  "https://rapidapi.com/%E6%9E%97%E5%9C%92%E6%99%9F/api/global-web-email-geo-and-ecommerce-intel-api";

const TOOLS = [
  {
    name: "audit_email_security",
    description:
      "Audit a company domain's email deliverability and DNS/SSL health (MX, SPF, DMARC, HTTPS/SSL) with a deliverability score and actionable recommendations.",
    inputSchema: {
      type: "object",
      properties: {
        domain: {
          type: "string",
          description: "Target domain to audit, e.g. stripe.com",
        },
      },
      required: ["domain"],
    },
  },
  {
    name: "audit_ai_search_geo",
    description:
      "Audit a website's AI Search (GEO) readiness: checks robots.txt permissions for 10 AI bots (GPTBot, ClaudeBot, PerplexityBot, etc.), validates /llms.txt, extracts JSON-LD schemas, and computes a 0-100 GEO score.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "Target website URL, e.g. https://stripe.com",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "analyze_shopify_store",
    description:
      "Analyze a Shopify storefront without a headless browser: extracts /products.json catalog pricing stats (min/max/avg), detects 18 commercial Shopify apps (Klaviyo, Recharge, Triple Whale, Gorgias), and identifies paid ad pixels.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "Shopify store URL, e.g. https://www.allbirds.com",
        },
        limit: {
          type: "integer",
          description: "Maximum number of products to sample (default 30)",
          default: 30,
        },
      },
      required: ["url"],
    },
  },
  {
    name: "monitor_saas_pricing",
    description:
      "Extract structured SaaS pricing tiers, currencies, billing signals (free tier, trial, enterprise), and a deterministic SHA-256 pricing_hash for automated price-change monitoring.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "SaaS pricing page URL, e.g. https://linear.app/pricing",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "enrich_b2b_website",
    description:
      "Enrich one or more B2B company domains by crawling key subpages (/contact, /pricing, /careers, /about) for prioritized emails, social profiles, 20+ tech stack signals, and buying signals.",
    inputSchema: {
      type: "object",
      properties: {
        domains: {
          type: "array",
          items: { type: "string" },
          description: "List of target company domains or URLs, e.g. ['https://stripe.com']",
        },
        crawlSubpages: {
          type: "boolean",
          default: true,
        },
      },
      required: ["domains"],
    },
  },
  {
    name: "analyze_github_repo",
    description:
      "Evaluate GitHub repository health and maintainer due diligence: activity status (active/maintained/stale/archived), stars, forks, license, latest release, and top contributors.",
    inputSchema: {
      type: "object",
      properties: {
        repos: {
          type: "array",
          items: { type: "string" },
          description: "List of owner/repo slugs or GitHub URLs, e.g. ['fastapi/fastapi']",
        },
      },
      required: ["repos"],
    },
  },
  {
    name: "analyze_app_store_aso",
    description:
      "Fetch Apple App Store ASO intelligence: app metadata, ratings, reviews, pricing, bundle ID, categories, and keyword/competitor signals.",
    inputSchema: {
      type: "object",
      properties: {
        queries: {
          type: "array",
          items: { type: "string" },
          description: "App Store search keywords or numeric App IDs",
        },
        country: {
          type: "string",
          default: "us",
          description: "Two-letter App Store storefront code (default: us)",
        },
      },
      required: ["queries"],
    },
  },
];

async function callRapidApi(path, queryParams) {
  const apiKey = (process.env.RAPIDAPI_KEY || "").trim();
  const apiHost = (process.env.RAPIDAPI_HOST || "").trim();
  if (!apiKey || !apiHost) {
    return null;
  }
  const qs = new URLSearchParams(queryParams).toString();
  const res = await fetch(`https://${apiHost}${path}?${qs}`, {
    method: "GET",
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": apiHost,
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`RapidAPI HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return JSON.parse(text);
}

async function callApifyActor(actorSlug, input) {
  const token = (process.env.APIFY_TOKEN || "").trim();
  if (!token) {
    return null;
  }
  const url = `${APIFY_BASE}/peaty_sincerity_7cq~${actorSlug}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Apify HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return JSON.parse(text);
}

async function executeTool(name, args = {}) {
  switch (name) {
    case "audit_email_security": {
      const domain = String(args.domain || "").trim();
      if (!domain) throw new Error("Missing required parameter: domain");
      const rapid = await callRapidApi("/v1/email-security", { domain });
      if (rapid) return rapid;
      const apify = await callApifyActor("domain-email-security-auditor-mcp", {
        domains: [domain],
        includeAiSummary: true,
      });
      if (apify) return apify;
      return missingCredsHint("audit_email_security", "RAPIDAPI_KEY + RAPIDAPI_HOST or APIFY_TOKEN");
    }

    case "audit_ai_search_geo": {
      const url = String(args.url || "").trim();
      if (!url) throw new Error("Missing required parameter: url");
      const rapid = await callRapidApi("/v1/geo-audit", { url });
      if (rapid) return rapid;
      const apify = await callApifyActor("ai-seo-llms-txt-auditor-mcp", {
        urls: [url],
        includeRecommendations: true,
      });
      if (apify) return apify;
      return missingCredsHint("audit_ai_search_geo", "RAPIDAPI_KEY + RAPIDAPI_HOST or APIFY_TOKEN");
    }

    case "analyze_shopify_store": {
      const url = String(args.url || "").trim();
      if (!url) throw new Error("Missing required parameter: url");
      const limit = Number(args.limit || 30);
      const rapid = await callRapidApi("/v1/shopify-intel", { url, limit: String(limit) });
      if (rapid) return rapid;
      const apify = await callApifyActor("shopify-store-intel-mcp", {
        storeUrls: [url],
        maxProductsSample: limit,
      });
      if (apify) return apify;
      return missingCredsHint("analyze_shopify_store", "RAPIDAPI_KEY + RAPIDAPI_HOST or APIFY_TOKEN");
    }

    case "monitor_saas_pricing": {
      const url = String(args.url || "").trim();
      if (!url) throw new Error("Missing required parameter: url");
      const rapid = await callRapidApi("/v1/saas-pricing", { url });
      if (rapid) return rapid;
      const apify = await callApifyActor("saas-pricing-monitor-mcp", {
        urls: [url],
      });
      if (apify) return apify;
      return missingCredsHint("monitor_saas_pricing", "RAPIDAPI_KEY + RAPIDAPI_HOST or APIFY_TOKEN");
    }

    case "enrich_b2b_website": {
      const domains = Array.isArray(args.domains) ? args.domains : [];
      if (domains.length === 0) throw new Error("Missing required parameter: domains (non-empty array)");
      const apify = await callApifyActor("b2b-website-enricher-mcp", {
        domains,
        crawlSubpages: args.crawlSubpages !== false,
        maxSubpagesPerDomain: 3,
        includeAiSummary: true,
      });
      if (apify) return apify;
      return missingCredsHint("enrich_b2b_website", "APIFY_TOKEN");
    }

    case "analyze_github_repo": {
      const repos = Array.isArray(args.repos) ? args.repos : [];
      if (repos.length === 0) throw new Error("Missing required parameter: repos (non-empty array)");
      const apify = await callApifyActor("github-oss-intel-mcp", {
        repos,
        includeAiSummary: true,
      });
      if (apify) return apify;
      return missingCredsHint("analyze_github_repo", "APIFY_TOKEN");
    }

    case "analyze_app_store_aso": {
      const queries = Array.isArray(args.queries) ? args.queries : [];
      if (queries.length === 0) throw new Error("Missing required parameter: queries (non-empty array)");
      const apify = await callApifyActor("app-store-aso-intel-mcp", {
        queries,
        country: String(args.country || "us"),
      });
      if (apify) return apify;
      return missingCredsHint("analyze_app_store_aso", "APIFY_TOKEN");
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function missingCredsHint(toolName, requiredEnv) {
  return {
    status: "configuration_required",
    tool: toolName,
    message: `Set ${requiredEnv} in your MCP server environment to run live queries.`,
    free_tier_rapidapi: RAPIDAPI_LISTING_URL,
    apify_store_profile: "https://apify.com/peaty_sincerity_7cq",
  };
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleRequest(req) {
  const { id, method, params } = req;

  if (method === "notifications/initialized") {
    return;
  }

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    send({
      jsonrpc: "2.0",
      id,
      result: { tools: TOOLS },
    });
    return;
  }

  if (method === "tools/call") {
    try {
      const data = await executeTool(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: String(err?.message || err) }],
        },
      });
    }
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    await handleRequest(parsed);
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Parse error: ${String(err?.message || err)}` },
    });
  }
});
