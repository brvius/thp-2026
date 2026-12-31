'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const clamp=v=>Math.max(0,Math.min(v,1)), pad=v=>String(v).padStart(2,'0');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const menu=$('#chapters'),toggle=$('#toggle'),light=$('#light');
let origin=null;
function lock(){
 document.documentElement.style.overflow=menu.hidden&&light.hidden?'':'hidden';
}
function setMenu(on){
 menu.hidden=!on; toggle.setAttribute('aria-expanded',String(on));
 toggle.firstChild.data=on?'关闭':'目录'; lock();
}
toggle.onclick=()=>setMenu(menu.hidden);
all('nav a,.brand').forEach(a=>a.onclick=()=>setMenu(false));
const film=$('#film'),slides=all('#film button');
let idx=0;
function select(n){
 idx=n;
 slides.forEach((s,i)=>s.classList.toggle('current',i===n));
 $('#title').textContent=slides[n].dataset.title;
 $('#caption').textContent=slides[n].firstElementChild.alt;
 $('#which').textContent=pad(n+1);
 $('#prev').disabled=n===0; $('#next').disabled=n===slides.length-1;
}
function jump(n){
 if(!slides[n])return;
 manualFrame();
 const box=slides[n].getBoundingClientRect(),frame=film.getBoundingClientRect();
 const left=film.scrollLeft+box.left-frame.left-(frame.width-box.width)/2;
 if(reduce.matches||typeof film.scrollTo!=='function')film.scrollLeft=left;
 else film.scrollTo({left:left,behavior:'smooth'});
}
film.onscroll=()=>{
 const center=film.getBoundingClientRect().left+film.clientWidth/2;
 const gaps=slides.map(s=>Math.abs(s.getBoundingClientRect().left+s.offsetWidth/2-center));
 const n=gaps.indexOf(Math.min(...gaps));
 if(n!==idx)select(n);
};
select(0);
$('#prev').onclick=()=>jump(idx-1);$('#next').onclick=()=>jump(idx+1);
film.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();jump(idx+(e.key==='ArrowRight'?1:-1))}};
all('[data-full]').forEach(b=>b.onclick=()=>{
 origin=b;
 const img=$('#light img'),source=b.querySelector('img')||$('.scene img');
 img.src=source.src;
 img.alt=b.dataset.title; $('#light p').textContent=img.alt;light.hidden=false;lock();
 $('#close').focus({preventScroll:true});
});
function hide(){
 if(!light.hidden){light.hidden=true;lock();origin.focus({preventScroll:true})}
 else if(!menu.hidden){setMenu(false);toggle.focus()}
}
light.onclick=hide;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')hide();
 if(e.key!=='Tab')return;
 if(!light.hidden){e.preventDefault();$('#close').focus()}
 if(!menu.hidden){
  const links=all('header a,header button,nav a'), first=links[0],last=links[links.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});
