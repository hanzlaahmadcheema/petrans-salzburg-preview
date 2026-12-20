const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const root=path.join(__dirname,'..'),publicDir=path.join(root,'public');

test('committed utility CSS matches a clean local build',()=>{
  const output=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'petrans-css-')),'tailwind.css');
  execFileSync(process.execPath,[require.resolve('tailwindcss/lib/cli.js'),'-c','tailwind.config.js','-i','styles/tailwind.css','-o',output,'--minify'],
    {cwd:root,stdio:'pipe',timeout:20000});
  assert.deepEqual(fs.readFileSync(output),fs.readFileSync(path.join(publicDir,'tailwind.css')),
    'Run npm run build:css after changing template or script utility classes.');
});

test('HTML uses static utility CSS and defers decorative icons; confirmation is hidden before initialization',()=>{
  let converted=0;
  function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())walk(file);
    else if(file.endsWith('.html')){
      const html=fs.readFileSync(file,'utf8');
      assert.ok(!/cdn\.tailwindcss\.com|tailwind\.config\s*=/.test(html),file);
      for(const script of html.matchAll(/<script\b[^>]*src="https:\/\/code\.iconify\.design[^>]*>/g))assert.match(script[0],/\bdefer\b/,file);
      if(html.includes('href="/tailwind.css"'))converted++;
    }
  }}
  walk(publicDir);assert.equal(converted,38);
  for(const language of ['','de/']){
    const html=fs.readFileSync(path.join(publicDir,language,'booking.html'),'utf8');
    for(const step of [2,3,4])assert.match(html,new RegExp('id="step-pane-'+step+'" hidden'));
    assert.match(html,/id="conf-payment-row" hidden/);assert.match(html,/id="sum-flight-row" hidden/);
    assert.match(html,/id="conf-payment-badge"[^>]*>—<\/span>/);
    assert.match(html,/\[hidden\]\s*\{\s*display:\s*none\s*!important/);
    const vehicleStep=html.slice(html.indexOf('id="step-pane-2"'),html.indexOf('id="step-pane-3"'));
    const vehicleImages=[...vehicleStep.matchAll(/<img\b[^>]*>/g)];
    assert.equal(vehicleImages.length,5,`${language||'en'} booking must retain all five vehicle images`);
    assert.ok(vehicleImages.every(([image])=>/\bloading="lazy"/.test(image)&&/\bdecoding="async"/.test(image)),`${language||'en'} vehicle images should load only when the vehicle step is approached`);
  }
  for(const language of ['','de/']){
    const home=fs.readFileSync(path.join(publicDir,language,'index.html'),'utf8');
    assert.doesNotMatch(home,/model-viewer(?:\.min)?\.js|<model-viewer\b/,'Home pages must not load the unused model-viewer dependency.');
  }
  const app=fs.readFileSync(path.join(publicDir,'app.js'),'utf8');
  assert.doesNotMatch(app,/Preload all fleet vehicle images|new Image\(\)/,'Homepage startup must not preload every fleet photo.');
  const home=fs.readFileSync(path.join(publicDir,'index.html'),'utf8');
  assert.match(home,/id="fallback-img"[\s\S]{0,250}loading="lazy"/);
});

test('self-hosted fonts retain their source checksums and redistribution licenses',()=>{
  const dir=path.join(publicDir,'fonts'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'SOURCES.json'),'utf8'));
  let fonts=0,licenses=0;
  for(const item of manifest.files){
    const bytes=fs.readFileSync(path.join(dir,item.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);assert.equal(bytes.length,item.bytes);
    if(item.file.endsWith('.woff2')){assert.equal(bytes.subarray(0,4).toString(),'wOF2');fonts++;}
    else {assert.match(bytes.toString(),/SIL OPEN FONT LICENSE/i);licenses++;}
  }
  assert.equal(fonts,11);assert.equal(licenses,4);
  assert.ok(!/https?:/.test(fs.readFileSync(path.join(dir,'fonts.css'),'utf8')));
  assert.ok(!/@import[^;]*https?:/.test(fs.readFileSync(path.join(publicDir,'style.css'),'utf8')));
});

