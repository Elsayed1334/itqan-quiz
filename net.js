const puppeteer=require('puppeteer-core'),fs=require('fs');
const OUT='/home/sandbox/etqan-quiz/net'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SITES=[
 {name:'quiz', url:'https://elsayed1334.github.io/itqan-quiz/?v=22#home'},
 {name:'socpa', url:'https://elsayed1334.github.io/zomala/?v=3'},
 {name:'ifrs', url:'https://itqan-ifrs.com/?v=3'}
];
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
for(const s of SITES){
  const p=await br.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto(s.url,{waitUntil:'networkidle2',timeout:45000}).catch(e=>errs.push('goto:'+e.message.slice(0,50)));
  await sleep(1500);
  const box=await p.evaluate(()=>{
    const el=document.querySelector('.xnet');
    if(!el) return {found:false};
    const r=el.getBoundingClientRect();
    const links=[...el.querySelectorAll('a')].map(a=>({t:a.textContent.trim().replace(/\s+/g,' '),h:a.getAttribute('href'),cur:a.classList.contains('cur')}));
    return {found:true, title:el.querySelector('b')?.textContent.trim(), links, h:Math.round(r.height), top:Math.round(r.top), oneLine: r.height<40};
  });
  await p.screenshot({path:OUT+'/'+s.name+'.png'});
  console.log('== '+s.name, JSON.stringify(box), 'errors:', errs.length?errs:'none');
  await p.close();
}
await br.close();})();
