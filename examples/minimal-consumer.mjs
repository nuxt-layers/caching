import assert from 'node:assert/strict'
import { composeCaching } from '@nuxt-layers/caching'

const timestamp = Date.now()
const caching = composeCaching({
  declarations: [{ namespace: 'example', owner: 'example', purpose: 'Synthetic display',
    classification: 'public', audience: 'group', keyFields: ['locale'],
    maxTtlMs: 60000, consistency: 'local', validate: value => typeof value === 'string' }],
  region: 'uk',
  resolveCaller: event => event === 'synthetic' ? { tenantId: 'tenant-1', subjectId: 'subject-1', assurance: 'high' } : null,
  decide: (caller, action, resource) => ({ allowed: caller.tenantId === resource.tenantId && resource.groupId === 'group-1', reason: 'synthetic-fixture' }),
  policy: () => ({ allowed: true, revision: 'policy-1', region: 'uk', maxTtlMs: 60000, maxStaleMs: 0 }),
  source: () => ({ version: 'v1', validatedAt: timestamp }),
})
try {
  const key = { namespace: 'example', groupId: 'group-1', inputs: { locale: 'en-GB' } }
  assert.equal((await caching.lookup('synthetic', key)).status, 'miss')
  const fill = await caching.beginFill('synthetic', key)
  assert.equal(fill.status, 'ready')
  assert.equal((await caching.store('synthetic', fill.ticket, { version: 'v1', validatedAt: timestamp }, 'Derived value', 60000)).status, 'stored')
  const hit = await caching.lookup('synthetic', key)
  assert.equal(hit.status, 'hit')
  assert.equal(hit.value, 'Derived value')
  assert.equal((await caching.lookup('anonymous', key)).status, 'rejected')
  assert.equal((await caching.invalidate('synthetic', key)).status, 'completed')
  assert.equal((await caching.lookup('synthetic', key)).status, 'miss')
} finally {
  await caching.close()
}
