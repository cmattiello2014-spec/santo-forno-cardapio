import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {closeTableSql,openTableSql} from './table-close.mjs';
import worker from './worker.mjs';

test('table close is atomic, preserves prior payment and excludes cancelled and closed orders',()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('./migrations/0002_waiters.sql',import.meta.url),'utf8'));
 function add(id,table,status,paid=0,version=1,unpriced=0,payment='pending'){
  db.prepare("INSERT INTO orders(id,request_id,created_at,day,origin,mode,customer,table_number,items_json,payment,status,paid,unpriced,version) VALUES(?,?,?,?,'local','table','Cliente',?,'[]',?,?,?,?,?)").run(id,id,'2026-12-04T12:00:00Z','2026-12-04',table,payment,status,paid,unpriced,version);
 }
 add('A','Mesa 01','preparing');add('B','1','ready',1,1,0,'pix');add('C','Mesa 1','completed');add('D','Mesa 1','cancelled');add('E','Mesa 1','completed',1,1,0,'cash');add('F','Mesa 2','ready');
 const expected=[{id:'A',version:1},{id:'B',version:1},{id:'C',version:1}];
 assert.deepEqual(db.prepare(openTableSql).all('2026-12-04','1').map(o=>o.id).sort(),['A','B','C']);
 const close=entries=>Number(db.prepare(closeTableSql).run('2026-12-04','1',JSON.stringify(entries),entries.length,'card').changes);
 assert.equal(close(expected.slice(0,2)),0,'missing order');
 assert.equal(close(expected.map(x=>({...x,version:2}))),0,'version conflict');
 add('G','Mesa 1','new');assert.equal(close([...expected,{id:'G',version:1}]),0,'new order not confirmed');
 db.prepare("UPDATE orders SET status='ready',unpriced=1 WHERE id='G'").run();assert.equal(close([...expected,{id:'G',version:1}]),0,'unpriced order');
 db.prepare("UPDATE orders SET unpriced=0 WHERE id='G'").run();assert.equal(close(expected),0,'newly arrived order not in snapshot');
 assert.equal(close([...expected,{id:'G',version:1}]),4);
 assert.deepEqual(db.prepare("SELECT status,payment,paid FROM orders WHERE id='A'").get(),Object.assign(Object.create(null),{status:'completed',payment:'card',paid:1}));
 assert.equal(db.prepare("SELECT payment FROM orders WHERE id='B'").get().payment,'pix');
 assert.equal(db.prepare("SELECT status FROM orders WHERE id='D'").get().status,'cancelled');
 assert.equal(db.prepare("SELECT status FROM orders WHERE id='F'").get().status,'ready');
 assert.equal(close([...expected,{id:'G',version:1}]),0,'cannot close twice');
 add('H','Mesa 1','ready');assert.equal(close([{id:'H',version:1}]),1,'later table use forms new account');
 db.close();
});

test('pickup order requires no address or table and uses selected payment',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('./migrations/0002_waiters.sql',import.meta.url),'utf8'));
 const D1={prepare(sql){return {bind(...v){return {first:async()=>db.prepare(sql).get(...v),all:async()=>({results:db.prepare(sql).all(...v)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...v).changes)}})}},first:async()=>db.prepare(sql).get()}}};
 const env={DB:D1,TEST_MODE:'true',ALLOWED_ORIGIN:'https://example.test'};
 const request=body=>worker.fetch(new Request('https://example.test/api/orders',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({...body,requestId:crypto.randomUUID(),trackingToken:'ab'.repeat(32),customerPhone:'41999999999',items:[{id:'bebida-coca-2l',qty:1}],customer:'Cliente teste'})}),env);
 const pickup=await request({mode:'pickup',payment:'cash'});assert.equal(pickup.status,201);const created=await pickup.json();const tracked=await worker.fetch(new Request('https://example.test/api/orders/'+created.id+'/tracking?token='+('ab'.repeat(32)),{headers:{'CF-Connecting-IP':'192.0.2.2'}}),env);assert.equal(tracked.status,200);assert.equal((await tracked.json()).status,'new');
 const row=db.prepare("SELECT mode,payment,address,table_number FROM orders").get();
 assert.equal(row.mode,'pickup');assert.equal(row.payment,'cash');assert.equal(row.address,'');assert.equal(row.table_number,'');
 assert.equal((await request({mode:'table',payment:'pending'})).status,400);
 assert.equal((await request({mode:'delivery',payment:'cash'})).status,400);
 db.close();
});
