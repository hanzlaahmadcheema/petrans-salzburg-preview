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
  }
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
