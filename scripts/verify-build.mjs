import {readFile,readdir,stat} from 'node:fs/promises';
import {join,resolve,relative,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist');
const required=['/','/about/','/portal/docs/','/portal/learn/','/portal/tools/','/portal/architecture/','/portal/projects/','/portal/projects/agv-rollout/','/portal/blog/','/portal/search/',...['csharp','wpf','plc','network','architecture','database','csharp-oop','csharp-interface','csharp-generics','csharp-delegate','csharp-event','csharp-linq','design-solid','design-patterns','design-di','csharp-concurrency','design-state-machine','network-osi','network-tcp','network-socket','network-mqtt','network-rest','network-recovery','database-join','database-normalization','database-index','database-transaction','database-dapper','database-repository','database-logging','database-concurrency'].map(x=>'/portal/docs/'+x+'/')];
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]))).flat()}
async function locate(pathname){const local=resolve(root,'.'+decodeURIComponent(pathname));if(local!==root&&!local.startsWith(root+sep))throw Error('Path outside dist');for(const candidate of [local,join(local,'index.html'),local+'.html']){try{if((await stat(candidate)).isFile())return candidate}catch{}}throw Error('Missing route '+pathname)}
for(const route of required)await locate(route);
const pages=(await walk(root)).filter(file=>file.endsWith('.html'));
const errors=[];
for(const route of ['/blog/agent-harness-workflow/','/portal/docs/ai-agent-harness/']){
  const html=await readFile(await locate(route),'utf8');
  if(!/<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}T/.test(html))errors.push(route+' : missing recorded timestamp');
}
for(const route of ['/blog/retrying-without-duplicates/','/portal/docs/network-idempotency/','/blog/tcp-message-framing/','/blog/task-waitasync-timeout/','/blog/composite-index-order/','/blog/linq-deferred-execution/','/blog/string-key-comparison/','/blog/state-transition-tests/']){
  const html=await readFile(await locate(route),'utf8');
  if(!/<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}T/.test(html))errors.push(route+' : missing recorded timestamp');
}
const home=await readFile(await locate('/'),'utf8');
const portfolio=await readFile(await locate('/about/'),'utf8');
await locate('/images/automation-stocker.webp');
await locate('/images/developer-portrait.webp');
if(!portfolio.includes('src="/images/developer-portrait.webp"')||!portfolio.includes('class="profile-contact"'))errors.push('Profile portrait or contact details missing');
if(!home.includes('Meet the developer')||!home.includes('href="/about/"')||!home.includes('src="/images/automation-stocker.webp"'))errors.push('Portfolio CTA or factory art missing');
if(!home.includes('A little better,')||!home.includes('every day.'))errors.push('Pending motto changed unexpectedly');
for(const part of ['하드웨어와 소프트웨어, 사람을 연결하고','설비 자동화 소프트웨어 개발자','오픈에스지','1년차 · 재직 중','자동화사업본부 · 시스템자동화팀 1파트 · 연구원','자동차 생산라인 AGV 구축 및 양산 대응','7개월 이상 소프트웨어 유지보수','일일 생산 목표 100대','Stocker · Lifter 통합 제어 시스템','문제 해결과 성장 방식','개인 프로젝트와 AI 활용','협업과 개발 철학','설비 장애 분석 흐름','AI 활용 개발 방식','설비 연동 협업']){
  if(!portfolio.includes(part))errors.push('Portfolio section missing: '+part);
}
if(!portfolio.includes('Portfolio</a>'))errors.push('Portfolio navigation missing');
const portfolioOrder=["journey","career","experience","skills","approach","collaboration","personal-projects"].map(id=>portfolio.indexOf('id="'+id+'"'));
if(portfolioOrder.some((position,i)=>position<0||(i>0&&position<=portfolioOrder[i-1])))errors.push('Portfolio sections are out of order');
if(portfolio.includes('class="about-snapshot"')||portfolio.includes('AUTOMATION SOFTWARE DEVELOPER</div>'))errors.push('Portfolio hero still duplicates content');
for(const [route,title] of [
  ['/blog/retrying-without-duplicates/','API 재시도 시 중복 요청 방지하기'],
  ['/portal/docs/network-idempotency/','Idempotency Key와 멱등성']
]){
  const html=await readFile(await locate(route),'utf8');
  if(!html.includes(title))errors.push(route+' : revised title missing');
  for(const listing of ['/portal/search/',route.startsWith('/blog/')?'/portal/blog/':'/portal/docs/']){
    const listHtml=await readFile(await locate(listing),'utf8');
    if(!listHtml.includes(title))errors.push(listing+' : revised title missing');
  }
}
const retryArticle=await readFile(await locate('/blog/retrying-without-duplicates/'),'utf8');
if(!retryArticle.includes('id="retry-title-1"')||!retryArticle.includes('id="retry-title-2"'))errors.push('Retry sequence diagrams missing');
if(!home.includes('id="activity"')||!home.includes('GitHub Activity')||!home.includes('https://github.com/EvanHan-dev'))errors.push('Missing account activity section or source');
if(home.includes('data-status="available"')){
  for(const id of ['activity-daily','activity-weekly','activity-cumulative']){
    if(!home.includes('id="'+id+'"'))errors.push('Homepage activity missing '+id);
  }
  const activityDays=[...home.matchAll(/data-detail="\d{4}-\d{2}-\d{2}/g)].length;
  if(activityDays!==365&&activityDays!==366)errors.push('Expected complete calendar year, got '+activityDays);
}else if(!home.includes('data-status="unavailable"')||home.includes('id="activity-daily"')){
  errors.push('Activity must show unavailable, not fabricated zeros');
}

const datedPages=required.filter(route=>route.startsWith('/portal/docs/') && route!=='/portal/docs/').concat(['/portal/projects/agv-rollout/','/blog/designing-for-connection/','/blog/wpf-mvvm/','/blog/from-signals-to-context/']);
for(const route of datedPages){
  const html=await readFile(await locate(route),'utf8');
  if(!/<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})"/.test(html))errors.push(route+' : missing recorded timestamp');
}
for(const route of ['/portal/projects/','/portal/projects/agv-rollout/']){
  const html=await readFile(await locate(route),'utf8');
  if(!/<time\b[^>]*datetime="2026-06"[^>]*>2026\.06<\/time>/.test(html))errors.push(route+' : AGV completion month missing');
}
for(const file of pages.filter(file=>relative(root,file).startsWith(join('portal','docs')+sep) && relative(root,file)!==join('portal','docs','index.html'))){
  const html=await readFile(file,'utf8');
  const tables=[...html.matchAll(/<table(?:\s|>)/g)].length;
  const wrapped=[...html.matchAll(/class="markdown-table-scroll"/g)].length;
  if(tables!==wrapped)errors.push(relative(root,file)+' : expected '+tables+' scrollable tables, got '+wrapped);
  if(!html.includes('class="doc-content"'))errors.push(relative(root,file)+' : shared document content missing');
}
for(const file of pages){const html=await readFile(file,'utf8');for(const [,href] of html.matchAll(/\bhref="([^"]+)"/g)){if(!href.startsWith('/')||href.startsWith('//'))continue;const url=new URL(href,'https://evanhan-dev.github.io');try{const target=await locate(url.pathname);if(url.hash&&target.endsWith('.html')){const anchor=decodeURIComponent(url.hash.slice(1));const body=await readFile(target,'utf8');if(![...body.matchAll(/\bid="([^"]+)"/g)].some(m=>m[1]===anchor))throw Error('Missing anchor '+url.hash)}}catch(e){errors.push(relative(root,file)+' → '+href+' : '+e.message)}}}
assert.equal(errors.length,0,errors.join('\n'));
console.log('Verified '+required.length+' required routes, '+pages.length+' HTML pages and root-relative links.');
