/**
 * Register every dev origin (8080-8085) with Pollar via the MCP Gateway.
 *
 * Usage:
 *   POLLAR_PAT=pat_xxx POLLAR_APP_ID=<app id> node scripts/register-origins.mjs
 *
 * The MCP tools update_application_domains / update_application_redirect_uris
 * REPLACE the whole list, so pass the complete set you want to keep.
 */
import { readFileSync } from 'node:fs';

function loadEnv() {
  try {
    const text = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    for (const line of text.split('\n')) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  } catch {}
}
loadEnv();

const PAT = process.env.POLLAR_PAT;
const APP_ID = process.env.POLLAR_APP_ID;
if (!PAT || !APP_ID) {
  console.error('Set POLLAR_PAT and POLLAR_APP_ID in .env or the environment.');
  process.exit(1);
}

const ENDPOINT = 'https://mcp.api.pollar.xyz/mcp';
const ORIGINS = [8080, 8081, 8082, 8083, 8084, 8085].map((p) => `http://localhost:${p}`);
let sessionId = '';

async function rpc(method, params) {
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    authorization: `Bearer ${PAT}`,
  };
  if (sessionId) headers['mcp-session-id'] = sessionId;

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  });
  const sid = response.headers.get('mcp-session-id');
  if (sid) sessionId = sid;
  const text = await response.text();
  if (!response.ok) throw new Error(`MCP ${response.status}: ${text.slice(0, 400)}`);

  const dataLine = text.split('\n').find((line) => line.startsWith('data: '));
  const json = dataLine ? JSON.parse(dataLine.slice(6)) : JSON.parse(text);
  if (json.error) throw new Error(`MCP error: ${JSON.stringify(json.error)}`);
  return json.result;
}

async function tool(name, args) {
  const result = await rpc('tools/call', { name, arguments: args });
  const content = result?.content?.[0]?.text ?? JSON.stringify(result);
  console.log(`${name}: ${content.slice(0, 500)}`);
  return result;
}

await rpc('initialize', {
  protocolVersion: '2025-03-26',
  capabilities: {},
  clientInfo: { name: 'flow-origin-setup', version: '1.0.0' },
});

await tool('update_application_domains', {
  id: APP_ID,
  allowed_origins: ORIGINS,
});
await tool('update_application_redirect_uris', {
  id: APP_ID,
  allowed_redirect_uris: ORIGINS,
});

await tool('check_application_readiness', { id: APP_ID });
console.log('Registered origins:', ORIGINS.join(', '));
