import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, "..", "src", "server.mjs");

const child = spawn(process.execPath, [serverPath], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, APIFY_TOKEN: "", RAPIDAPI_KEY: "", RAPIDAPI_HOST: "" },
});

const responses = [];
let buffer = "";

child.stdout.on("data", (chunk) => {
  buffer += chunk.toString("utf8");
  const lines = buffer.split("\n");
  buffer = lines.pop() || "";
  for (const line of lines) {
    if (line.trim()) {
      responses.push(JSON.parse(line));
    }
  }
});

function sendRpc(obj) {
  child.stdin.write(JSON.stringify(obj) + "\n");
}

sendRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } });
sendRpc({ jsonrpc: "2.0", method: "notifications/initialized" });
sendRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
sendRpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "audit_email_security", arguments: { domain: "stripe.com" } } });

setTimeout(() => {
  child.kill();
  try {
    assert.equal(responses.length, 3, `Expected 3 responses, got ${responses.length}`);
    assert.equal(responses[0].result.serverInfo.name, "browserless-web-intel-mcp");
    const toolNames = responses[1].result.tools.map((t) => t.name);
    assert.equal(toolNames.length, 7, `Expected 7 tools, got ${toolNames.length}`);
    assert.ok(toolNames.includes("audit_email_security"));
    assert.ok(toolNames.includes("audit_ai_search_geo"));
    assert.ok(toolNames.includes("analyze_shopify_store"));
    assert.ok(toolNames.includes("monitor_saas_pricing"));
    assert.ok(toolNames.includes("enrich_b2b_website"));
    assert.ok(toolNames.includes("analyze_github_repo"));
    assert.ok(toolNames.includes("analyze_app_store_aso"));
    const callPayload = JSON.parse(responses[2].result.content[0].text);
    assert.equal(callPayload.status, "configuration_required");
    console.log("ALL MCP SERVER TESTS PASSED (7 tools verified):", toolNames.join(", "));
    process.exit(0);
  } catch (err) {
    console.error("TEST FAILED:", err);
    process.exit(1);
  }
}, 1200);
