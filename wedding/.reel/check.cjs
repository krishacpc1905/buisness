const {chromium}=require('playwright-core'), cp=require('child_process'),ff=require('@ffmpeg-installer/ffmpeg').path;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});try{
const p=await b.newPage({viewport:{width:405,height:720},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const wait=t=>p.waitForTimeout(t),ev=f=>p.evaluate(f);
await p.goto('https://aanya-vivaan-wedding.vercel.app/',{waitUntil:'domcontentloaded'});await wait(3000);
await p.click('.wax-seal-btn');await wait(4300);
console.log(await ev(()=>[...document.querySelectorAll('section,h1,h2,h3,main img,footer')].map(e=>[e.id||e.alt||e.innerText.slice(0,30),Math.round(e.getBoundingClientRect().top),e.offsetHeight])));await p.screenshot({path:'.reel/main.jpg',scale:'css'})
}finally{await b.close()}})()
