import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');

const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let path=resolve(root,'.'+pathname);
    if(path!==root&&!path.startsWith(root+sep))throw Error('Outside build');
    if((await stat(path)).isDirectory())path=join(path,'index.html');
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});
    res.end(await readFile(path));
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const routes=['/','/about/','/portal/docs/','/portal/docs/database-join/','/portal/docs/network-socket/','/portal/learn/','/portal/architecture/','/portal/projects/','/portal/projects/agv-rollout/','/portal/tools/','/portal/search/','/portal/blog/','/blog/wpf-mvvm/'];
async function noOverflow(page,route,width){
  const info=await page.evaluate(()=>({actual:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,wide:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+2&&r.width>0&&!e.closest('pre,.markdown-table-scroll,.table-scroll,.join-scroll,.activity-scroll')}).slice(0,5).map(e=>e.tagName+'.'+String(e.className))}));
  assert.ok(info.actual<=info.viewport+1,route+' '+width+'px overflow: '+JSON.stringify(info));
}
async function open(page,route){
  const res=await page.goto(origin+route,{waitUntil:'load'});
  assert.equal(res.status(),200,route);
  await page.waitForFunction(()=>document.querySelector('.portal-header')?.dataset.menuEnhanced==='true');
}
try{
  browser=await chromium.launch({headless:true});
  for(const [width,height] of [[320,700],[390,844],[768,1024],[1024,768],[1440,900]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:width<=768,isMobile:width<=768,reducedMotion:'reduce'});
    // Deterministic offline layout test: system fallback fonts; no third-party network.
    await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const route of routes){
      await open(page,route);
      await noOverflow(page,route,width);
      assert.equal(await page.locator('#portal-nav').isVisible(),width>960,route+' navigation');
    }
    for(const route of ['/blog/retrying-without-duplicates/','/portal/docs/network-idempotency/','/blog/tcp-message-framing/','/blog/task-waitasync-timeout/','/portal/docs/csharp/','/blog/composite-index-order/','/portal/docs/database-index/','/blog/linq-deferred-execution/','/portal/docs/csharp-linq/','/blog/string-key-comparison/','/blog/state-transition-tests/','/portal/docs/design-state-machine/']){
      await open(page,route);
      await noOverflow(page,route,width);
      assert.ok(await page.locator('article time[datetime]').count()>0,route+' content dates');
      await page.locator('#theme-toggle').click();
      await noOverflow(page,route+' dark',width);
      await page.locator('#theme-toggle').click();
    }
    await open(page,'/portal/blog/');
    await page.locator('#blog-tag').selectOption('AI');
    assert.equal(await page.locator('#blog-list a[href="/blog/agent-harness-workflow/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('C#');
    assert.equal(await page.locator('#blog-list a[href="/blog/agent-harness-workflow/"]').isVisible(),false);
    for(const route of ['/blog/agent-harness-workflow/','/portal/docs/ai-agent-harness/']){
      await open(page,route);await noOverflow(page,route,width);
      assert.ok(await page.locator('article time[datetime]').count()>0);
      await page.locator('#theme-toggle').click();await noOverflow(page,route+' dark',width);
      await page.locator('#theme-toggle').click();
    }
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('하네스');
    for(const href of ['/blog/agent-harness-workflow/','/portal/docs/ai-agent-harness/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' harness search');
    }
    for(const file of ['port_parser.py','test_port_parser.py','reference.py','TASK.md','AGENTS.md']){
      assert.equal((await page.request.get(origin+'/examples/harness-lab/'+file)).status(),200);
    }
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-6 a[href="/portal/docs/ai-agent-harness/"]').count(),1);
    await open(page,'/portal/blog/');
    await page.locator('#blog-tag').selectOption('Architecture');
    assert.equal(await page.locator('#blog-list a[href="/blog/state-transition-tests/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('C#');
    assert.equal(await page.locator('#blog-list a[href="/blog/state-transition-tests/"]').isVisible(),false);
    assert.equal(await page.locator('#blog-list a[href="/blog/string-key-comparison/"]').isVisible(),true);
    assert.equal(await page.locator('#blog-list a[href="/blog/linq-deferred-execution/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('SQL');
    assert.equal(await page.locator('#blog-list a[href="/blog/string-key-comparison/"]').isVisible(),false);
    assert.equal(await page.locator('#blog-list a[href="/blog/linq-deferred-execution/"]').isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('25');
    for(const href of ['/blog/state-transition-tests/','/portal/docs/design-state-machine/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' transition search');
    }
    const transitionSource=await page.request.get(origin+'/examples/job_transitions.cs');
    assert.equal(transitionSource.status(),200);
    assert.match(await transitionSource.text(),/All 25 state-event pairs/);
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-3 a[href="/portal/docs/design-state-machine/"]').count(),1);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('OrdinalIgnoreCase');
    for(const href of ['/blog/string-key-comparison/','/portal/docs/csharp-linq/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' comparer search');
    }
    const keySource=await page.request.get(origin+'/examples/string_keys.cs');
    assert.equal(keySource.status(),200);
    assert.match(await keySource.text(),/OrdinalIgnoreCase lookup survives culture changes/);
    await page.locator('#search-query').fill('ToList');
    for(const href of ['/blog/linq-deferred-execution/','/portal/docs/csharp-linq/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' ToList search');
    }
    const linqSource=await page.request.get(origin+'/examples/linq_materialization.cs');
    assert.equal(linqSource.status(),200);
    assert.match(await linqSource.text(),/ToList fixes membership/);
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-0 a[href="/portal/docs/csharp-linq/"]').count(),1);
    await open(page,'/portal/blog/');
    await page.locator('#blog-tag').selectOption('SQL');
    assert.equal(await page.locator('#blog-list a[href="/blog/composite-index-order/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('Network');
    assert.equal(await page.locator('#blog-list a[href="/blog/composite-index-order/"]').isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('복합 인덱스');
    for(const href of ['/blog/composite-index-order/','/portal/docs/database-index/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' index search');
    }
    const indexSource=await page.request.get(origin+'/examples/composite_index.py');
    assert.equal(indexSource.status(),200);
    assert.match(await indexSource.text(),/def run_case\(/);
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-5 a[href="/portal/docs/database-index/"]').count(),1);
    await open(page,'/portal/blog/');
    await page.locator('#blog-tag').selectOption('C#');
    assert.equal(await page.locator('#blog-list a[href="/blog/task-waitasync-timeout/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('Network');
    assert.equal(await page.locator('#blog-list a[href="/blog/task-waitasync-timeout/"]').isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('WaitAsync');
    for(const href of ['/blog/task-waitasync-timeout/','/portal/docs/csharp/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' WaitAsync search');
    }
    const waitSource=await page.request.get(origin+'/examples/task_waitasync.cs');
    assert.equal(waitSource.status(),200);
    assert.match(await waitSource.text(),/PASS \{checks.length\} checks/i);
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-0 a[href="/portal/docs/csharp/"]').count(),1);
    await open(page,'/portal/blog/');
    await page.locator('#blog-tag').selectOption('Network');
    assert.equal(await page.locator('#blog-list a[href="/blog/tcp-message-framing/"]').isVisible(),true);
    await page.locator('#blog-tag').selectOption('WPF');
    assert.equal(await page.locator('#blog-list a[href="/blog/tcp-message-framing/"]').isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('EOF');
    for(const href of ['/blog/tcp-message-framing/','/portal/docs/network-socket/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' EOF search');
    }
    const framingSource=await page.request.get(origin+'/examples/tcp_framing.py');
    assert.equal(framingSource.status(),200);
    assert.match(await framingSource.text(),/def read_frame\(/);
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-4 a[href="/portal/docs/network-socket/"]').count(),1);
    await open(page,'/portal/blog/');
    assert.match(await page.locator('#blog-list a[href="/blog/retrying-without-duplicates/"] h3').textContent(),/API 재시도 시 중복 요청 방지하기/);
    await open(page,'/portal/docs/network-idempotency/');
    const example=await page.request.get(origin+'/examples/idempotency_sqlite.py');
    assert.equal(example.status(),200,'downloadable Python example');
    assert.match(await example.text(),/def register_job\(/);
    if(width<=390){
      const code=page.locator('.doc-content pre.astro-code').first();
      assert.ok(await code.evaluate(el=>el.scrollWidth>el.clientWidth),'mobile code must scroll locally');
    }
    await open(page,'/portal/blog/');
    for(const [tag,href] of [['Network','/blog/retrying-without-duplicates/'],['Network','/blog/designing-for-connection/'],['WPF','/blog/wpf-mvvm/'],['PLC','/blog/from-signals-to-context/']]){
      await page.locator('#blog-tag').selectOption(tag);
      assert.equal(await page.locator('#blog-list a[href="'+href+'"]').isVisible(),true,href+' tag');
    }
    await page.locator('#blog-tag').selectOption('WPF');
    assert.equal(await page.locator('#blog-list a[href="/blog/retrying-without-duplicates/"]').isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('멱등성');
    for(const href of ['/blog/retrying-without-duplicates/','/portal/docs/network-idempotency/']){
      assert.equal(await page.locator('#search-results a[href="'+href+'"]').isVisible(),true,href+' search');
    }
    await open(page,'/portal/learn/');
    assert.equal(await page.locator('#path-4 a[href="/portal/docs/network-idempotency/"]').count(),1);
    await open(page,'/');
    const profileCta=page.locator('.identity-about');
    const secondaryCta=page.locator('.identity-hero .portal-actions a').first();
    assert.equal(await profileCta.getAttribute('href'),'/about/');
    const profileBounds=await profileCta.boundingBox(), secondaryBounds=await secondaryCta.boundingBox();
    assert.ok(profileBounds&&secondaryBounds&&profileBounds.height>secondaryBounds.height,'primary developer CTA emphasis');
    assert.ok(await page.locator('.factory-image').evaluate(img=>img.complete&&img.naturalWidth>0),'home factory image must load');
    await profileCta.click();await page.waitForURL('**/about/');
    assert.equal(await page.locator('a.portfolio-link').getAttribute('aria-current'),'page');
    assert.ok(await page.locator('#experience').isVisible(),'portfolio experience');
    assert.ok(await page.locator('.profile-portrait').evaluate(img=>img.complete&&img.naturalWidth>0),'profile portrait must load');
    assert.equal(await page.locator('.profile-contact time[datetime]').count(),1,'profile birth date');
    assert.equal(await page.locator('.profile-contact a[href^="tel:"]').count(),1,'phone link');
    assert.equal(await page.locator('.profile-contact a[href^="mailto:"]').count(),1,'email link');
    await noOverflow(page,'profile portrait and contact',width);
    const profileLayout = await page.locator('#profile').evaluate(hero => {
      const bounds = s => hero.querySelector(s).getBoundingClientRect();
      const identity=bounds('.profile-identity'), picture=bounds('.profile-portrait'), actions=bounds('.portal-actions'), contact=bounds('.profile-contact');
      const contacts=Array.from(hero.querySelectorAll('.profile-contact > div'),el=>el.getBoundingClientRect());
      return {pictureOnRight:picture.left>=identity.right-1, contactBelow:contact.top>=Math.max(picture.bottom,actions.bottom)-1, contactStacked:contacts[1].top>contacts[0].top+10, buttonsBelowIdentity:actions.top>identity.bottom};
    });
    assert.ok(profileLayout.pictureOnRight,'portrait should align to right of identity');
    assert.ok(profileLayout.contactBelow&&profileLayout.buttonsBelowIdentity,'profile actions and contact must be grouped below identity');
    assert.equal(profileLayout.contactStacked,width<=560,'contact details must adapt to screen width');

    assert.match(await page.locator('#career').textContent(),/오픈에스지.*1년차/s);
    assert.match(await page.locator('#career').textContent(),/자동화사업본부.*시스템자동화팀 1파트.*연구원/s);
    for(const selector of ['#approach','#personal-projects','#collaboration']){
      const region=page.locator(selector);
      assert.equal(await region.locator('.exhibit').count(),1,selector+' visual example');
      const title=await region.locator('h2').boundingBox(),body=await region.locator('.section-main').boundingBox();
      assert.ok(title&&body,selector+' layout');
      if(width>900)assert.ok(Math.abs(title.y-body.y)<2&&title.x+title.width<=body.x,selector+' heading beside body');
      else assert.ok(title.y+title.height<=body.y,selector+' mobile heading above body');
      if(width>=1120)assert.ok(await region.locator('h2').evaluate(el=>el.getBoundingClientRect().height<=parseFloat(getComputedStyle(el).lineHeight)+2),selector+' heading stays on one line');
    }
    const diagnosis=page.locator('[data-diagnosis]');
    for(const [index,expected] of [[1,'원인 추적'],[2,'수정·재현'],[3,'재발 검증'],[0,'현상 확인']]){
      const button=diagnosis.locator('button[data-step="'+index+'"]');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await diagnosis.locator('button[aria-pressed=true]').count(),1);
      assert.equal(await diagnosis.locator('#diagnosis-title').textContent(),expected);
    }
    await noOverflow(page,'portfolio diagrams',width);
    await page.locator('#theme-toggle').click();await noOverflow(page,'dark portfolio',width);await page.locator('#theme-toggle').click();
    await open(page,'/');
    const toggle=page.locator('#mobile-menu-toggle');
    if(width<=960){
      assert.equal(await toggle.isVisible(),true);
      await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      assert.equal(await page.locator('#portal-nav').isVisible(),true);
      await noOverflow(page,'/ menu open',width);
      await page.keyboard.press('Escape');assert.equal(await page.locator('#portal-nav').isVisible(),false);
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      await toggle.click();await page.locator('#portal-nav a[href="/portal/docs/"]').click();
      await page.waitForURL('**/portal/docs/');await page.waitForFunction(()=>document.querySelector('.portal-header')?.dataset.menuEnhanced==='true');
      assert.equal(await page.locator('#portal-nav').isVisible(),false);
    }else assert.equal(await toggle.isVisible(),false);
    await open(page,'/portal/docs/database-join/');
    assert.equal(await page.locator('#doc-library-menu').evaluate(el=>el.open),width>900);
    assert.equal(await page.locator('#doc-contents-menu').evaluate(el=>el.open),width>1240);
    if(width<=900){
      await page.locator('#doc-library-menu summary').click();
      assert.equal(await page.locator('#doc-library-menu').evaluate(el=>el.open),true);
      await noOverflow(page,'docs library open',width);
    }
    const table=page.locator('.markdown-table-scroll').first();
    assert.equal(await table.count(),1);
    if(width<=390)assert.ok(await table.evaluate(el=>el.scrollWidth>el.clientWidth),'mobile table must scroll locally');
    await open(page,'/portal/tools/');
    await page.locator('#hex-value').fill('16');
    assert.match(await page.locator('#hex-result').textContent(),/0x10/i);
    await page.locator('#bits button').first().click();
    assert.equal(await page.locator('#bits button').first().getAttribute('aria-pressed'),'true');
    await page.locator('#pio-next').click();assert.match(await page.locator('#pio-result').textContent(),/REQUEST/);
    await page.locator('input[name="join-type"][value="FULL OUTER"]').check();
    assert.equal(await page.locator('#join-count').textContent(),'4 rows');
    await page.locator('#join-duplicate').check();assert.equal(await page.locator('#join-count').textContent(),'5 rows');
    await noOverflow(page,'tools after interaction',width);
    await open(page,'/portal/projects/agv-rollout/');
    await page.locator('#mission-occupied').check();
    assert.notEqual(await page.locator('#mission-state').textContent(),'COMPLETE');
    const term=page.locator('[data-term-button]').first();
    await term.click();
    const tip=page.locator('[role="tooltip"]:visible').first();
    assert.equal(await tip.isVisible(),true);
    const bounds=await tip.boundingBox();
    assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,'tooltip within viewport');
    await page.keyboard.press('Escape');
    assert.equal(await tip.isVisible(),false);
    await open(page,'/portal/search/');
    await page.locator('#search-query').fill('SQL JOIN');
    assert.ok(await page.locator('#search-results [data-entry]:visible').count()>0);
    await page.locator('#search-query').fill('zzzz_no_match_123456');
    assert.equal(await page.locator('#search-empty').isVisible(),true);
    await open(page,'/');
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await noOverflow(page,'dark home',width);
    if(await page.locator('#activity').getAttribute('data-status')==='available'){
      await page.locator('.activity-controls label').nth(1).click();
      assert.equal(await page.locator('#activity-weekly').isVisible(),true);
      assert.equal(await page.locator('#activity-daily').isVisible(),false);
      await page.locator('.activity-controls label').nth(2).click();
      assert.equal(await page.locator('#activity-cumulative').isVisible(),true);
      await noOverflow(page,'activity',width);
    }
    assert.deepEqual(errors,[],width+'px page errors');
    console.log('PASS '+width+'x'+height+' | '+routes.length+' routes + interactions');
    await context.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#portal-nav').isVisible(),true,'no-script navigation fallback');
  await page.close();
  console.log('PASS no-script navigation fallback');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
