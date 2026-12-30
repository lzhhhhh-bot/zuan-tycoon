'use strict';
const palette=['#167aff','#fe4b79','#09b882','#9d46ee','#fd8228','#0bc2e3','#bd3c38','#518836','#b36340','#445bb3'];
const Board=(()=>{
const cv=document.getElementById('board'),c=cv.getContext('2d'),base=new Image(),faces=new Image(),tiles=City.tiles;
const fast=document.getElementById('firstMap');
let surface=fast.complete&&fast.naturalWidth?fast:null;
fast.onload=()=>{surface??=fast};
base.decoding='async';base.fetchPriority='low';

faces.src='people.webp?v=bay2';
// Keep all large assets out of the first interactive frame.
let upgrading=false,firstFrame=true,firstArt=true,firstHD=true,firstModel=true;
function upgrade(){
 for(const src of ['three.min.js','architecture.js?v=bay4','models.js?v=bay4']){
  const js=document.createElement('script');js.async=false;js.src=src;document.head.appendChild(js)
 }
 base.src='island.webp?v=ring1';
 base.decode().then(()=>{surface=base}).catch(()=>{if(base.complete&&base.naturalWidth)surface=base})
}
const coords=tiles.map(t=>[(t.x-t.z)*Math.SQRT1_2,(t.x+t.z)*Math.SQRT1_2*.625-.16]);
let tokens=[],parcels=[],yaw=0,signs=[];
 let defer=0,held,routeZoom,nowZoom;
let W,H,u=1,cx=0,cy=0,zoom=1.36,drag,game,me,x=0,y=0,dx=0,dy=0,move,showPaths=0,mark=-1,was=0,manual=false;
const xy=i=>[(coords[i][0]-x)*u+cx,(coords[i][1]-y)*u+cy];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),lerp=(a,b,k)=>a+(b-a)*k;
const point=(a,b)=>{dx=clamp(a,-8,8);dy=clamp(b,-5,5)};
function layout(){
 // Both renderers work in CSS pixels. Only resize the backing store on viewport/DPR changes.
 W=cv.clientWidth;H=cv.clientHeight;
 const r=Math.min(2,devicePixelRatio||1),w=Math.round(W*r),h=Math.round(H*r);
 if(cv.width!==w)cv.width=w;
 if(cv.height!==h)cv.height=h;
 c.setTransform(w/W,0,0,h/H,0,0);
 let small=W<800||W/H<1.12;
 cx=small?W*.5:W*.553;cy=small?H*.54:H*.502;
 u=Math.max(zoom===0?Math.min((small?W*.99:W*.84)/18,(small?H*.64:H*.73)/12):Math.min(Math.max(61,W/13.2),Math.max(62,H/7.65))*zoom,7);
}
function focus(i){manual=false;mark=-1;if(!zoom){zoom=1.36;layout()}point(...coords[i])}
// Keep the touched world point fixed while the camera zooms.
function magnify(k,srcX,srcY,dstX=srcX,dstY=srcY){
 const a=x+(srcX-cx)/u,b=y+(srcY-cy)/u;
 const normal=Math.min(Math.max(61,W/13.2),Math.max(62,H/7.65));
 zoom=clamp(u*k/normal,Math.min(.42,Math.min(W/18,H/12)/normal),2.1);
 layout();manual=true;point(a-(dstX-cx)/u,b-(dstY-cy)/u);x=dx;y=dy
}
function scale(k){
 if(k===0){zoom=0;manual=true;point(0,0)}
 else if(k===2){zoom=1.36;focus(game.players[game.turn]?.pos??0)}
 else return magnify(k,cx,cy)
 layout()
}
// Each foot anchor must stay inside |x| + |y|/.625 < .63, also on a full table.
function seatOffset(count,index){
 if(count<=1)return [0,0];
 const rows=count<=3?[count]:count===4?[1,3]:count<=6?[count-3,3]:count<=9?[3,count-6,3]:[3,4,3];
 let row=0;
 while(index>=rows[row])index-=rows[row++];
 const n=rows[row],pitch=rows.length===1?.373:rows.length===2?.324:row===1?.242:.195;
 return [(index-(n-1)/2)*pitch,rows.length===1?0:rows.length===2?[-.147,.074][row]:(row-1)*.184]
}
function set(g,id){
 me=id;let d=g.dice;
 const updated=game&&g.running&&game.series===g.series?g.plots.findIndex((pl,i)=>pl.owner&&(pl.owner!==game.plots[i].owner||pl.level!==game.plots[i].level)):-1;
 if(updated>=0&&zoom>0&&game.phase==='land'){
  held=coords[updated];defer=performance.now()+760;
 }
 if(routeZoom&&g.phase!=='route'){zoom=nowZoom;routeZoom=false;layout()}
 const same=game?.running&&g.running&&g.series===game.series&&g.tick===game.tick;
 const rolled=same&&game.phase==='roll'&&['route','land'].includes(g.phase);
 const picked=same&&game.phase==='route'&&g.phase==='land';
 const timing=(rolled||picked)&&d&&!matchMedia('(prefers-reduced-motion: reduce)').matches?City.timing(g,rolled):null;
 if(rolled)showPaths=performance.now()+(timing?.roll||0);
 if(timing&&d.path.length){
  const count=game.players.filter(p=>!p.out&&p.pos===d.from).length;
  const [ox,oy]=seatOffset(count,count-1);
  move={ids:[d.from,...d.path],start:performance.now()+timing.roll,id:d.id,step:timing.step,ox,oy};manual=false;
 }
 if(!same||g.phase!=='land')move=null;
 if(!game||g.turn!==game.turn||g.round!==game.round||!g.dice){if(zoom)focus(g.players[g.turn]?.pos??0);move=null}
 if(g.phase==='route'&&game?.phase!=='route'&&zoom){
  focus(g.players[g.turn].pos);let extent=g.ways.flat().map(i=>coords[i]);
  let far=Math.max(...extent.map(([a,b])=>Math.max(Math.abs(a-dx)*u/(W*.42),Math.abs(b-dy)*u/(H*.295))));
  if(far>1){nowZoom=zoom;zoom/=far;routeZoom=true;layout()}
 }
 if(!game){x=dx;y=dy}
 game=g;return timing
}
function round(x,y,w,h,r,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function text(t,x,y,s,col='#16365d',edge=null){
 c.font='900 '+s+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 if(edge){c.strokeStyle=edge;c.lineWidth=s*.22;c.strokeText(t,x,y)}
 c.fillStyle=col;c.fillText(t,x,y)
}
function disk(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function poly(a,color){c.fillStyle=color;c.beginPath();for(let p of a)c.lineTo(...p);c.closePath();c.fill()}
function house(X,Y,col,level,sector){
 c.save();c.translate(X,Y);c.scale(u*.7,u*.7);
 let h=.21+level*.102;
 poly([[-.26,-.14],[0,0],[0,-h],[0,-h-.33],[-.26,-h-.13]],'#fff9dd');
 poly([[.26,-.14],[0,0],[0,-h-.24],[.26,-h-.13]],'#bdcedc');
 for(let j=0;j<=level;j++){round(-.19,-.18-.1*j,.09,.062,.012,'#406b8f');round(.087,-.18-.1*j,.092,.062,.012,'#395274')}
 poly([[-.33,-.13-h],[-.12,-.35-h],[.34,-.16-h],[.04,-h]],City.colors[sector]);
 poly([[-.12,-.35-h],[.138,-.44-h],[.34,-.16-h]],'#ffe594');round(-.23,-.112,.43,.08,.015,col);
 if(u>36)text(City.sectors[sector][0],0,-h-.164,.22,'white','#244477');c.restore()
}
// Draw a playable road even if the background request stalls or fails.
function roadBed(t,i){
 const [X,Y]=xy(i);if(X<-u||Y<-u||X>W+u||Y>H+u)return;
 c.save();c.translate(X,Y);c.scale(u,u*.625);c.rotate(Math.PI*.25);
 round(-.49,-.49,.98,.98,.09,'#4d486f');
 round(-.47,-.47,.94,.94,.08,t.sector<0?'#129587':'#918bb2');
 if(t.sector>=0)round(-.13,-.07,.26,.14,.02,'#fff8df');
 c.restore()
}
function tile(t,i){
 let [X,Y]=xy(i);if(X<-3*u||Y<-3*u||X>W+3*u||Y>H+3*u)return;
 let plot=game.plots[i],owner=game.players.findIndex(p=>p.id===plot.owner),color=City.colors[t.sector],occupied=owner!==-1;
 if(mark===i||occupied){c.save();c.translate(X,Y);c.scale(u,u*.625);c.rotate(Math.PI*.25);c.lineWidth=.064;c.strokeStyle=mark===i?'#ffee32':palette[game.players[owner]?.avatar];c.beginPath();c.roundRect(-.44,-.44,.88,.88,.075);c.stroke();c.restore()}
 if(t.sector<0){
 const sig={'机会':'?','风云':'!','银行':'￥','金库':'$','医院':'+','地铁':'M','嘉年华':'★','交易所':'↗','商店':'券','起点':'GO'}[t.name];
 text(sig,X,Y-u*.047,.292*u,'white','#00000021');
 if(u>41)text(t.name,X,Y+.155*u,u*.14,'#ffffff','#00234947')
 }else{
 let lot=t.lot,A=cx+((lot.x-lot.z)*Math.SQRT1_2-x)*u,D=cy+((lot.x+lot.z)*Math.SQRT1_2*.625-.09-y)*u;
 const tint=palette[game.players[owner]?.avatar];
 if(occupied){
  if(Models&&u>=36){parcels.push([i,t,A,D,u,plot.level,tint]);signs.push([A,D-.28*u,i])}else house(A,D,tint,plot.level,t.sector)
  round(X-.265*u,Y-.096*u,.53*u,.206*u,.08*u,tint);
  text(plot.until>game.tick?'停业':City.rent(game,i),X,Y+.014*u,.14*u,'#fff')
 }else if(u>=54){
  c.save();c.translate(A,D);
  c.fillStyle='#27305032';c.beginPath();c.ellipse(0,.04*u,.24*u,.09*u,0,0,Math.PI*2);c.fill();
  for(let d of [-1,1]){round(d*.128*u-.023*u,-.25*u,.046*u,.288*u,.014*u,'#8f5f35')}
  const w=.56*u;
  round(-w/2,-.509*u,w,.395*u,.045*u,'#815630');
  round(-w/2+.012*u,-.505*u,w-.024*u,.361*u,.037*u,'#fff5d9');
  round(-w*.47,-.493*u,w*.94,.05*u,.022*u,color);
  text(t.name,0,-.356*u,.134*u,'#543b2b');text('¥'+City.value(game,i),0,-.218*u,.107*u,'#8f532a');
  if(t.big)text('★',-.25*u,-.46*u,.156*u,'#ffb800','#fff');
  c.restore();signs.push([A,D-.3*u,i])
 }else disk(A,D,.093*u,color);
 if(zoom){
  let a=(A-X),b=D-Y,theta=Math.atan2(b,a);c.save();c.translate(X,Y);c.rotate(theta);let dist=.26*u;
  poly([[dist+u*.055,0],[dist-u*.035,-.054*u],[dist-u*.035,.054*u]],occupied?tint:color);c.restore()
 }
 }
 if(plot.sign&&plot.until<=game.tick){
  const w=clamp(.46*u,17,64),h=w*.45;
  round(X-w/2,Y-.235*u-h*.57,w,h,3,'#f94642');
  text('截停',X,Y-.235*u,h*.81,'white')
 }
 if(game.blocks.includes(i)){round(X-.34*u,Y-.12*u,.68*u,.17*u,.05*u,'#e33c20');text('路障',X,Y-.045*u,.14*u,'#fff')}
}
// The chest uses the same world projection as the road and players.
function treasure(t){
 const i=City.target(game);if(i<0)return;
 let [a,b]=xy(i),held=game.chest.holder;
 if(move?.id===held&&move.progress<move.ids.length-1)return;
 const r=clamp(u*.205,9,28),y=b-(held?u*1.17:.23*u)-3*Math.sin(t*4);
 c.save();
 c.translate(a,b);c.scale(1,.57);
 for(let j=0;j<2;j++){
  let q=(t*1.08+j*.5)%1;
  c.globalAlpha=1-q;c.beginPath();c.arc(0,0,(1+q*1.45)*r,0,Math.PI*2);c.lineWidth=3;c.strokeStyle='#ffe831';c.stroke()
 }
 c.restore();c.save();c.translate(a,y);c.scale(r,r);
 c.shadowColor='#ffbe12';c.shadowBlur=10;
 round(-1,-.78,2,1.53,.24,'#74311d');c.shadowBlur=0;
 round(-.89,-.68,1.78,1.29,.18,'#ffa110');
 round(-.78,-.53,1.56,1.02,.12,'#db4532');
 for(const d of [-.61,.45])round(d,-.65,.16,1.22,.055,'#ffe375');
 round(-.94,-.16,1.88,.22,.04,'#75341e');round(-.92,-.22,1.84,.15,.04,'#ffdb36');
 round(-.25,-.25,.5,.54,.06,'#fffd84');disk(0,0,.1,'#612a23');
 for(let j=0;j<3;j++){
  const x=[-1.16,.92,.44][j],h=[-.4,-.82,-1.24][j],w=.18+.1*Math.sin(t*6+j*2);
  poly([[x,h-w*1.45],[x+w*.32,h-w*.29],[x+w,h],[x+w*.27,h+w*.3],[x,h+w*1.45],[x-w*.29,h+w*.28],[x-w,h],[x-w*.3,h-w*.3]],'#fffbc7')
 }
 c.restore()
}
function token(p,i,X,Y,active,t,count){
 let R=Math.max(zoom?.19*u:7,7)*(active?1.26:1);
 if(Models&&u>32){
 let size=u*(active?.49:.422),walk=move?.id===p.id&&move.progress>0;
 if(!walk&&count>1)size*=count>6?.48:count>4?.61:count>2?.72:.84;
 let clr=palette[p.avatar];c.save();c.translate(X,Y);
 c.fillStyle='#18294b61';c.beginPath();c.ellipse(0,0,size*.73,size*.25,0,0,Math.PI*2);c.fill();
 c.lineWidth=active?4:2;c.strokeStyle=clr;c.stroke();
 if(active&&game.chest?.holder!==p.id){let top=-size*(p.avatar===5?2.17:2.02)-5+Math.sin(t*4)*4;
 poly([[-9,top-11],[9,top-11],[0,top+2]],'#994619');
 poly([[-9,top-14],[9,top-14],[0,top-1]],'#ffe137')}
 c.restore();tokens.push([p.avatar,X,Y,size,walk?yaw:(i%2?-.285:.29),walk?move.progress:0]);return
 }
 if(count>1)R*=count>6?.52:count>3?.66:.81;
 c.save();c.translate(X,Y);c.fillStyle='#0a295146';c.beginPath();c.ellipse(0,0,R*.97,R*.27,0,0,Math.PI*2);c.fill();
 let clr=palette[p.avatar];
 poly([[-R*.6,-R*.82],[0,0],[R*.6,-R*.82]],clr);
 c.translate(0,-R*1.24);disk(0,0,R*1.1,active?'#ffc700':'#fff');disk(0,0,R,clr);
 c.save();c.beginPath();c.arc(0,0,R*.84,0,Math.PI*2);c.clip();
 if(faces.complete&&faces.naturalWidth)c.drawImage(faces,p.avatar%4*192,Math.floor(p.avatar/4)*192,192,192,-R*.84,-R*.84,R*1.68,R*1.68);c.restore();
 if(active&&zoom&&R>11){let n=p.id===me?'我':p.name.slice(0,5),f=clamp(u*.14,11,16),w=f*(n.length+1.2);round(-w*.5,-R*1.26-f*1.39,w,f*1.35,f*.5,clr);text(n,0,-R*1.26-f*.7,f,'#fff')}
 c.restore()
}
function render(now){
 requestAnimationFrame(render);if(!game||now-was<(move?12:25)||document.hidden)return;
 let dt=clamp((now-was)/1000,.01,.1);was=now;
 let t=now/1000,trav;
 if(move){
 let a=clamp((now-move.start)/move.step,0,move.ids.length-1),k=Math.floor(a),start=coords[move.ids[k]],end=coords[move.ids[k+1]]||start;
 move.progress=a;
 yaw=Math.atan2(end[0]-start[0],(end[1]-start[1])/.625);trav=[lerp(start[0],end[0],a-k),lerp(start[1],end[1],a-k)];
 if(!manual&&zoom)point(...trav);
 if(k>=move.ids.length-1)move=null
 }
 let stay=!manual&&now<defer;
 x=lerp(x,stay?held[0]:dx,1-Math.exp(-dt*9));y=lerp(y,stay?held[1]:dy,1-Math.exp(-dt*9));
 c.clearRect(0,0,W,H);
 if(!upgrading&&(fast.complete||now>1600)){upgrading=true;requestAnimationFrame(upgrade)}
 if(!surface||(13+x)*u<cx||(13-x)*u<W-cx||(9+y)*u<cy||(9-y)*u<H-cy)for(let i=0;i<180;i++){
  let a=((i*337.7+t*5)%W),b=(i*97.1%H);
  round(a,b,9+Math.sin(t+i)*6,2,1,'#ecffff50');
 }
 if(surface){
  // Clip in source space before resampling the 3328 x 2304 image.
  const left=cx-(13+x)*u,top=cy-(9+y)*u;
  const a=Math.max(0,left),b=Math.max(0,top),w=Math.min(W,left+26*u)-a,h=Math.min(H,top+18*u)-b;
  const sx=surface.naturalWidth/(26*u),sy=surface.naturalHeight/(18*u);
  if(w>0&&h>0)c.drawImage(surface,(a-left)*sx,(b-top)*sy,w*sx,h*sy,a,b,w,h)
 }
 else tiles.forEach(roadBed);
 if(fast.isConnected&&(surface||fast.complete))fast.remove();
 tokens=[];parcels=[];signs=[];tiles.forEach(tile);
 if(game.running&&game.phase==='roll'&&!move&&u>30){
  const p=game.players[game.turn],next=City.routes(game,p,1)[0][0];
  const [ax,ay]=xy(p.pos),[bx,by]=xy(next);
  const k=.64+.05*Math.sin(t*5);
  c.save();c.translate(ax+(bx-ax)*k,ay+(by-ay)*k);c.rotate(Math.atan2(by-ay,bx-ax));
  for(const d of [1,.72]){
   const r=clamp(.17*u,8,23)*d;
   poly([[-.73*r,-.78*r],[.12*r,-.78*r],[.89*r,0],[.12*r,.78*r],[-.73*r,.78*r],[0,0]],d===1?'#164877':'#fff769')
  }
  c.restore()
 }
 treasure(t);
 if(game.phase==='route'&&now>=showPaths){
 game.ways.forEach((path,j)=>{
  let col=['#0576ff','#fa5279','#8b43ec','#0c9d80','#e89c0b'][j%5];
  c.strokeStyle=col;c.lineWidth=clamp(.064*u,2,8);c.lineJoin='round';c.setLineDash([.1*u,.064*u]);
  c.beginPath();c.moveTo(...xy(game.dice.from));for(let i of path)c.lineTo(...xy(i));c.stroke();c.setLineDash([]);
  let [X,Y]=xy(path.at(-1));disk(X,Y,Math.max(11,u*.23),'white');disk(X,Y,Math.max(9,u*.2),col);text(j+1,X,Y,Math.max(12,u*.24),'#fff')
 })
 }
 let groups={};game.players.forEach((p,i)=>{if(!p.out)(groups[move?.id===p.id&&move.progress<.5?move.ids[0]:p.pos]??=[]).push(i)});
 for(let ids of Object.values(groups)){
 ids.sort((a,b)=>(a===game.turn)-(b===game.turn));
 ids.forEach((i,k)=>{
  let p=game.players[i],[X,Y]=xy(p.pos);
  let [ox,oy]=seatOffset(ids.length,k);
  if(move?.id===p.id){
   let a=move.progress,out=Math.max(0,1-a*1.6),into=Math.max(0,1-(move.ids.length-1-a)*1.6);
   X=cx+(trav[0]-x+out*move.ox+into*ox)*u;Y=cy+(trav[1]-y+out*move.oy+into*oy)*u;
   if(a>0){
    let f=a%1;
    for(let j=0;j<3;j++)disk(X-u*(.15+.42*f)*Math.sin(yaw)+u*(j-1)*.09,Y-u*(.12+.26*f)*Math.cos(yaw)-u*j*f*.11,u*.055*(1-f),'#fff5cebf');
    let top=Y-u*1.31;
    disk(X,top,Math.max(10,u*.126),'#234578');text(move.ids.length-1-Math.floor(a),X,top,Math.max(12,u*.16),'white')
   }
  }else{X+=ox*u;Y+=oy*u}
  token(p,i,X,Y,i===game.turn,t,ids.length)
 })
 }
 Models?.draw(t,tokens,parcels);
 if(firstArt&&surface){firstArt=false;performance.mark('tycoon-art')}
 if(firstHD&&surface===base){firstHD=false;performance.mark('tycoon-hd')}
 if(firstModel&&Models&&tokens.length){firstModel=false;performance.mark('tycoon-model')}
 if(firstFrame){firstFrame=false;performance.mark("tycoon-board")}
}
const pointers=new Map();
function gesture(){
 const [a,b]=pointers.values();
 return [Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2]
}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);drag={sx:e.clientX,sy:e.clientY,x,y,moved:pointers.size>1}};
cv.onpointermove=e=>{
 if(!drag||!pointers.has(e.pointerId))return;
 const prev=pointers.size===2?gesture():null;pointers.set(e.pointerId,e);
 if(prev){
  const [d,mx,my]=gesture();
  if(prev[0]>1&&d>1)magnify(d/prev[0],prev[1],prev[2],mx,my);
  drag.moved=true;return
 }
 let a=e.clientX-drag.sx,b=e.clientY-drag.sy;
 if(Math.hypot(a,b)>6){manual=true;drag.moved=true;point(drag.x-a/u,drag.y-b/u);x=dx;y=dy}
};
cv.onpointerup=e=>{
 pointers.delete(e.pointerId);
 if(drag&&!drag.moved){
 let spot=signs.find(([X,Y])=>Math.abs(e.clientX-X)<u*.29&&Math.abs(e.clientY-Y)<u*.21);
 let i=spot?spot[2]:tiles.findIndex((_,i)=>{let [a,b]=xy(i);return Math.abs(a-e.clientX)+Math.abs(b-e.clientY)/.625<u*.7});
 if(i!==-1){let j=game.phase==='route'?game.ways.findIndex(p=>p.at(-1)===i):-1;window.selectTile(i,j)}
 }
 const rem=pointers.values().next().value;drag=rem?{sx:rem.clientX,sy:rem.clientY,x,y,moved:true}:null
};
cv.onpointercancel=()=>{pointers.clear();drag=null};
cv.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.87:1.15,e.clientX,e.clientY)};
window.addEventListener('resize',layout);layout();requestAnimationFrame(render);
return {set,scale,focus,find:i=>{focus(i);mark=i}}
})();
