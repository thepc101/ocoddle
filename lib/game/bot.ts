import type { Challenge, Player, SubmissionFiles } from "@/lib/types";

// The simulated opponent. Until realtime PvP is wired (Supabase), ranked/casual
// matches are played against a bot. Its build is TAILORED to the prompt (a real
// calculator for a calculator prompt, etc.) and its polish scales with rating,
// so higher queues feel genuinely harder to beat.

const BOT_NAMES = [
  "ByteWraith", "CSSorcerer", "PixelGoblin", "VoidRenderer", "FluxKnight",
  "NeonNomad", "GridReaper", "AsyncAce", "VaporViper", "QuantumQuill",
  "MogLordXion", "404Wizard", "HyperStack", "GlitchPrince", "RiceFarmer",
];
const BOT_AVATARS = ["🤖", "👾", "🦾", "🛸", "⚡️", "🔮", "🎮", "🧪", "🌀", "🦿", "😼", "🥷", "👹", "🦅", "🐉"];

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function seedFrom(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Build an opponent player near the given trophy target. */
export function makeBot(trophyTarget: number, seed: string): Player {
  const s = seedFrom(seed);
  const jitter = (s % 120) - 60;
  const trophies = Math.max(0, Math.round(trophyTarget + jitter));
  return {
    id: `bot_${s.toString(36)}`,
    username: pick(BOT_NAMES, s),
    avatar: pick(BOT_AVATARS, s >> 3),
    trophies,
    wins: 40 + (s % 320),
    losses: 30 + ((s >> 4) % 220),
    streak: s % 6,
    isBot: true,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

type Generator = (c: Challenge, q: number, hue: number) => SubmissionFiles;

// Shared base styles every bot build gets (dark, modern, centered).
function shell(hue: number, inner: string, css: string, js: string): SubmissionFiles {
  return {
    html: `<main class="wrap">${inner}</main>`,
    css: `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:ui-sans-serif,system-ui,sans-serif;color:#f4f4fb;background:radial-gradient(circle at 30% 0%,hsl(${hue} 55% 16%),#08080f 70%);overflow:hidden}.wrap{width:min(360px,92vw)}\n${css}`,
    js,
  };
}

// ---------------------------------------------------------------------------
// Prompt-specific generators
// ---------------------------------------------------------------------------

const calculator: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="calc">
      <div class="screen" id="scr">0</div>
      <div class="keys">${["C","±","%","÷","7","8","9","×","4","5","6","−","1","2","3","+","0",".","="]
        .map((k) => `<button class="k${"=÷×−+".includes(k) ? " op" : ""}${k === "0" ? " zero" : ""}">${k}</button>`)
        .join("")}</div>
    </div>`,
    `.calc{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:18px;backdrop-filter:blur(14px);box-shadow:0 24px 60px rgba(0,0,0,.5)}
.screen{text-align:right;font-size:46px;font-weight:300;padding:18px 12px;min-height:84px;overflow:hidden}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.k{border:0;border-radius:16px;padding:18px 0;font-size:20px;font-weight:600;cursor:pointer;color:#fff;background:rgba(255,255,255,.08);transition:transform .08s,filter .2s}
.k:active{transform:scale(.92)}.k.op{background:hsl(${hue + 30} 90% 58%);color:#0a0a12}.k.zero{grid-column:span 2}`,
    `let cur="0",prev=null,op=null,fresh=false;const scr=document.getElementById('scr');
const show=()=>scr.textContent=cur.length>9?(+cur).toPrecision(7):cur;
const calc=(a,b,o)=>({'+':a+b,'−':a-b,'×':a*b,'÷':b?a/b:0})[o];
document.querySelectorAll('.k').forEach(b=>b.addEventListener('click',()=>{const k=b.textContent;
if(k>='0'&&k<='9'){cur=fresh||cur==='0'?k:cur+k;fresh=false}
else if(k==='.'){if(!cur.includes('.'))cur+='.'}
else if(k==='C'){cur='0';prev=null;op=null}
else if(k==='±'){cur=String(-parseFloat(cur))}
else if(k==='%'){cur=String(parseFloat(cur)/100)}
else if(k==='='){if(op!=null&&prev!=null){cur=String(+calc(prev,parseFloat(cur),op).toFixed(6));op=null;prev=null;fresh=true}}
else{prev=parseFloat(cur);op=k;fresh=true}show()}));show();`,
  );

const weather: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="card">
      <div class="top"><div><div class="city" id="city">Neo Tokyo</div><div class="cond" id="cond">Clear skies</div></div><div class="ico" id="ico">☀️</div></div>
      <div class="temp" id="temp">24°</div>
      <div class="row" id="row"></div>
      <button class="re" id="re">↻ Refresh</button>
    </div>`,
    `.card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:24px;backdrop-filter:blur(14px)}
.top{display:flex;justify-content:space-between;align-items:center}.city{font-size:22px;font-weight:700}.cond{opacity:.6;font-size:13px}.ico{font-size:46px}
.temp{font-size:72px;font-weight:200;margin:6px 0 14px}
.row{display:flex;gap:8px}.day{flex:1;background:rgba(0,0,0,.25);border-radius:14px;padding:10px 0;text-align:center;font-size:12px}.day b{display:block;font-size:16px;margin-top:4px}
.re{margin-top:16px;width:100%;border:0;border-radius:14px;padding:12px;font-weight:700;cursor:pointer;color:#0a0a12;background:hsl(${hue + 30} 90% 60%)}`,
    `const C=['☀️','⛅','🌧️','⛈️','❄️'],T=['Clear skies','Partly cloudy','Light rain','Storms','Snow'],D=['Mon','Tue','Wed','Thu','Fri'];
const r=n=>Math.floor(Math.random()*n);
function render(){const i=r(5);document.getElementById('ico').textContent=C[i];document.getElementById('cond').textContent=T[i];
document.getElementById('temp').textContent=(14+r(20))+'°';
document.getElementById('row').innerHTML=D.map(d=>'<div class=day>'+d+'<b>'+C[r(5)]+'</b>'+(12+r(18))+'°</div>').join('')}
document.getElementById('re').addEventListener('click',render);render();`,
  );

const timer: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="card">
      <svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="54" class="bg"/><circle cx="60" cy="60" r="54" class="fg" id="fg"/></svg>
      <div class="time" id="t">25:00</div>
      <div class="lbl">Focus session</div>
      <div class="btns"><button id="go" class="p">Start</button><button id="rs" class="s">Reset</button></div>
    </div>`,
    `.card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:28px;text-align:center;position:relative}
.ring{width:200px;height:200px;transform:rotate(-90deg)}.bg{fill:none;stroke:rgba(255,255,255,.08);stroke-width:8}
.fg{fill:none;stroke:hsl(${hue + 30} 90% 60%);stroke-width:8;stroke-linecap:round;stroke-dasharray:339;stroke-dashoffset:0;transition:stroke-dashoffset 1s linear}
.time{position:absolute;top:96px;left:0;right:0;font-size:40px;font-weight:300}.lbl{opacity:.6;font-size:13px;margin-top:8px}
.btns{display:flex;gap:10px;margin-top:18px}.btns button{flex:1;border:0;border-radius:14px;padding:13px;font-weight:700;cursor:pointer}
.p{background:hsl(${hue + 30} 90% 60%);color:#0a0a12}.s{background:rgba(255,255,255,.1);color:#fff}`,
    `let total=1500,left=1500,run=null;const t=document.getElementById('t'),fg=document.getElementById('fg');
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function draw(){t.textContent=fmt(left);fg.style.strokeDashoffset=339*(1-left/total)}
document.getElementById('go').addEventListener('click',function(){if(run){clearInterval(run);run=null;this.textContent='Start'}else{this.textContent='Pause';run=setInterval(()=>{if(left>0){left--;draw()}else{clearInterval(run);run=null}},1000)}});
document.getElementById('rs').addEventListener('click',()=>{clearInterval(run);run=null;left=total;draw();document.getElementById('go').textContent='Start'});draw();`,
  );

const musicPlayer: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="card">
      <div class="art" id="art">🎧</div>
      <div class="meta"><div class="song">Midnight Protocol</div><div class="artist">VaporViper</div></div>
      <div class="bar"><div class="fill" id="fill"></div></div>
      <div class="ctrls"><button id="prev">⏮</button><button id="play" class="big">▶</button><button id="next">⏭</button></div>
      <div class="eq" id="eq">${Array.from({ length: 16 }).map(() => "<span></span>").join("")}</div>
    </div>`,
    `.card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:24px;text-align:center;width:300px}
.art{width:160px;height:160px;margin:0 auto;border-radius:20px;display:grid;place-items:center;font-size:64px;background:linear-gradient(135deg,hsl(${hue} 70% 40%),hsl(${hue + 50} 80% 55%));box-shadow:0 16px 40px rgba(0,0,0,.4)}
.meta{margin:16px 0}.song{font-weight:700;font-size:18px}.artist{opacity:.6;font-size:13px}
.bar{height:5px;background:rgba(255,255,255,.12);border-radius:5px;overflow:hidden}.fill{height:100%;width:30%;background:hsl(${hue + 30} 90% 60%);transition:width .3s}
.ctrls{display:flex;justify-content:center;align-items:center;gap:18px;margin:16px 0 10px}.ctrls button{border:0;background:none;color:#fff;font-size:24px;cursor:pointer}
.big{width:56px;height:56px;border-radius:50%;background:hsl(${hue + 30} 90% 60%)!important;color:#0a0a12!important;font-size:22px}
.eq{display:flex;gap:3px;justify-content:center;height:34px;align-items:flex-end}.eq span{width:5px;background:hsl(${hue + 30} 90% 60%);border-radius:3px;height:6px;transition:height .12s}`,
    `let playing=false,p=30,tick=null;const fill=document.getElementById('fill'),bars=[...document.querySelectorAll('.eq span')],btn=document.getElementById('play');
function anim(){bars.forEach(b=>b.style.height=(playing?6+Math.random()*28:6)+'px');p=(p+0.6)%100;fill.style.width=p+'%'}
btn.addEventListener('click',()=>{playing=!playing;btn.textContent=playing?'⏸':'▶';if(playing){tick=setInterval(anim,120)}else{clearInterval(tick);anim()}});anim();`,
  );

const pokemonCard: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="poke" id="card">
      <div class="hd"><span class="nm" id="nm">Voltifox</span><span class="hp" id="hp">HP 90</span></div>
      <div class="img" id="img">🦊</div>
      <div class="type" id="type">⚡ Electric</div>
      <div class="move"><b id="mv">Thunder Dash</b><span id="dmg">40</span></div>
      <button id="gen" class="gen">✦ Generate</button>
    </div>`,
    `.poke{width:260px;border-radius:20px;padding:16px;background:linear-gradient(160deg,hsl(${hue} 80% 60%),hsl(${hue + 40} 85% 45%));color:#1a1500;box-shadow:0 20px 50px rgba(0,0,0,.5);border:3px solid rgba(255,255,255,.4)}
.hd{display:flex;justify-content:space-between;font-weight:800}.img{height:120px;margin:10px 0;border-radius:14px;background:rgba(255,255,255,.35);display:grid;place-items:center;font-size:70px}
.type{font-weight:700;font-size:13px}.move{display:flex;justify-content:space-between;background:rgba(255,255,255,.3);border-radius:10px;padding:8px 12px;margin-top:8px;font-weight:700}
.gen{margin-top:12px;width:100%;border:0;border-radius:12px;padding:11px;font-weight:800;cursor:pointer;background:#1a1500;color:hsl(${hue} 90% 70%)}`,
    `const A=['🦊','🐉','🐢','🦅','🐺','🦎','🦈','🐙'],N=['Volti','Pyro','Aqua','Terra','Cryo','Umbra'],S=['fox','dra','tle','wing','maw','don'],T=[['⚡','Electric'],['🔥','Fire'],['💧','Water'],['🌿','Grass'],['🌙','Dark']],M=['Thunder Dash','Ember Fang','Tidal Crush','Vine Whip','Shadow Strike'];
const r=n=>Math.floor(Math.random()*n);
function gen(){document.getElementById('nm').textContent=N[r(6)]+S[r(6)];document.getElementById('hp').textContent='HP '+(50+r(10)*10);
document.getElementById('img').textContent=A[r(8)];const t=T[r(5)];document.getElementById('type').textContent=t[0]+' '+t[1];
document.getElementById('mv').textContent=M[r(5)];document.getElementById('dmg').textContent=(20+r(8)*10)}
document.getElementById('gen').addEventListener('click',gen);`,
  );

const landing: Generator = (c, q, hue) =>
  shell(
    hue,
    `<div class="lp">
      <div class="logo">◆ Nimbus</div>
      <h1>Ship faster than<br><span>physically possible</span></h1>
      <p>The AI-native platform your competitors wish they had. No cap.</p>
      <div class="cta"><button class="prim">Start free</button><button class="sec">Book demo</button></div>
      <div class="logos">⬡ ⬢ ⬣ ◈ ✦</div>
    </div>`,
    `.lp{text-align:center;padding:10px}.logo{font-weight:800;letter-spacing:.05em;margin-bottom:24px}
h1{font-size:34px;line-height:1.05;margin:0 0 12px}h1 span{background:linear-gradient(90deg,hsl(${hue + 20} 90% 65%),hsl(${hue + 60} 90% 65%));-webkit-background-clip:text;background-clip:text;color:transparent}
p{opacity:.65;margin:0 auto 22px;max-width:280px}.cta{display:flex;gap:10px;justify-content:center}
.prim{border:0;border-radius:12px;padding:13px 22px;font-weight:700;cursor:pointer;color:#0a0a12;background:hsl(${hue + 30} 90% 62%)}
.sec{border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:13px 22px;font-weight:700;cursor:pointer;background:none;color:#fff}
.logos{margin-top:30px;font-size:24px;opacity:.4;letter-spacing:.3em}`,
    `document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{b.textContent='✓ '+b.textContent;setTimeout(()=>b.textContent=b.textContent.replace('✓ ',''),900)}));`,
  );

const snake: Generator = (_c, q, hue) =>
  shell(
    hue,
    `<div class="card"><div class="hd"><span>SNAKE</span><span id="sc">0</span></div><canvas id="cv" width="280" height="280"></canvas><div class="hint">Arrow keys / tap to turn</div></div>`,
    `.card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:16px}
.hd{display:flex;justify-content:space-between;font-weight:800;margin-bottom:10px}canvas{border-radius:12px;background:#05050a;display:block}.hint{opacity:.5;font-size:11px;text-align:center;margin-top:8px}`,
    `const cv=document.getElementById('cv'),x=cv.getContext('2d'),G=14,N=20;let s=[{x:10,y:10}],d={x:1,y:0},f={x:5,y:5},sc=0,dead=false;
const acc='hsl(${hue + 30} 90% 60%)';
addEventListener('keydown',e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(m&&!(m[0]===-d.x&&m[1]===-d.y)){d={x:m[0],y:m[1]};e.preventDefault()}});
cv.addEventListener('click',()=>{d={x:-d.y,y:d.x}});
function loop(){if(dead)return;const h={x:(s[0].x+d.x+N)%N,y:(s[0].y+d.y+N)%N};if(s.some(p=>p.x===h.x&&p.y===h.y)){dead=true;x.fillStyle='#fff';x.font='20px sans-serif';x.fillText('GG • '+sc,90,150);return}s.unshift(h);
if(h.x===f.x&&h.y===f.y){sc++;document.getElementById('sc').textContent=sc;f={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)}}else s.pop();
x.fillStyle='#05050a';x.fillRect(0,0,280,280);x.fillStyle='#ef4444';x.fillRect(f.x*G+1,f.y*G+1,G-2,G-2);x.fillStyle=acc;s.forEach(p=>x.fillRect(p.x*G+1,p.y*G+1,G-2,G-2))}
setInterval(loop,110);`,
  );

const generic: Generator = (c, q, hue) =>
  shell(
    hue,
    `<div class="card">
      <span class="tag">OCODDLE • LIVE</span>
      <h1>${escapeHtml(c.title)}</h1>
      <p class="sub">A two-minute build. Locked in. ✦</p>
      <div class="stats"><div class="st"><b id="score">0</b><span>score</span></div><div class="st"><b id="combo">x1</b><span>combo</span></div></div>
      <button id="go" class="cta">Tap to cook</button>
      <canvas id="spark" width="300" height="60"></canvas>
    </div>`,
    `.card{padding:28px;border-radius:22px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(12px);text-align:center}
.tag{font-size:11px;letter-spacing:.2em;color:hsl(${hue + 30} 90% 65%)}h1{margin:8px 0 4px;font-size:26px}.sub{opacity:.65;font-size:13px;margin:0 0 16px}
.stats{display:flex;gap:10px;margin-bottom:14px}.st{flex:1;background:rgba(0,0,0,.25);border-radius:12px;padding:10px 4px}.st b{display:block;font-size:20px;color:hsl(${hue + 30} 90% 65%)}.st span{font-size:10px;opacity:.6;text-transform:uppercase}
.cta{width:100%;padding:14px;border:0;border-radius:14px;cursor:pointer;font-weight:700;color:#0a0a12;background:linear-gradient(135deg,hsl(${hue + 30} 90% 62%),#fff);transition:transform .1s}.cta:active{transform:scale(.96)}
canvas{margin-top:14px;width:100%;height:60px}`,
    `let sc=0,cb=1;const a=document.getElementById('go');a.addEventListener('click',()=>{sc+=10*cb;cb=Math.min(9,cb+1);document.getElementById('score').textContent=sc;document.getElementById('combo').textContent='x'+cb});
const cv=document.getElementById('spark'),x=cv.getContext('2d');let t=0;(function d(){x.clearRect(0,0,300,60);x.beginPath();for(let i=0;i<300;i++){const y=30+Math.sin((i+t)/16)*16*Math.sin((i+t)/80);i?x.lineTo(i,y):x.moveTo(i,y)}x.strokeStyle='hsl(${hue + 30} 90% 60%)';x.lineWidth=2;x.stroke();t+=2;requestAnimationFrame(d)})();`,
  );

// Keyword → generator routing. First match wins.
const ROUTES: { test: RegExp; gen: Generator }[] = [
  { test: /calculat|tip/i, gen: calculator },
  { test: /weather|forecast/i, gen: weather },
  { test: /timer|pomodoro|focus|productivity/i, gen: timer },
  { test: /music|player|boombox|audio|playlist/i, gen: musicPlayer },
  { test: /pok[eé]mon|card generator|trading card/i, gen: pokemonCard },
  { test: /landing|startup|saas|product page/i, gen: landing },
  { test: /snake|game|arcade/i, gen: snake },
];

function generatorFor(c: Challenge): Generator {
  const hay = `${c.title} ${c.prompt}`;
  for (const r of ROUTES) if (r.test.test(hay)) return r.gen;
  return generic;
}

/**
 * Generate the bot's submission for a challenge. Quality (0..1) scales polish
 * and routes weaker bots to the generic build; stronger bots get the tailored,
 * prompt-specific app.
 */
export function makeBotSubmission(challenge: Challenge, quality: number): SubmissionFiles {
  const q = Math.min(1, Math.max(0, quality));
  const s = seedFrom(challenge.id);
  const hue = s % 360;
  // Weak bots phone it in with the generic build; capable bots build the real thing.
  const gen = q < 0.4 ? generic : generatorFor(challenge);
  return gen(challenge, q, hue);
}

/** A deliberately broken website used as the starting seed for Remix Mog. */
export function remixSeed(challenge: Challenge): SubmissionFiles {
  return {
    html: `<div class="box">
  <h1>${escapeHtml(challenge.title)}</h1>
  <p>This page is cooked. Fix it and make it ate. 🔧</p>
  <button onclick="brokenHandler()">Click me</button>
  <ul id="list"></ul>
</div>`,
    css: `.box { font-family: sans-serif; color: #333 background: #fff; padding: 20px }
h1 { font-sizee: 40px; }
button { padding: 10px }`,
    js: `// Bug: function name typo'd + syntax error so the list never renders
function brokenHandlr() {
  const list = document.getElementById('list')
  for (let i = 0; i < 5 i++) {
    list.innerHTML += '<li>item ' + i + '</li>'
  }
}`,
  };
}
