import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,createHmac} from 'node:crypto';
import worker from './worker.mjs';

test('Finance reports require separate PIN, scoped token and expire/relock',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 const sqlApi={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})}},first:async()=>db.prepare(sql).get(),all:async()=>({results:db.prepare(sql).all()}),run:async()=>({meta:{changes:Number(db.prepare(sql).run().changes)}})}},batch:async statements=>Promise.all(statements.map(s=>s.run()))};
 const secret='test-only',adminPin='123456',financialPin='654321',adminToken='ab'.repeat(32),salt='test-salt';
 const digest=s=>createHash('sha256').update(s).digest('hex');
 db.prepare('INSERT INTO admin_account VALUES(1,?,?,?,0)').run('finance@example.test',salt,createHmac('sha256',secret).update(salt+':'+adminPin).digest('hex'));
 db.prepare('INSERT INTO admin_sessions VALUES(?,?)').run(digest(adminToken),Math.floor(Date.now()/1000)+3600);
 const env={DB:sqlApi,PIN_PEPPER:secret,ALLOWED_ORIGIN:'https://example.test'};
 async function request(path,{method='GET',body,admin=true,finance}={}){const headers={'CF-Connecting-IP':'192.0.2.1'};if(admin)headers.Authorization='Bearer '+adminToken;if(finance)headers['X-Finance-Token']=finance;if(body)headers['Content-Type']='application/json';const res=await worker.fetch(new Request('https://example.test'+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);return {status:res.status,data:await res.json()}}
 const month='/api/admin/monthly-report?month=2026-12',day='/api/admin/daily-report?day=2026-12-04';
 assert.equal((await request(month,{admin:false})).status,401);
 assert.equal((await request(month)).status,403);
 assert.equal((await request(day)).status,403);
 assert.equal((await request('/api/admin/finance/status')).data.configured,false);
 assert.equal((await request('/api/admin/finance/unlock',{method:'POST',body:{pin:financialPin,adminPin:'000000'}})).status,401);
 const unlocked=await request('/api/admin/finance/unlock',{method:'POST',body:{pin:financialPin,adminPin}});
 assert.equal(unlocked.status,200);const token=unlocked.data.token;
 assert.equal((await request('/api/admin/finance/status')).data.configured,true);
 assert.equal((await request(month,{finance:token})).status,200);
 assert.equal((await request(day,{finance:token})).status,200);
 assert.equal((await request('/api/admin/finance/lock',{method:'POST'})).status,200);
 assert.equal((await request(month,{finance:token})).status,403);
 assert.equal((await request('/api/admin/finance/unlock',{method:'POST',body:{pin:adminPin}})).status,403);
 const again=await request('/api/admin/finance/unlock',{method:'POST',body:{pin:financialPin}});
 assert.equal(again.status,200);
 db.prepare('UPDATE finance_sessions SET expires_at=0').run();
 assert.equal((await request(day,{finance:again.data.token})).status,403);
 db.close();
});
