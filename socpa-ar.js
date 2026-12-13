const puppeteer=require('puppeteer-core'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await br.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto('https://elsayed1334.github.io/zomala/?v=4',{waitUntil:'networkidle2'});
await sleep(1200);
const lg=await p.$('#lg'); if(lg){ await lg.click(); await sleep(900); }
const info=await p.evaluate(()=>{const el=document.querySelector('.xnet');return el?{t:el.innerText.replace(/\n/g,' | '),dir:document.documentElement.dir}:null;});
await p.screenshot({path:'/home/sandbox/etqan-quiz/net/socpa-ar.png'});
console.log('SOCPA AR:',JSON.stringify(info));
await br.close();})();
