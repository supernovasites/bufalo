import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureTeam,createSession,sessionCookie,sha} from '../functions/_lib/team-auth.js';
import {teamRouter} from '../functions/_lib/retorno-router.js';

for(const role of ['A','C'])test('persistent '+role+' session renews while active and expires on logout',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 const db={prepare(query){const statement=sql.prepare(query);let args=[];return {bind(...values){args=values;return this;},async first(){return statement.get(...args)||null;},async all(){return {results:statement.all(...args)};},async run(){return statement.run(...args);}};},async batch(statements){return Promise.all(statements.map(statement=>statement.run()));}};
 await ensureTeam(db);
 if(role==='C')sql.prepare("INSERT INTO team_users(id,username,name,role,password_hash,salt,active) VALUES('test','test','Pessoa','C','hash','salt',1)").run();
 const url='https://www.bufalogrowler.com.br/painel/api/session',user={role,id:'test'};
 const cookie=await createSession(user,new Request(url),db),name=role==='A'?'admin_session':'retorno_session',table=role==='A'?'live_sessions':'team_sessions';
 assert.match(cookie,/Max-Age=2592000/);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert.match(cookie,/Secure/);
 const value=cookie.split(';')[0],token=value.slice(name.length+1),hash=await sha(token);
 sql.prepare('UPDATE '+table+' SET expires=? WHERE token=?').run(Date.now()+10000,hash);
 const call=(path='/painel/api/session',method='GET')=>teamRouter({request:new Request('https://www.bufalogrowler.com.br'+path,{method,headers:{Cookie:value,Origin:'https://www.bufalogrowler.com.br'}}),env:{LIVE_DB:db}});
 const response=await call();assert.equal((await response.json()).authenticated,true);assert.ok(response.headers.get('Set-Cookie').startsWith(value+';'));
 assert.ok(sql.prepare('SELECT expires FROM '+table+' WHERE token=?').get(hash).expires>Date.now()+29*86400000);
 const logout=await call('/painel/api/logout','POST');assert.match(logout.headers.get('Set-Cookie'),/Max-Age=0/);
 assert.equal((await (await call()).json()).authenticated,false);assert.equal((await call()).headers.get('Set-Cookie'),null);
 assert.match(sessionCookie(name,'',new Request(url)),/Max-Age=0/);
 const newCookie=await createSession(user,new Request(url),db),newHash=await sha(newCookie.split(';')[0].slice(name.length+1));
 sql.prepare('UPDATE '+table+' SET expires=0 WHERE token=?').run(newHash);
 const expired=await teamRouter({request:new Request(url,{headers:{Cookie:newCookie.split(';')[0]}}),env:{LIVE_DB:db}});
 assert.equal((await expired.json()).authenticated,false);assert.equal(expired.headers.get('Set-Cookie'),null);
});
