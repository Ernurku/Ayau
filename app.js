const C=window.STORY_CONTENT, U=C.ui;
const points=[[26.25,27.22],[50,19.06],[73.75,27.22],[20,49.39],[43.75,38.89],[68.75,48.22],[40,57.56]];
const flowerFrames=[[57,119,260,262],[231,52,268,273],[407,135,248,260],[29,305,245,243],[177,207,310,288],[377,302,262,266],[190,393,250,252]];
const notes=C.notes;
const $=id=>document.getElementById(id), stage=$("stage"),message=$("message");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function placeFlowerSprite(img,i){
 const [left,top,width,height]=flowerFrames[i];
 img.style.cssText="inset:auto;left:"+(left/720*100)+"%;top:"+(top/900*100)+"%;width:"+(width/720*100)+"%;height:"+(height/900*100)+"%;right:auto;bottom:auto;object-fit:contain;transform-origin:50% 50%";
}
let unlocked=false;
let historyList=[{type:"bouquet",index:0}],cursor=0,visited=[],wrappers=[],idle,showTimer,letterTimer,opened=false,solved=new Set(),wrong=new Map();
function hideCue(){
 clearTimeout(idle);document.querySelectorAll(".idle-glow").forEach(el=>el.classList.remove("idle-glow"));
}
function armHint(){hideCue();idle=setTimeout(showCue,3500);}
function showCue(){
 const v=historyList[cursor];let targets=[];
 if(v.type==="bouquet")targets=visited.length===7?[$("continue")]:[...stage.querySelectorAll(".flower:not(.used) .hot")];
 if(v.type==="chat")targets=[...$("chatActions").querySelectorAll("button:not([hidden])")];
 if(v.type==="quiz")targets=solved.has(v.index)?[...$("quizActions").querySelectorAll("button:not([hidden])")]:[...$("answers").querySelectorAll("button:not(:disabled)")];
 if(v.type==="letter")targets=[$(opened?"replay":"envelope")];
 targets.filter(Boolean).filter(el=>!el.hidden&&!el.disabled).forEach((el,i)=>{el.style.setProperty("--glow-delay",(i%4)*.12+"s");el.classList.add("idle-glow");});
}
function note(text){
 clearTimeout(showTimer);message.classList.remove("visible");
 showTimer=setTimeout(()=>{
  const span=document.createElement("span");span.className="note-text";span.textContent=text;
  message.replaceChildren(span);void message.offsetWidth;message.classList.add("visible");
 },reduced.matches?0:100);
}
function burst(x,y){
 if(reduced.matches)return;
 for(let i=0;i<15;i++){
  const el=document.createElement("i");el.className="spark";el.style.left=x+"%";el.style.top=y+"%";$("sparkles").append(el);
  const a=Math.random()*Math.PI*2,r=30+Math.random()*70;
  const anim=el.animate([{transform:"scale(.3)",opacity:0},{opacity:1,offset:.2},{transform:"translate("+Math.cos(a)*r+"px,"+Math.sin(a)*r+"px) scale(0)",opacity:0}],{duration:850+Math.random()*350,easing:"ease-out"});
  anim.onfinish=()=>el.remove();
 }
}
function pick(i){
 if(historyList[cursor].type!=="bouquet"||visited.includes(i))return;
 visited.push(i);hideCue();
 const w=wrappers[i],[x,y]=points[i],img=w.querySelector("img");
 const flight=img.cloneNode();flight.className="flight";flight.src="layers/flower-sprite-"+i+".png";flight.draggable=false;
 placeFlowerSprite(flight,i);
 const sx=Number(w.dataset.dx||0),sy=Number(w.dataset.dy||0);
 stage.append(flight);w.classList.add("used");img.style.visibility="hidden";
 // Animate the cropped bloom itself so its transparent full-canvas rectangle cannot hit the screen edge.
 const dx=(x<48?-1:1)*(stage.clientWidth*(.035+Math.random()*.02));
 const dy=-stage.clientHeight*(.16+Math.random()*.06);
 const startX=sx/100*stage.clientWidth,startY=sy/100*stage.clientHeight;
 if(reduced.matches)flight.remove();
 else{
  const anim=flight.animate([
   {transform:"translate("+startX+"px,"+startY+"px) scale(1) rotate(0deg)",opacity:1},
   {transform:"translate("+(startX+dx*.3)+"px,"+(startY+dy*.28)+"px) scale(1.08) rotate("+(x<48?-8:8)+"deg)",opacity:1,offset:.32},
   {transform:"translate("+(startX+dx)+"px,"+(startY+dy)+"px) scale(1.22) rotate("+(x<48?-24:24)+"deg) rotateY(22deg)",opacity:0}
  ],{duration:1150,easing:"cubic-bezier(.22,.65,.28,1)",fill:"forwards"});
  anim.onfinish=()=>flight.remove();anim.oncancel=()=>flight.remove();
 }
 burst(x+sx,y+sy);
 const amount=Math.min(visited.length*.55,2.5),base=stage.querySelector(".base");
 base.style.transform="scaleX("+(1+visited.length*.012)+")";
 base.style.opacity=String(Math.max(.12,1-visited.length*.125));
 wrappers.forEach((el,j)=>{
  if(visited.includes(j))return;
  const [px,py]=points[j],dx=(px-50)/20*amount,dy=(py-48)/20*amount;
  el.dataset.dx=dx;el.dataset.dy=dy;el.style.transform="translate("+dx+"%,"+dy+"%)";
 });
 note(notes[visited.length-1]);
 if(visited.length===7){$("continue").hidden=false;}
 armHint();
}
function mount(){
 $("flowers").replaceChildren();$("sparkles").replaceChildren();
 stage.querySelectorAll(".flight").forEach(e=>e.remove());
 wrappers=[];visited=[];message.classList.remove("visible");message.replaceChildren();
 const base=stage.querySelector(".base");base.style.transform="";base.style.opacity="";
 points.forEach(([x,y],i)=>{
  const w=document.createElement("div");w.className="flower";w.style.zIndex=[3,1,2,4,7,6,5][i];
  const img=document.createElement("img");img.src="layers/flower-"+i+".png";img.alt="";img.draggable=false;
  const b=document.createElement("button");b.className="hot";b.setAttribute("aria-label",U.flower);
  b.style.cssText="left:"+(x-12)+"%;top:"+(y-10)+"%;width:24%;height:20%";
  b.onclick=()=>pick(i);w.append(img,b);$("flowers").append(w);wrappers.push(w);
 });
}
function renderLetter(){
 clearTimeout(letterTimer);opened=false;
 $("letter").hidden=true;$("envelope").hidden=false;$("envelope").disabled=true;
 $("letterScene").parentElement.classList.remove("opened");$("letterFlowers").replaceChildren();
 // Перезапускаем появление конверта и отлёт цветов при возврате.
 const base=$("letterScene").querySelector(".letter-base");
 base.style.animation="none";void base.offsetWidth;base.style.animation="";
 points.forEach(([x,y],i)=>{
  const img=document.createElement("img");img.src="layers/flower-sprite-"+i+".png";img.className="letter-flower";img.alt="";img.draggable=false;placeFlowerSprite(img,i);
  img.style.setProperty("--delay",i*.10+"s");img.style.setProperty("--dx",((x<50?-1:1)*$("letterScene").clientWidth*.12)+"px");img.style.setProperty("--dy",(-$("letterScene").clientHeight*.12)+"px");
  img.style.setProperty("--rot",(x<50?-25:25)+"deg");img.style.setProperty("--x",x+"%");img.style.setProperty("--y",y+"%");
  $("letterFlowers").append(img);
 });
 letterTimer=setTimeout(()=>{$("envelope").disabled=false;armHint();},reduced.matches?50:1900);
}
function renderChat(){
 const c=C.chats[historyList[cursor].index];$("momentTitle").textContent=c.title;$("chatCard").replaceChildren();
 c.messages.forEach(m=>{
  const b=document.createElement("div");b.className="bubble"+(m.name==="Ернур"?" right":"");
  const n=document.createElement("small");n.textContent=m.name;b.append(n,document.createTextNode(m.text));$("chatCard").append(b);
 });
 const i=historyList[cursor].index,optional=i>=2;
 $("chatNext").hidden=optional;
 $("chatNext").textContent=U.more;$("chatMore").textContent=U.moreMoments;$("chatAdvance").textContent=U.toQuestions;
 $("chatAdvance").hidden=!optional;
 $("chatMore").hidden=!optional||i>=C.chats.length-1;
}
function renderQuestion(){
 const qi=historyList[cursor].index,q=C.questions[qi];$("question").textContent=q.q;
 $("answers").replaceChildren();$("feedback").textContent=solved.has(qi)?U.correct:"";
 $("quizActions").hidden=!solved.has(qi);
 $("quizNext").hidden=qi>=2;
 $("quizNext").textContent=U.next;$("quizMore").textContent=U.moreQuestions;
 $("quizAdvance").hidden=qi<2;
 $("quizMore").hidden=qi<2||qi>=C.questions.length-1;
 q.a.forEach((a,i)=>{
  const b=document.createElement("button");b.textContent=a;
  if(solved.has(qi)){b.disabled=true;if(i===q.correct)b.classList.add("correct");}
  else if(wrong.get(qi)?.has(i)){b.disabled=true;b.classList.add("wrong");}
  b.onclick=()=>{
   if(i===q.correct){solved.add(qi);renderQuestion();}
   else{
    if(!wrong.has(qi))wrong.set(qi,new Set());
    wrong.get(qi).add(i);b.classList.add("wrong");b.disabled=true;
    $("feedback").textContent=U.wrong[(wrong.get(qi).size-1)%U.wrong.length];
   }
   armHint();
  };$("answers").append(b);
 });
}
function display(){
 hideCue();clearTimeout(letterTimer);
 const v=historyList[cursor];
 ["bouquet","chat","quiz","letter"].forEach(t=>$(t+"View").hidden=t!==v.type);
 $("continue").hidden=!(v.type==="bouquet"&&visited.length===7);
 $("trailNav").hidden=!unlocked;
 $("trailBack").hidden=cursor===0;$("trailForward").hidden=cursor>=historyList.length-1;
 $("endNav").hidden=true;
 if(v.type==="chat")renderChat();
 if(v.type==="quiz")renderQuestion();
 if(v.type==="letter")renderLetter();
 window.scrollTo(0,0);armHint();
}
function go(type,index=0){
 historyList=historyList.slice(0,cursor+1);historyList.push({type,index});cursor++;display();
}
$("continue").onclick=()=>go("chat",0);
$("chatNext").onclick=$("chatMore").onclick=()=>go("chat",historyList[cursor].index+1);
$("chatAdvance").onclick=()=>go("quiz",0);
$("quizNext").onclick=$("quizMore").onclick=()=>go("quiz",historyList[cursor].index+1);
$("quizAdvance").onclick=()=>go("letter");
$("envelope").onclick=()=>{
 unlocked=true;opened=true;$("envelope").hidden=true;$("letter").hidden=false;
 $("trailNav").hidden=false;$("trailBack").hidden=cursor===0;$("trailForward").hidden=cursor>=historyList.length-1;
 $("letterScene").parentElement.classList.add("opened");$("endNav").hidden=false;armHint();
};
$("trailBack").onclick=()=>{if(cursor>0){cursor--;display();}};
$("trailForward").onclick=()=>{if(cursor<historyList.length-1){cursor++;display();}};
$("replay").onclick=()=>{
 unlocked=false;historyList=[{type:"bouquet",index:0}];cursor=0;solved.clear();wrong.clear();mount();display();
};
document.addEventListener("dragstart",e=>{if(e.target.closest(".stage,.letter-scene"))e.preventDefault();});
for(let i=0;i<20;i++){
 const d=document.createElement("i");d.className="dust floating-heart";d.textContent="♥";d.style.left=Math.random()*100+"%";d.style.top=Math.random()*100+"%";
 d.style.setProperty("--dur",12+Math.random()*16+"s");d.style.setProperty("--delay",-Math.random()*24+"s");$("dust").append(d);
}
document.title=U.title;
document.querySelectorAll("[data-ui]").forEach(el=>{if(U[el.dataset.ui]!==undefined)el.textContent=U[el.dataset.ui];});
$("envelope").setAttribute("aria-label",U.openLetter);
mount();display();


