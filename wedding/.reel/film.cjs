const {chromium}=require('playwright-core'), cp=require('child_process'),ff=require('@ffmpeg-installer/ffmpeg').path;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});try{
const p=await b.newPage({viewport:{width:405,height:720},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const wait=t=>p.waitForTimeout(t),ev=f=>p.evaluate(f);
await p.goto('https://aanya-vivaan-wedding.vercel.app/',{waitUntil:'domcontentloaded'});await wait(3000);

const c=await p.context().newCDPSession(p);
const out=cp.spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p','-preset','veryfast','-crf','16','-c:v','libx264','-movflags','+faststart','Aanya-Vivaan-Reel.mp4'],{stdio:['pipe','inherit','inherit']});
let n=0;
async function frame(){
const {data}=await c.send('Page.captureScreenshot',{format:'jpeg',quality:93,optimizeForSpeed:true});
if(!out.stdin.write(Buffer.from(data,'base64')))await require('events').once(out.stdin,'drain');n++}
for(let i=0;i<48;i++)await frame();
await p.locator('.wax-seal-btn').tap({force:true});
for(let i=0;i<72;i++)await frame();
console.log('opened',n);
const jump=y=>p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
for(let [a,z,count] of [[0,1000,96],[1720,2300,84],[3375,3885,84],[8210,9150,132],[12085,12395,72],[13950,14240,72],[9660,9660,60]]){
await jump(a);await wait(1100);
for(let i=0;i<count;i++){
let x=Math.min(1,Math.max(0,(i/count-.12)/.73));
if(z!=a)await jump(a+(z-a)*(.5-.5*Math.cos(Math.PI*x)));
await frame()
}console.log(n)}
out.stdin.end()
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