const picks=all('[data-pick]');
const outcomes=[
 ['列车先行，欧洲抢修铁路','车站的雨夜','铁道沿线先复工','莫斯科决定把首批钢材运往铁路沿线。工人将先接通被炸断的几段铁轨，好让货车尽早进城。派舰队到大西洋对岸继续作战的计划，暂时搁下。','等到货车进站，面粉能不能赶在天亮前送到面包房？'],
 ['钢材运抵船厂，海港赶工','码头的夜班','船厂接下新订单','莫斯科决定把首批钢材运到造船厂。新船能早些下水，做锅碗瓢盆的厂子却得再等一等。至于舰队何时出海，还要看港口和部队准备得怎么样。','码头又要加夜班了。天亮交班，街角的小店还有面包吗？']
];
function choose(n){
 picks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 all('.result img').forEach((im,i)=>im.setAttribute('aria-hidden',String(i!==n)));
 const [title,caption,lead,story,comment]=outcomes[n];
 $('.result h3').textContent=title;
 $('.plate').nextElementSibling.textContent=caption+'　／　虚妄和平画报供图';
 $('.dispatch h4').textContent=lead;
 $('.dispatch>p').textContent=story;
 $('.editorial p').textContent=comment;
 $('.extra').classList.toggle('quay',n===1);
}
picks.forEach((b,i)=>b.onclick=()=>{choose(i);refresh()});choose(0);
const audioButton=$('#sound');let ctx=null;
function quiet(){
 if(ctx){ctx.close();ctx=null}
 audioButton.setAttribute('aria-pressed','false');$('#sound span').textContent='音效关';
}
audioButton.onclick=async()=>{
 if(ctx){quiet();return}
 try{
  const ac=new (window.AudioContext||window.webkitAudioContext)();
  ctx=ac;await ac.resume();if(ctx!==ac)return;
  const noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),array=noise.getChannelData(0);
  for(let j=0;j<array.length;j++)array[j]=Math.random()*2-1;
  const source=ac.createBufferSource();source.buffer=noise;source.loop=true;
  const eq=ac.createBiquadFilter();eq.type='lowpass';eq.frequency.value=490;
  const vol=ac.createGain();vol.gain.value=.087;source.connect(eq).connect(vol).connect(ac.destination);source.start();
  function morse(){
   if(ctx!==ac)return;
   const beep=ac.createOscillator(),gain=ac.createGain();
   beep.frequency.value=695;beep.connect(gain).connect(ac.destination);
   let t=ac.currentTime+.05;
   gain.gain.value=0;beep.start();
   for(const sym of '- .... .--.'){
    if(sym===' '){t+=.23;continue}
    const len=sym==='.' ? .075 : .225;
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.033,t+.012);
    gain.gain.setValueAtTime(.033,t+len-.012);gain.gain.linearRampToValueAtTime(0,t+len);
    t+=len+.075
   }
   beep.stop(t+.1);setTimeout(morse,14500)
  }
  morse();audioButton.setAttribute('aria-pressed','true');$('#sound span').textContent='音效开';
 }catch(e){quiet();audioButton.hidden=true}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){quiet()}});
window.addEventListener('pagehide',quiet);
const winter=$('#winter'),queue=$('.queue'),poster=$('.poster'),endpin=$('.endpin');
const runway=$('#rewind'),dial=$('#date'),pin=$('#rewind .pin'),fleet=$('#fleet'),course=$('#course'),track=$('#track'),boat=$('#boat');
track.setAttribute('d',course.getAttribute('d'));
let lengthAt=0;
try{lengthAt=course.getTotalLength()}catch(e){/* Keep the rest of the story usable on older WebKit. */}
function drawShip(t){
 if(!lengthAt||typeof course.getPointAtLength!=='function')return;
 const back=t>.55;
 const k=back?1-clamp((t-.55)/.355):clamp((t-.04)/.38);
 const dist=k*lengthAt,p=course.getPointAtLength(dist),q=course.getPointAtLength(Math.min(dist+2,lengthAt)),r=course.getPointAtLength(Math.max(0,dist-2));
 const angle=Math.atan2(q.y-r.y,q.x-r.x)*180/Math.PI+(back?180:0);
 boat.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+angle+') scale('+(k>.99 ? .78 : 1)+')');
 track.style.strokeDasharray=dist+' '+(lengthAt+50);
 $('#shipstatus').textContent=back?(k<.001?'返抵伊兹密尔':'驶向伊兹密尔'):(k===1?'停靠拉塔基亚':k===0?'从伊兹密尔出发':'驶向拉塔基亚');
 $('#shiptime').textContent=k<.001&&back?'06.23　20:00':k===1?'06.21　23:00':'1948 年 6 月'
}
const header=$('header'),meter=$('.meter'),rail=$('#rewind .fill'),art=$('.scene img'),ticks=$('.ticks b');
const dates=all('#months a'),months=dates.map(a=>$(a.hash));
dates.forEach(a=>a.onclick=()=>setMenu(false));
const days=all('.days button'),entries=all('.entries p');
days.forEach((b,i)=>b.onclick=()=>{
 days.forEach((d,k)=>d.setAttribute('aria-pressed',String(i===k)));
 entries.forEach((d,k)=>d.hidden=i!==k);
});
const paper=$('.scene'),lead=$('.lead'),label=$('.print-label'),foot=$('.herofoot'),opening=$('#opening');
const gallery=$('#september'),mapScene=$('#november'),svg=$('.europe svg'),ticker=$('.ticker');
const steps=all('.telegrams>div'),dots=all('.atlas-foot i'),cities=all('.city'),wires=all('.wire');
const behind=$('#spain'),photo=$('.spain-photo img');
const short=matchMedia('(max-height:600px) and (min-width:581px),(max-height:520px)');
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const between=(a,b,t)=>ease((t-a)/(b-a));
const inset=(y,x)=>'inset('+y+'% '+x+'%)';
function passage(section,fn){
 const box=section.getBoundingClientRect();
 if(box.top>innerHeight+4||box.bottom<-4)return;
 const distance=box.height-section.firstElementChild.offsetHeight;
 fn(distance>1?clamp(-box.top/distance):1,box);
}
const turns=all('#north,.folio,#october,#pencil,#wire,.newsprint');
const pen=$('.pencil-stroke'),paths=all('.inkway path'),signs=all('#north .sign');
const northNotes=all('.north-text>div');
function notesFrame(h,flat) {
 for(const a of turns){
  const box=a.getBoundingClientRect();
  if(box.bottom<0||box.top>h)continue;
  const t=flat?1:clamp((h-box.top)/(box.height+h));
  a.style.setProperty('--turn',flat?'.5':String(t));
  if(a.classList.contains('newsprint')){
   a.style.setProperty('--enter',flat?'0':String(1-clamp((h-box.top)/(h*.59))));
  }else if(a.id==='north'){
   const pin=$('.north-pin').getBoundingClientRect();
   const noPin=flat||getComputedStyle($('.north-pin')).position!=='sticky';
   const base=innerWidth>800?h*.64:Math.min(h*.83,pin.bottom+(h-pin.bottom)*.63);
   northNotes.forEach((item,i)=>{
    const part=item.getBoundingClientRect();
    const k=noPin?1:clamp((base-part.top)/Math.min(part.height*.49,h*.21));
    paths[i].style.strokeDashoffset=String(1-k);
    signs[i+1].style.opacity=String(.57+.43*k);
   });
  }else if(a.id==='pencil'){
   const r=pen.ownerSVGElement.getBoundingClientRect();
   pen.style.strokeDashoffset=String(flat?0:1-clamp((h-r.top)/Math.min(h*.8,r.height*1.36)));
  }
 }
}
all('[data-switch]').forEach(node=>{
 const controls=Array.from(node.querySelectorAll('.alternates button'));
 const panels=Array.from(node.querySelectorAll('[data-panel]'));
 controls.forEach((btn,index)=>btn.addEventListener('click',()=>{
  controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  panels.forEach((p,i)=>p.hidden=i!==index);
  refresh();
 }));
});

