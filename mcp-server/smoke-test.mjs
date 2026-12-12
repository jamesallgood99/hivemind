// Starts the server over stdio and calls every tool once.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import os from 'os';
import path from 'path';

const findings = path.join(os.tmpdir(), `hivemind-findings-${Date.now()}.json`);
const transport = new StdioClientTransport({
  command: 'node', args: [new URL('./server.js', import.meta.url).pathname],
  env: { ...process.env, HIVEMIND_FINDINGS: findings }
});
const client = new Client({ name: 'smoke', version: '1.0.0' });
await client.connect(transport);

const { tools } = await client.listTools();
console.log('tools:', tools.map(t => t.name).join(', '));

const call = async (name, args) => JSON.parse((await client.callTool({ name, arguments: args })).content[0].text);

const pack = await call('get_context_pack', { tool: 'pricing', competitors: ['paystream', 'ledgerly'] });
console.log('pricing pack:', pack.stats, 'companies:', pack.entities.companies.map(c => c.name).join(', '));

const search = await call('search_claims', { query: 'northpeak', limit: 3 });
console.log('search northpeak:', search.total, 'hits; top:', search.claims[0].claim);

const ent = await call('get_entity', { id: 'northpeak' });
console.log('entity northpeak:', ent.claims.length, 'claims, relationship', JSON.stringify(ent.profile.relationship));

const changed = await call('whats_changed', { since_days: 7 });
console.log('whats_changed:', changed.total, 'changes; first impact', changed.changes[0].impact);

const wrote = await call('write_finding', { tool: 'ci', text: 'Smoke test finding about Paystream pricing.', entities: ['paystream'], excerpt: 'test' });
console.log('write_finding:', wrote);
const after = await call('search_claims', { query: 'smoke test' });
console.log('finding searchable:', after.total === 1);

await client.close();