test('large public assets use CDN outputs while HTML and APIs retain Express routing',()=>{
  for(const [dir,prefix] of [[path.join(root,'..'),'website/'],[root,'']]){
    const config=JSON.parse(fs.readFileSync(path.join(dir,'vercel.json'),'utf8'));
    const node=config.builds.find(build=>build.use==='@vercel/node');
    const assets=config.builds.find(build=>build.use==='@vercel/static');
    assert.equal(node.src,prefix+'server.js');
    assert.equal(node.config.excludeFiles,prefix+'public/{images,card,logo,fonts}/**');
    assert.equal(assets.src,node.config.excludeFiles);
    const [cdn,fallback]=config.routes;
    for(const file of ['images/salzburg-hero.jpg','card/petrans_card_design2_complete.pdf','logo/brand.svg','fonts/cinzel.woff2']){
      const route=new RegExp('^'+cdn.src+'$');assert.ok(route.test('/'+file));
      assert.equal(('/'+file).replace(route,cdn.dest),'/'+prefix+'public/'+file);
    }
    for(const url of ['/','/de/booking.html','/api/bookings','/api/stripe/webhook','/vienna-time.js']){
      assert.ok(!new RegExp('^'+cdn.src+'$').test(url));
      assert.equal(fallback.dest,node.src);
    }
    assert.equal(cdn.headers['X-Content-Type-Options'],'nosniff');
  }
});

test('SEO crawler files, localized metadata and verified business data stay aligned',()=>{
  const origin='https://petranstaxisalzburg.com';
  const robots=fs.readFileSync(path.join(publicDir,'robots.txt'),'utf8');
  const llms=fs.readFileSync(path.join(publicDir,'llms.txt'),'utf8');
  const sitemap=fs.readFileSync(path.join(publicDir,'sitemap.xml'),'utf8');
  assert.match(robots,/^Sitemap:\s*https:\/\/petranstaxisalzburg\.com\/sitemap\.xml\s*$/m);
  assert.match(robots,/^User-agent:\s*\*\s*$/m);
  assert.doesNotMatch(robots,/^User-agent:\s*(?:OAI-SearchBot|ChatGPT-User|Claude-SearchBot|PerplexityBot)/m);
  assert.match(llms,/https:\/\/petranstaxisalzburg\.com\/booking\.html/);
  assert.match(llms,/info@petranstaxisalzburg\.com/);
  assert.doesNotMatch(llms,/24\s*\/\s*7|4MATIC|FlightAware|Flightradar24|€\s*\d/i);
  const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.ok(urls.length>0);
  assert.equal(new Set(urls).size,urls.length,'Sitemap URLs should be unique.');
  const titles=new Set(),descriptions=new Set();
  for(const location of urls){
    const url=new URL(location);
    assert.equal(url.origin,origin,location);
    const relative=decodeURIComponent(url.pathname).replace(/^\//,'');
    const file=path.join(publicDir,relative.endsWith('/')?`${relative}index.html`:(relative||'index.html'));
    if(!file.endsWith('.html'))continue;
    assert.ok(fs.existsSync(file),`Sitemap target should exist: ${location}`);
    const html=fs.readFileSync(file,'utf8');
    const title=html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]?.replace(/\s+/g,' ').trim();
    const description=html.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i)?.[0]?.match(/\bcontent=["']([^"']*)["']/i)?.[1]?.replace(/\s+/g,' ').trim();
    const ogUrl=html.match(/<meta\b[^>]*\bproperty=["']og:url["'][^>]*>/i)?.[0]?.match(/\bcontent=["']([^"']+)["']/i)?.[1];
    const ogImage=html.match(/<meta\b[^>]*\bproperty=["']og:image["'][^>]*>/i)?.[0]?.match(/\bcontent=["']([^"']+)["']/i)?.[1];
    assert.ok(title,`${relative} should have a title.`);
    assert.ok(description,`${relative} should have a description.`);
    assert.ok(!titles.has(title),`${relative} title should be unique.`);
    assert.ok(!descriptions.has(description),`${relative} description should be unique.`);
    titles.add(title);descriptions.add(description);
    const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].map(([tag])=>tag).filter(tag=>/\brel=["']canonical["']/i.test(tag));
    const alternates=[...html.matchAll(/<link\b[^>]*\bhreflang=["']([^"']+)["'][^>]*>/gi)].map(match=>match[1]);
    assert.equal(canonical.length,1,`${relative} should have one canonical.`);
    assert.equal(canonical[0].match(/\bhref=["']([^"']+)["']/i)?.[1],location,`${relative} canonical should match the sitemap.`);
    assert.equal(alternates.length,new Set(alternates).size,`${relative} hreflang values should not repeat.`);
    assert.deepEqual([...alternates].sort(),['de','en','x-default'],`${relative} should have one EN, DE and x-default alternate.`);
    assert.equal(ogUrl,location,`${relative} og:url should match canonical.`);
    assert.ok(ogImage,`${relative} should provide an Open Graph image.`);
    assert.equal(new URL(ogImage).origin,origin,`${relative} og:image should use the canonical host.`);
    assert.ok(fs.existsSync(path.join(publicDir,decodeURIComponent(new URL(ogImage).pathname))),`${relative} og:image should resolve locally.`);
  }
  for(const language of ['','de/']){
    const html=fs.readFileSync(path.join(publicDir,language,'index.html'),'utf8');
    assert.match(html,/rel="alternate" type="text\/plain" href="https:\/\/petranstaxisalzburg\.com\/llms\.txt"/);
    assert.match(html,/fetchpriority="high"/);
    assert.match(html,/decoding="async"/);
    for(const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi))assert.doesNotThrow(()=>JSON.parse(match[1]));
    const taxi=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)].map(match=>JSON.parse(match[1])).find(value=>value['@type']==='TaxiService');
    assert.ok(taxi,`${language||'en'} homepage should expose its verified service identity.`);
    assert.equal(taxi.telephone,'+436601640064');
    assert.equal(taxi.email,'info@petranstaxisalzburg.com');
    for(const key of ['openingHoursSpecification','priceRange','hasOfferCatalog','geo'])assert.equal(key in taxi,false,`${language||'en'} schema must not publish unverified ${key}.`);
  }
});

test('public service copy does not claim automatic flight monitoring or all-vehicle free equipment',()=>{
  const files=['index.html','de/index.html','booking.html','de/booking.html','destinations/munich-airport.html','destinations/vienna.html','europe-tours.html','de/europe-tours.html'];
  for(const relative of files){
    const html=fs.readFileSync(path.join(publicDir,relative),'utf8');
    assert.doesNotMatch(html,/real[- ]time flight|flight status live|Flight Monitoring|24\/7 PETRANS Concierge/i,relative);
  }
  const english=fs.readFileSync(path.join(publicDir,'index.html'),'utf8');
  const german=fs.readFileSync(path.join(publicDir,'de/index.html'),'utf8');
  assert.match(english,/Child seats free in vans/i);
  assert.match(german,/Kindersitze in vans kostenlos/i);
  function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())walk(file);
    else if(file.endsWith('.html')){
      const html=fs.readFileSync(file,'utf8');
      assert.doesNotMatch(html,/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?"@type"\s*:\s*"(?:AggregateRating|Review)"[\s\S]*?<\/script\s*>/i,`${file} should not publish unverified review schema.`);
      assert.doesNotMatch(html,/\b(?:rated\s+)?(?:4\.9|5\.0)\s*(?:out of 5|stars?)\b|★{3,}|★★★★★/i,`${file} should not publish unverified rating claims.`);
    }
  }}
  walk(publicDir);
});