let lastY=-1,pending=false,manual=null;
function manualFrame(){manual=scrollY}
film.addEventListener('pointerdown',manualFrame,{passive:true});
film.addEventListener('touchstart',manualFrame,{passive:true});
film.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))manualFrame()},{passive:true});
function frame(){
 pending=false;
 const dy=window.scrollY,h=innerHeight,mobile=innerWidth<=800,still=reduce.matches,flat=short.matches||still;
 const progress=clamp(dy/Math.max(1,document.documentElement.scrollHeight-h));
 meter.style.transform='scaleX('+progress+')';header.classList.toggle('active',dy>36);
 let active=0;
 months.forEach((s,i)=>{if(s.getBoundingClientRect().top<h*.34)active=i});
 dates.forEach((a,i)=>{
  if(i===active){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')}
  else a.removeAttribute('aria-current')
 });
 passage(opening,t=>{
  const fold=flat?0:between(.02,.97,t);
  const alpha=1-between(0,.4,fold);
  lead.style.opacity=alpha;lead.style.transform='translate3d(0,'+(-fold*140)+'px,0)';
  foot.style.opacity=alpha;foot.style.visibility=alpha<.01?'hidden':'visible';
  label.style.opacity=between(.7,1,fold);
  paper.style.transform='translate3d(0,'+((h<740&&mobile?5:mobile?2:0)*fold)+'%,0) rotate('+(-fold*2.4)+'deg) scale('+(1-(h<740&&mobile ? .37 : .31)*fold)+')';
  paper.style.boxShadow='0 8px 45px #352c2252,0 0 0 '+12*fold+'px #faf6e9';
  art.style.transform='scale('+(1.02+.15*Math.sin(fold*Math.PI))+')';
  $('.shade').style.opacity=1-fold*.75;
 });
 if(!flat)passage(gallery,(t,box)=>{
  if(dy===lastY||box.top>0||box.bottom<0)return;
  if(manual!==null&&Math.abs(dy-manual)<h*.08)return;
  manual=null;
  const mark=t*(slides.length-1),i=Math.floor(mark);
  const d=i+between(.15,.85,mark-i);
  film.scrollLeft=d*(film.scrollWidth-film.clientWidth)/(slides.length-1);
 });
 passage(runway,(t,box)=>{
  const d=flat?1:between(.02,.82,t),m=12-Math.round(d*11);
  const value=(1946+Math.floor(m/12))+'.'+pad(m%12+1)+'.01';
  if(dial.textContent!==value)dial.textContent=value;
  ticks.style.left=(1-d)*100+'%';
  const intro=flat?1:between(.8,.03,box.top/h);
  pin.style.clipPath=inset((1-intro)*34,(1-intro)*14);
  rail.style.transform='scale('+(1+(1-d)*.17)+')';
  $('.reveal').style.transform='translateY('+(1-d)*20+'px)';
  $('.reveal').style.opacity=.62+d*.38;
 });
 passage(mapScene,t=>{
  const part=flat?2:t<.34?0:t<.67?1:2;
  const a=flat?1:between(.18,.42,t),b=flat?1:between(.52,.75,t);
  ticker.textContent=pad(part+1)+' / 03';
  steps.forEach((s,i)=>{
   const here=part===i||flat;
   const offset=flat?0:i===0?between(.27,.41,t):i===2?between(.6,.74,t)-1:between(.27,.41,t)+between(.6,.74,t)-1;
   s.style.opacity=here?Math.max(.74,1-Math.abs(offset)*.6):0;
   s.style.transform='translate3d(0,'+(-offset*42)+'px,0)';
   dots[i].classList.toggle('lit',here);
  });
  const zoom=flat?1:1.46-.41*a-.05*b;
  svg.style.transform='scale('+zoom+')';
  wires.forEach((w,i)=>{w.style.strokeDashoffset=String(1-(i?between(.19,1,a):a));w.style.opacity=(.95-.55*b)*clamp(a*4)});
  cities[1].style.opacity=between(.62,1,a);cities[2].style.opacity=between(.78,1,a);
 });
 const zone=(mobile?$('.voyage'):fleet).getBoundingClientRect();
 if(zone.top<h*1.2&&zone.bottom>-20){
  const span=zone.height-h;
  const t=span>20?clamp(-zone.top/span):clamp((h-zone.top)/(h+zone.height));
  drawShip(still?1:t);
 }
 if(!still){
  const page=behind.getBoundingClientRect();
  if(page.top<h&&page.bottom>0){
   const reel=clamp((h-page.top)/(page.height+h));
   photo.style.transform='scale(1.13) translateY('+(4-8*reel)+'%)';
  }
 }
 passage(winter,t=>{
  const blend=still?1:between(.15,.78,t);
  queue.style.opacity=still?1:clamp(blend*4);
  queue.style.clipPath='inset('+(100-blend*100)+'% 0 0)';
  poster.style.opacity=still?1:1-.8*blend;
  poster.style.transform='scale('+(still?1:1+.09*blend)+')';
  queue.querySelector('img').style.transform='scale('+(still?1:1.12-blend*.12)+')';
 });
 notesFrame(h,flat);
 lastY=dy;
}
function refresh(){if(!pending){pending=true;requestAnimationFrame(frame)}}
addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh);addEventListener('pageshow',refresh);
addEventListener('load',refresh);
function motionChanged(){lastY=-1;refresh()}
if(reduce.addEventListener)reduce.addEventListener('change',motionChanged);
else if(reduce.addListener)reduce.addListener(motionChanged);
if(!reduce.matches){
 for(let i=0;i<26;i++){
  const ember=document.createElement('b');
  ember.style.cssText='left:'+((137*i)%97)+'%;bottom:'+((37*i)%63)+'%;animation-delay:-'+(i*.76)+'s;animation-duration:'+(5+i%9)+'s';
  $('.ash').appendChild(ember)
 }
 if('IntersectionObserver' in window){
  const arrival=new IntersectionObserver((items,io)=>items.forEach(it=>{
   if(it.isIntersecting){it.target.classList.remove('waiting');io.unobserve(it.target)}
  }),{rootMargin:'0px 0px -4% 0px'});
  all('.intro>div:last-child,#fleet .text,#budget .text,.spain-story,.north-text>div,.folio .prose,.interval,.tale>div,.watchlog li').forEach(el=>{
   if(el.getBoundingClientRect().top>innerHeight){el.classList.add('arrive','waiting');arrival.observe(el)}
  })
 }
}
frame();
