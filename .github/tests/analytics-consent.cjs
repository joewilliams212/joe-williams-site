const vm=require('node:vm'), assert=require('node:assert/strict');
const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'../../analytics-consent.js'),'utf8');
function run(url='https://joewilliams.nyc/', prior='', signals={}) {
 let store = prior, reloaded=false;
 class El {constructor(tag){this.tag=tag;this.children=[];this.handlers={};}append(...c){this.children.push(...c);}setAttribute(){}addEventListener(n,h){this.handlers[n]=h;}}
 let head=new El('head'),footer=new El('footer');
 const location=new URL(url);location.reload=()=>{reloaded=true;};
 const ctx={URL,navigator:signals, location, localStorage:{getItem:()=>store,setItem:(k,v)=>store=v},document:{querySelector:()=>footer,createElement:t=>new El(t),head,cookie:'',referrer:'https://example.net/private?email=a@b.com'}};
 ctx.window=ctx;vm.runInNewContext(source,ctx);
 const [yes,_,no]=footer.children[0].children[3].children;
 return {ctx,head,yes,no,remembered:()=>store,reloaded:()=>reloaded};
}
let r=run();assert.equal(r.head.children.length,0);r.yes.handlers.click();assert.equal(r.head.children.length,1);assert.equal(r.remembered(),'yes');
let events=Array.from(r.ctx.dataLayer,x=>Array.from(x));assert.equal(events.filter(x=>x[0]==='event').length,1);assert.equal(events.find(x=>x[0]==='event')[2].page_referrer,'https://example.net/');assert.equal(events.find(x=>x[0]==='config')[2].send_page_view,false);assert.equal(events.find(x=>x[0]==='config')[2].allow_google_signals,false);
r.no.handlers.click();assert.equal(r.ctx['ga-disable-G-X7LEBERN30'],true);assert.equal(r.remembered(),'no');assert.equal(r.reloaded(),true);
for(const url of ['https://joewilliams.nyc/?email=x','https://joewilliams.nyc/#r=0123456789abcdef01234567','https://joewilliams.nyc/r/0123456789abcdef01234567/','https://joewilliams.nyc/admin/','https://someoneelse.example/'])assert.equal(run(url,'yes').head.children.length,0,url);
for(const flags of [{globalPrivacyControl:true},{doNotTrack:'1'}])assert.equal(run('https://joewilliams.nyc/','yes',flags).head.children.length,0);
for(const path of ['/','/home/','/inventor/','/author/','/maker/','/panelist/','/presenter/'])assert.equal(run('https://joewilliams.nyc'+path,'yes').head.children.length,1,path);
console.log('Consent, sanitized pageview, withdrawal, 5 exclusions, 2 privacy signals and all 7 public paths passed (mocked DOM, no network)');