test('ignored build step skips docs only, preserves multi-commit code changes and environment redeploys',()=>{
  const {spawnSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'petrans-build-ignore-'));
  const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','--quiet');git('config','user.name','QA Fixture');git('config','user.email','test@example.com');
  fs.mkdirSync(path.join(dir,'website'));fs.writeFileSync(path.join(dir,'website/server.js'),'initial');
  const commit=()=>{git('add','.');git('commit','--quiet','-m','fixture');return git('rev-parse','HEAD');};
  const initial=commit();fs.writeFileSync(path.join(dir,'notes.md'),'docs');const docs=commit();
  const command=JSON.parse(fs.readFileSync(path.join(root,'..','vercel.json'),'utf8')).ignoreCommand;
  assert.ok(command.length<=256,'Vercel ignoreCommand must remain within its 256-character limit.');
  const ignored=(previous,current)=>spawnSync('/bin/sh',['-c',command],{cwd:dir,
    env:{...process.env,VERCEL_GIT_PREVIOUS_SHA:previous,VERCEL_GIT_COMMIT_SHA:current}}).status;
  assert.equal(ignored(initial,docs),0);
  fs.writeFileSync(path.join(dir,'website/server.js'),'changed');commit();
  fs.writeFileSync(path.join(dir,'notes.md'),'later docs');const codeAndDocs=commit();
  assert.equal(ignored(docs,codeAndDocs),1);
  assert.equal(ignored(codeAndDocs,codeAndDocs),1);
  assert.equal(ignored('',codeAndDocs),1);
  assert.equal(ignored(docs,''),1);
  assert.equal(ignored('missing-previous-sha',codeAndDocs),1,
    'Missing prior commits in a shallow Vercel clone must trigger a build instead of failing the ignore check.');
});