window.addEventListener("message",event=>{
 if(event.source!==window.parent||event.data?.type!=="story-preview")return;
 const next=event.data.content;
 if(!next?.ui||!Array.isArray(next.notes)||next.notes.length!==7||!Array.isArray(next.chats)||next.chats.length<3||!Array.isArray(next.questions)||next.questions.length<3)return;
 Object.assign(U,next.ui);notes.splice(0,notes.length,...next.notes);
 C.chats=next.chats;C.questions=next.questions;if(Array.isArray(next.secrets))C.secrets=next.secrets;
 document.title=U.title;
 document.querySelectorAll("[data-ui]").forEach(el=>{if(U[el.dataset.ui]!==undefined)el.textContent=U[el.dataset.ui];});
 $("envelope").setAttribute("aria-label",U.openLetter);
 unlocked=false;historyList=[{type:"bouquet",index:0}];cursor=0;solved.clear();wrong.clear();mount();display();
});



function openSecret(index){
 const item=C.secrets?.[index];if(!item)return;
 $("secretTitle").textContent=item.title;$("secretText").textContent=item.text;
 $("secretClose").textContent=U.secretClose||"Закрыть";
 $("secretDialog").showModal();
}
$("heartSecret").setAttribute("aria-label",U.secretLabel||"Секретное сердечко");
$("bowSecret").setAttribute("aria-label",U.bowLabel||"Секрет на ленте");
$("letterSecret").setAttribute("aria-label",U.letterSparkLabel||"Блёстка письма");
$("heartSecret").onclick=()=>{
 const heart=$("heartSecret");heart.hidden=true;openSecret(0);
};
$("bowSecret").onclick=()=>openSecret(1);
$("letterSecret").onclick=()=>openSecret(2);
$("secretClose").onclick=()=>$("secretDialog").close();
$("secretDialog").addEventListener("click",e=>{if(e.target===$("secretDialog"))$("secretDialog").close();});

