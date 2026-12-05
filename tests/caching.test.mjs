import { test } from 'node:test'
import assert from 'node:assert/strict'
import { composeCaching } from '@nuxt-layers/caching'

function fixture(overrides = {}) {
  let time = 100000, version = 'v1', allow = true, region = 'uk', revision = 'p1'
  const declaration = {namespace:'sample',owner:'source',purpose:'Synthetic representation',classification:'public',
    audience:'subject',keyFields:['locale','item'],maxTtlMs:1000,maxStaleMs:500,consistency:'local',validate:v=>typeof v==='string'}
  const c = composeCaching({declarations:[declaration],region:'uk',now:()=>time,
    resolveCaller:e=>e,
    decide:(caller,action,resource)=>({allowed:allow && caller.tenantId===resource.tenantId &&
      (resource.groupId===undefined || resource.groupId==='group'),reason:'fixture'}),
    policy:()=>({allowed:true,revision,region,maxTtlMs:1000,maxStaleMs:500}),
    source:()=>({version,validatedAt:time}),...overrides})
  const caller = {tenantId:'tenant-a',subjectId:'alice',assurance:'high'}
  const key = {namespace:'sample',groupId:'group',inputs:{locale:'en-GB',item:'a'}}
  async function fill(who=caller, request=key, value='example', ttl=1000) {
    const ticket=await c.beginFill(who,request)
    assert.equal(ticket.status,'ready')
    return c.store(who,ticket.ticket,{version,validatedAt:time},value,ttl)
  }
  return {c,caller,key,fill,advance:ms=>{time+=ms},change:v=>{version=v},deny:()=>{allow=false},
    move:r=>{region=r},policy:r=>{revision=r}, evidence:()=>({version,validatedAt:time})}
}

test('scope, key completeness, audience, cloning and live permission', async t=>{
  const f=fixture();t.after(()=>f.c.close())
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
  assert.equal((await f.fill()).status,'stored')
  assert.equal((await f.c.lookup(f.caller,f.key)).value,'example')
  assert.equal((await f.c.lookup({...f.caller,tenantId:'tenant-b'},f.key)).status,'miss')
  assert.equal((await f.c.lookup({...f.caller,subjectId:'bob'},f.key)).status,'miss')
  assert.equal((await f.c.lookup(f.caller,{...f.key,inputs:{item:'a'}})).status,'rejected')
  f.deny()
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'rejected')
})
test('source version and policy revision override TTL',async t=>{
  const f=fixture();t.after(()=>f.c.close())
  await f.fill();f.change('v2')
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
  await f.fill();f.policy('p2')
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
  f.move('eu')
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'rejected')
})
test('source-approved stale is explicitly qualified then discarded',async t=>{
  const f=fixture();t.after(()=>f.c.close())
  await f.fill();f.advance(1100)
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'stale-permitted')
  f.advance(500)
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
})
test('purge fences in-flight and replayed fills, does not erase other tenants',async t=>{
  const f=fixture();t.after(()=>f.c.close())
  const other={...f.caller,tenantId:'tenant-b'}
  await f.fill(other);await f.fill()
  const pending=await f.c.beginFill(f.caller,f.key)
  const receipt=await f.c.purge(f.caller,{namespace:'sample',subjectId:'alice'})
  assert.equal(receipt.status,'completed');assert.equal(receipt.coverage,'local')
  assert.equal(receipt.audit,'unconfirmed')
  assert.equal((await f.c.store(f.caller,pending.ticket,f.evidence(),'old',1000)).status,'superseded')
  assert.equal((await f.c.store(f.caller,pending.ticket,f.evidence(),'old',1000)).status,'rejected')
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
  assert.equal((await f.c.lookup(other,f.key)).status,'hit')
  assert.equal((await f.c.purge(f.caller,{namespace:'sample',subjectId:'alice'})).removed,0)
})
test('expired or oversized fills and unknown declarations do not store',async t=>{
  const f=fixture();t.after(()=>f.c.close())
  assert.equal((await f.fill(f.caller,f.key,'x',1001)).status,'rejected')
  assert.equal((await f.fill(f.caller,f.key,'x'.repeat(70000))).status,'rejected')
  assert.equal((await f.c.lookup(f.caller,{...f.key,namespace:'other'})).status,'rejected')
})
test('provider capacity and authorised aggregate',async t=>{
  const f=fixture({capacity:{maxEntries:1,maxBytes:1024,maxEntryBytes:512}});t.after(()=>f.c.close())
  await f.fill()
  await f.fill(f.caller,{...f.key,inputs:{...f.key.inputs,item:'b'}})
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
  const status=await f.c.describe(f.caller,{namespace:'sample',groupId:'group',subjectId:'alice'})
  assert.equal(status.status,'available');assert.equal(status.entries,1)
  assert.equal(status.counts.evicted,1)
  assert.equal((await f.c.describe(f.caller,{namespace:'sample',groupId:'other',subjectId:'alice'})).status,'rejected')
})
test('unqualified source and unverified distributed guarantees fail closed',async t=>{
  const f=fixture({source:()=>null});t.after(()=>f.c.close())
  assert.equal((await f.fill()).status,'unavailable')
  const d=fixture({declarations:[{namespace:'sample',owner:'source',purpose:'test',classification:'public',audience:'subject',
    keyFields:['locale','item'],maxTtlMs:1000,consistency:'distributed',validate:()=>true}]})
  t.after(()=>d.c.close())
  assert.equal((await d.c.lookup(d.caller,d.key)).reason,'unsupported-consistency')
})
test('audit failure cannot block scoped erasure; receipt is not confirmed',async t=>{
  const f=fixture({audit:()=>{throw Error('sensitive internal failure')}});t.after(()=>f.c.close())
  await f.fill()
  const result=await f.c.purge(f.caller,{namespace:'sample',groupId:'group',subjectId:'alice'})
  assert.equal(result.status,'completed');assert.equal(result.audit,'unconfirmed')
  assert.equal((await f.c.lookup(f.caller,f.key)).status,'miss')
})

test('concurrent fills cannot overwrite a newer entry using an earlier snapshot',async t=>{
  const f=fixture();t.after(()=>f.c.close())
  const old=await f.c.beginFill(f.caller,f.key)
  const recent=await f.c.beginFill(f.caller,f.key)
  assert.equal((await f.c.store(f.caller,recent.ticket,f.evidence(),'new',1000)).status,'stored')
  assert.equal((await f.c.store(f.caller,old.ticket,f.evidence(),'old',1000)).status,'superseded')
  assert.equal((await f.c.lookup(f.caller,f.key)).value,'new')
})
test('uncertain provider invalidation suspends all cached disclosure',async t=>{
  const provider={region:'uk',consistency:'local',snapshot:()=>({generation:'g1'}),
    compareAndStore:()=> 'stored',invalidate:()=>{throw Error('outage')},
    inspect:()=>({entries:0,bytes:0,coverage:'local'}),close:()=>{}}
  const f=fixture({provider});t.after(()=>f.c.close())
  const receipt=await f.c.purge(f.caller,{namespace:'sample',groupId:'group'})
  assert.equal(receipt.status,'uncertain')
  assert.equal((await f.c.lookup(f.caller,f.key)).reason,'invalidation-uncertain')
  assert.equal((await f.c.beginFill(f.caller,f.key)).reason,'invalidation-uncertain')
})
