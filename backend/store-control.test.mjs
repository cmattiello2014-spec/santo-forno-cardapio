import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,createHmac} from 'node:crypto';
import {effectiveStatus,setStoreMode,getStoreStatus,checkStaleDelivery} from './store-control.mjs';
import worker from './worker.mjs';

function fixture(){const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));const make=(sql,v=[])=>({first:async()=>db.prepare(sql).get(...v),all:async()=>({results:db.prepare(sql).all(...v)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...v).changes)}})});const DB={prepare(sql){return{...make(sql),bind(...v){return make(sql,v)}}},batch:async list=>Promise.all(list.map(s=>s.run()))};return {db,env:{DB,TEST_MODE:'false',ALLOWED_ORIGIN:'https://example.test',PIN_PEPPER:'test-only'}}}
test('manual controls override schedule and persist, automatic restores schedule',async()=>{const {db,env}=fixture(),date=new Date('2026-12-11T15:00:00Z');assert.equal((await getStoreStatus(env,date)).open,false);assert.equal((await setStoreMode(env,'open',date)).open,true);assert.equal((await getStoreStatus(env,new Date('2026-12-12T15:00:00Z'))).open,true);assert.equal((await setStoreMode(env,'closed',date)).open,false);assert.equal((await getStoreStatus(env,new Date('2026-12-11T22:00:00Z'))).open,false);assert.equal((await setStoreMode(env,'auto',new Date('2026-12-11T22:00:00Z'))).open,true);assert.equal((await getStoreStatus(env,date)).mode,'auto');db.close()});
test('protected controls block orders and existing waiter account remains usable',async()=>{const {db,env}=fixture();const token='ab'.repeat(32),salt='test-salt',pin='123456',hash=s=>createHash('sha256').update(s).digest('hex'),pinHash=(v,s)=>createHmac('sha256',env.PIN_PEPPER).update(s+':'+v).digest('hex');
db.prepare('INSERT INTO admin_account VALUES(1,?,?,?,0)').run('owner@example.test',salt,pinHash(pin,salt));db.prepare('INSERT INTO admin_sessions VALUES(?,?)').run(hash(token),Math.floor(Date.now()/1000)+3600);
db.prepare('INSERT INTO waiter_accounts VALUES(?,?,?,?,?,?)').run('0123456789abcdef','Garçom Antigo','garcom antigo',salt,pinHash('legacy123',salt),new Date().toISOString());
const req=async(path,{method='GET',body,auth=false}={})=>{const headers={'CF-Connecting-IP':'192.0.2.1'};if(auth)headers.Authorization='Bearer '+token;if(body)headers['Content-Type']='application/json';const result=await worker.fetch(new Request('https://example.test'+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);return {status:result.status,data:await result.json()}};
assert.equal((await req('/api/admin/store',{method:'PUT',body:{mode:'closed'}})).status,401);
assert.equal((await req('/api/admin/store',{method:'PUT',auth:true,body:{mode:'closed'}})).data.open,false);
assert.equal((await req('/api/store/status')).data.open,false);
assert.equal((await req('/api/orders',{method:'POST',body:{}})).status,409);
assert.equal((await req('/api/admin/store',{method:'PUT',auth:true,body:{mode:'open'}})).data.open,true);
assert.equal((await req('/api/admin/waiters',{auth:true})).data.waiters.length,1);
assert.equal((await req('/api/admin/waiters',{method:'POST',auth:true,body:{name:'Garçom Novo',pin:'654321'}})).status,201);
assert.equal((await req('/api/admin/waiters',{auth:true})).data.waiters.length,2);
assert.equal((await req('/api/waiter/login',{method:'POST',body:{name:'Garçom Antigo',pin:'legacy123'}})).status,200);
assert.equal((await req('/api/waiter/login',{method:'POST',body:{name:'Garçom Novo',pin:'654321'}})).status,200);
db.close()});
