const puppeteer=require('puppeteer-core'),fs=require('fs');
const OUT='/home/sandbox/etqan-quiz/lang'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await br.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,150)));
await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto('https://elsayed1334.github.io/itqan-quiz/?v=15#home',{waitUntil:'networkidle2'});
await sleep(700);
const arStats=await p.evaluate(()=>document.querySelector('.hero-stats').innerText.replace(/\n/g,' | '));
// switch to English
await p.evaluate(()=>document.getElementById('lang-btn').click());
await sleep(900);
await p.screenshot({path:OUT+'/en-home.png'});
const dir=await p.evaluate(()=>({dir:document.documentElement.dir, lang:document.documentElement.lang, nav:[...document.querySelectorAll('.tab')].map(b=>b.innerText.trim()).join(',')}));
// open socpa-2024 practice in English
await p.evaluate(()=>{location.hash='#topic/socpa/s-socpa-2024';});
await sleep(700);
await p.evaluate(()=>document.querySelector('[data-act="practice"]').click());
await p.waitForSelector('.opt',{timeout:15000}); await sleep(400);
const qEN=await p.evaluate(()=>document.querySelector('.q-text').innerText.slice(0,120));
const optsEN=await p.evaluate(()=>[...document.querySelectorAll('.opt')].map(o=>o.innerText.replace(/\n/g,' ').slice(0,40)));
await p.screenshot({path:OUT+'/en-quiz.png'});
// back to Arabic
await p.evaluate(()=>document.getElementById('lang-btn').click());
await sleep(900);
const qAR=await p.evaluate(()=>{const el=document.querySelector('.q-text');return el?el.innerText.slice(0,80):'NONE';});
await p.screenshot({path:OUT+'/ar-quiz.png'});
console.log('STATS(AR):',arStats);
console.log('DIR:',JSON.stringify(dir));
console.log('EN Q:',qEN);
console.log('EN OPTS:',JSON.stringify(optsEN));
console.log('AR Q after toggle:',qAR);
console.log('ERRORS:',errs.length?errs:'none');
await br.close();})();
