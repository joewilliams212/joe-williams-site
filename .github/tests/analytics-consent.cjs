const vm=require('node:vm'), assert=require('node:assert/strict');
const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'../../analytics-consent.js'),'utf8');
function run(url='https://joewilliams.nyc/', prior='', signals={}, failStorage=false) {
 let saved = prior, reloaded=false, requests=[], storageListener;
 class El {constructor(tag){this.tag=tag;this.children=[];this.handlers={};}append(...c){this.children.push(...c);}setAttribute(){}addEventListener(n,h){this.handlers[n]=h;}}
 let head=new El('head'),footer=new El('footer');
 const location=new URL(url);location.reload=()=>{reloaded=true;};
 const ctx={URL,navigator:signals,location,localStorage:{getItem:()=>{if(failStorage)throw Error('blocked');return saved;},setItem:(k,v)=>saved=v},document:{querySelector:()=>footer,createElement:t=>new El(t),head,cookie:'',referrer:'https://example.net/private?email=a@b.com'},
 addEventListener:(name,fn)=>{if(name==='storage')storageListener=fn;},fetch:(url,opts)=>new Promise((resolve,reject)=>requests.push({url,opts,resolve,reject}))};
 ctx.window=ctx;vm.runInNewContext(source,ctx);
 const [yes,_,no]=footer.children[0].children[3].children;
 return {ctx,head,yes,no,requests,remembered:()=>saved,reloaded:()=>reloaded,storageEvent:e=>storageListener(e)};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const trace=(text="loc=US\n",override={})=>({status:200,redirected:false,url:"https://source.joewilliams.nyc/cdn-cgi/trace",headers:{get:()=>"text/plain; charset=UTF-8"},text:async()=>text,...override});
(async()=>{
let r=run();assert.equal(r.head.children.length,0);assert.equal(r.requests.length,1);assert.equal(r.requests[0].url,'https://source.joewilliams.nyc/cdn-cgi/trace');assert.deepEqual(JSON.parse(JSON.stringify(r.requests[0].opts)),{method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
r.requests[0].resolve(trace());await settle();assert.equal(r.head.children.length,1);let events=Array.from(r.ctx.dataLayer,x=>Array.from(x));assert.equal(events.filter(x=>x[0]==='event').length,1);assert.equal(events.find(x=>x[0]==='event')[2].page_referrer,'https://example.net/');assert.equal(events.find(x=>x[0]==='config')[2].send_page_view,false);assert.equal(events.find(x=>x[0]==='config')[2].allow_google_signals,false);r.yes.handlers.click();await settle();assert.equal(r.head.children.length,1);assert.equal(r.requests.length,1);
r.no.handlers.click();assert.equal(r.ctx['ga-disable-G-X7LEBERN30'],true);assert.equal(r.remembered(),'no');assert.equal(r.reloaded(),true);
for(const url of ['https://joewilliams.nyc/?email=x','https://joewilliams.nyc/#r=0123456789abcdef01234567','https://joewilliams.nyc/r/0123456789abcdef01234567/','https://joewilliams.nyc/admin/','https://someoneelse.example/'])assert.equal(run(url,'yes').requests.length,0,url);
for(const flags of [{globalPrivacyControl:true},{doNotTrack:'1'}])assert.equal(run('https://joewilliams.nyc/','yes',flags).requests.length,0);
assert.equal(run('https://joewilliams.nyc/','no').requests.length,0);assert.equal(run('https://joewilliams.nyc/','',{},true).requests.length,0);
for(const path of ['/','/home/','/inventor/','/author/','/maker/','/panelist/','/presenter/']) {let p=run('https://joewilliams.nyc'+path);p.requests[0].resolve(trace());await settle();assert.equal(p.head.children.length,1,path);}
for(const outcome of [trace("loc=CA\n"),trace("loc=US\nloc=CA\n"),trace("loc=US\nloc=garbage\n"),trace("loc=usa\n"),trace("loc=US extra\n"),trace(""),trace("loc=US\n",{status:403}),trace("loc=US\n",{url:"https://other.example/"}),trace("loc=US\n",{redirected:true}),trace("loc=US\n",{headers:{get:()=>"text/html"}})]){let p=run();p.requests[0].resolve(outcome);await settle();assert.equal(p.head.children.length,0);}
let error=run();error.requests[0].reject(Error('network'));await settle();assert.equal(error.head.children.length,0);
let race=run();race.no.handlers.click();race.requests[0].resolve(trace());await settle();assert.equal(race.head.children.length,0);assert.equal(race.remembered(),'no');
race.yes.handlers.click();assert.equal(race.requests.length,2);race.requests[1].resolve(trace());await settle();assert.equal(race.head.children.length,1);
let cross=run();cross.storageEvent({key:'portfolio-analytics-choice-v1',newValue:'no'});cross.requests[0].resolve(trace());await settle();assert.equal(cross.head.children.length,0);
let bodyRace=run();let resolveBody;bodyRace.requests[0].resolve(trace("",{text:()=>new Promise(resolve=>resolveBody=resolve)}));await settle();bodyRace.no.handlers.click();resolveBody("loc=US\n");await settle();assert.equal(bodyRace.head.children.length,0);
console.log('PASS Cloudflare trace US gate; seven public paths; fail-closed status, redirect, network and storage; privacy signals; one event; in-flight and cross-tab opt-out; preference restore; sanitized event.');
})().catch(e=>{console.error(e);process.exitCode=1;});