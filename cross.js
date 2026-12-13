const puppeteer=require('puppeteer-core'),fs=require('fs');
const OUT='/home/sandbox/etqan-quiz/cross'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SITES=[
 {name:'quiz', url:'https://elsayed1334.github.io/itqan-quiz/?v=21#home'},
 {name:'socpa', url:'https://elsayed1334.github.io/zomala/?v=2'},
 {name:'ifrs', url:'https://itqan-ifrs.com/?v=2'}
];
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
for(const s of SITES){
  const p=await br.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,100)));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto(s.url,{waitUntil:'networkidle2',timeout:45000}).catch(e=>errs.push('goto '+e.message.slice(0,60)));
  await sleep(1200);
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await sleep(800);
  const links=await p.evaluate(()=>[...document.querySelectorAll('a[href]')].filter(a=>/itqan-quiz|itqan-ifrs|zomala/.test(a.href)).map(a=>a.textContent.trim().replace(/\s+/g,' ')+' → '+a.href));
  await p.screenshot({path:OUT+'/'+s.name+'.png'});
  console.log('== '+s.name,'links:',JSON.stringify(links.slice(0,8)),'errors:',errs.length?errs:'none');
  await p.close();
}
await br.close();})();
