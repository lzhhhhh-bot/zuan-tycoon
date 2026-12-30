'use strict';
const lines=['这块地我要了！','房租打个折呗','你管这叫公平交易？','让我再贷一笔','有人跟我一起做空吗？','这波血赚！','股市有风险啊','想买哪家？开个价','房东来收租了','我对钱没兴趣'];
const City=(()=>{
const LIMIT=10,rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)];
const names=['米骚瑞','金发仔','鬼笑笑','汤姆','小雨鸭','毛帽哥','小企鹅','鼠掌柜','猪大亨','狐老板'];
const sectors=['餐饮','娱乐','科技','物流','金融','文旅'],colors=['#ff7e4b','#b37af5','#268bff','#00bb9c','#ef526e','#fbb829'];
const stocks=['金勺餐饮','星光娱乐','芯海科技','海鸥速运','金港银行','晴空旅业'];
const tiles=[],byKey={};
function add(x,z){
 const key=x+','+z;if(byKey[key]!=null)return byKey[key];
 const i=tiles.length;tiles.push({x,z,links:[],sector:-1,price:0});byKey[key]=i;return i
}
function road(...pts){
 let [x,z]=pts[0],prev=add(x,z);
 for(let [a,b] of pts.slice(1)){
  while(x!==a||z!==b){
   x+=Math.sign(a-x);z+=Math.sign(b-z);
   let i=add(x,z);tiles[prev].links.push(i);tiles[i].links.push(prev);prev=i;
  }
 }
}
// One continuous waterfront loop, with no inner roads or junctions.
road([0,5],[-3,5],[-3,6],[-5,6],[-5,4],[-6,4],[-6,1],[-5,1],[-5,-1],[-6,-1],[-6,-5],[-3,-5],[-3,-6],[2,-6],[2,-5],[5,-5],[5,-4],[6,-4],[6,0],[5,0],[5,4],[3,4],[3,5],[0,5]);
const special={'0,5':'起点','-5,6':'金库','-6,4':'风云','-5,0':'商店','-6,-3':'地铁',
 '-6,-5':'银行','-3,-6':'机会','0,-6':'医院','5,-5':'交易所','6,-3':'风云','5,0':'商店','5,4':'嘉年华','3,5':'地铁'};
const titles=['小馆 茶楼 酒庄 火锅 烤肉 夜市 甜品 咖啡 西餐 餐厅','影院 剧场 乐园 舞厅 歌城 电玩 球馆 影城 秀场 画廊','芯厂 云端 电讯 光电 智造 数码 航天 网络 软件 电池','水运 船厂 快递 航空 货站 仓库 邮局 码头 车站 海运','信托 基金 保险 金行 证券 投行 珠宝 当铺 金库 财团','旅馆 景区 民宿 酒店 温泉 海滩 展馆 游轮 花园 客栈'].map(s=>s.split(' '));
let ordinal=Array(6).fill(0);
tiles.forEach((t,i)=>{
 let {x,z}=t,name=special[x+','+z];if(name){t.name=name;return}
 let k=z<-2?(x<0?4:1):z>2?(x<0?0:5):x<0?2:3;
 if(ordinal[k]>=20)k=ordinal.indexOf(Math.min(...ordinal));
 t.sector=k;let v=ordinal[k]++;t.name=(v>=10?'新':'')+titles[k][v%10];t.price=600+k*90+(i%4)*100;t.big=(i%7===1||i===3||i===63);
 if(t.big)t.price+=400
});
// Allocate individual roadside footprints, including waterfront piers.
const taken=new Set();
const parks=[[-2.25,1.6,.96,1.06],[2.78,-1.4,.96,.78],[4.2,1.76,1.15,.84],[1.96,1.95,.73,.73],[-3.4,-1.52,1.22,.91],[-13.9,-1,1.27,1.66],[6.32,6.44,1.6,1.8],[-11,-1,1,1],[11,-1.87,.8,.8],[14,-1,.86,1.72]];
function spots(t){
 let opts=[];
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
 let x=t.x+a,z=t.z+b,dist=Math.hypot(a,b);
 if(dist>2.25||byKey[x+','+z]!=null||Math.abs(x)>17||Math.abs(z)>8)continue;
 let big=parks.some(([px,pz,w,h])=>Math.abs(x-px)<w&&Math.abs(z-pz)<h);
 let water=Math.abs(z)===3||Math.abs(x)===9;
 let score=dist*2+Math.max(0,a+b)*.16+(big?5:0)+(water?1:0);
 opts.push({x,z,score,big,water});
 }
 return opts.sort((a,b)=>a.score-b.score)
}
const reservations=new Map();
function reserve(t,seen,cap){
 for(let p of t.opts){
 let key=p.x+','+p.z;
 if(seen.has(key)||p.big||Math.hypot(p.x-t.x,p.z-t.z)>cap)continue;
 seen.add(key);let other=reservations.get(key);
 if(!other||reserve(other,seen,cap)){reservations.set(key,t);t.lot=p;return true}
 }
}
let lots=tiles.filter(t=>t.price);
for(let t of lots)t.opts=spots(t);
lots.sort((a,b)=>a.opts.filter(p=>p.score<=3).length-b.opts.filter(p=>p.score<=3).length);
for(let cap of [1,1.42,2,2.25])for(let t of lots)if(!t.lot)reserve(t,new Set(),cap);
for(let t of lots){if(!t.lot)throw Error(t.name);delete t.opts}
// All distances count actual road edges. The grappling hook can work backwards too.
const step=(i,n)=>((i+n)%tiles.length+tiles.length)%tiles.length;
function heading(p){return p.prev===step(p.pos,1)?-1:1}
const distance=tiles.map((_,start)=>{
 const d=tiles.map(()=>Infinity),queue=[start];d[start]=0;
 for(const i of queue)for(const n of tiles[i].links)if(d[n]===Infinity){d[n]=d[i]+1;queue.push(n)}
 return d
});
function dropChest(g){
 const live=g.players.filter(p=>!p.out);
 let best=-Infinity,tile;
 tiles.forEach((t,i)=>{
  if(!t.price||live.some(p=>p.pos===i))return;
  const score=live.reduce((s,p)=>{
   const ahead=step(0,(i-p.pos)*heading(p));
   return s+Math.max(0,6-Math.abs(3-ahead))
  },0)+Math.random()*.9;
  if(score>best){best=score;tile=i}
 });
 g.chest={tile,holder:null,prize:800}
}
function target(g){
 const box=g.chest;
 if(!box)return -1;
 return box.holder?g.players.find(p=>p.id===box.holder)?.pos??-1:box.tile
}
function grab(g,p){
 const b=g.chest,old=g.players.find(q=>q.id===b.holder);
 if(old)b.prize=Math.min(1600,b.prize+200);
 b.holder=p.id;
 return (old?'从'+old.name+'手中截走':'拿到了')+'金箱，守到下回合领 '+b.prize+' 金！'
}
function hookable(g,p){
 const i=target(g);
 return i>=0&&p.id!==g.chest.holder&&distance[p.pos][i]<=3
}
function draws(p){
 if(p.hand.length>=5)return '';
 const k=rand(cards.length);p.hand.push(k);return '抽到「'+cards[k][0]+'」。'
}
function attracts(g,p,i){
 const t=g.plots[i];
 return !!(t.sign&&t.owner&&t.owner!==p.id&&t.until<=g.tick)
}
function stops(g,p,i){return !g.rush&&(g.blocks.includes(i)||attracts(g,p,i))}
function sign(g,p,i){
 for(const t of g.plots)if(t.owner===p.id)delete t.sign;
 g.plots[i].sign=true;
}
function routes(g,p,n){
 const dir=heading(p)*(g.fixedBack!=null?-1:1),path=[];
 for(let k=1;k<=n;k++){
  const i=step(p.pos,k*dir);path.push(i);
  if(stops(g,p,i))break
 }
 return [path]
}
function aim(g,p,path){
 let i=path.at(-1),t=tiles[i],o=g.plots[i].owner,b=target(g);
 let score=o===p.id?460:o?(p.shield?220:-rent(g,i)):t.price?395:t.name==='医院'?-cost(g,350):350;
 if(b>=0&&g.chest.holder!==p.id)score+=path.includes(b)?g.chest.prize+280:Math.max(0,6-distance[i][b])*55;
 return score+rand(210)
}
const cards=[
 ['遥控骰','这次自己选 1～6 点。'],['免租券','抵消下一次过路费，直到触发。'],['商业间谍','提前查看一家公司的下次行情，再获一次交易机会。'],['利空爆料','指定股票立即下跌 25%，可以先做空。'],['停业整顿','对手一家产业停收租金，持续一圈回合。'],['拉升股价','指定股票立即上涨 25%。'],['顺手牵羊','抽走一名对手的一张道具卡。'],['工程队','自家一家产业免费升一级。'],['路障','放在任一地块，下一位经过的玩家会被迫停下。'],['转向卡','原路掉头，避开对手的地盘。'],
 ['揽客招牌','选一家营业中的自家店。下一位路过的对手必须停车结算，每人限一块招牌。'],
 ['冲关快车','本次掷骰无视沿途路障和招牌。落在对手地上仍付租。'],
 ['隔空飞爪','隔 3 格以内勾走金箱，连其他玩家手里的也能抢。守到下回合才兑现。']
];
function fresh(){return {chest:null,blocks:[],ways:[],players:[],running:false,phase:'lobby',revision:0,seq:0,chat:[],log:[],round:0,turn:0,plots:tiles.map(()=>({owner:null,level:0,until:0})),quotes:stocks.map(()=>100),last:stocks.map(()=>0),history:[]}}
function log(g,text){g.log.unshift({n:++g.seq,text});g.log.length=Math.min(28,g.log.length)}
function seat(g,id,name,bot=false){
 if(g.running||g.players.length>=LIMIT||g.players.some(p=>p.id===id))return false;
 g.players.push({id,name,bot,online:!bot,avatar:names.findIndex((_,a)=>!g.players.some(q=>q.avatar===a)),cash:6500,pos:0,shares:stocks.map(()=>0),debt:0,hand:[],out:false});return true
}
function reset(g){
 let humans=g.players.filter(p=>!p.bot),rev=g.revision+1;
 Object.assign(g,fresh(),{players:humans,revision:rev,offer:null,dice:null});
 humans.forEach((p,i)=>Object.assign(p,{pos:0,prev:null,opened:false,place:null,out:false,hand:[],shares:stocks.map(()=>0),debt:0,cash:6500,shield:false,short:null,secret:null}));
}
function vacate(g,id,reason){
 let p=g.players.find(p=>p.id===id);if(!p)return false;
 if(g.running||g.phase==='result'){Object.assign(p,{bot:true,departed:true,online:false,mic:false,voice:''})}
 else g.players.splice(g.players.indexOf(p),1);
 log(g,p.name+' · '+reason+(g.running?'，电脑接手':''));return true
}
function start(g,solo,count){
 if(g.running||g.phase!=='lobby'||(!solo&&g.players.filter(p=>p.online).length<2))return false;
 count=Math.max(g.players.length,Math.min(10,Math.max(4,Number.isInteger(count)?count:4)));
 while(g.players.length<count){let n=g.players.length;seat(g,'cpu'+n,names.find((_,a)=>!g.players.some(q=>q.avatar===a)),true)}
 g.players.forEach(p=>{p.hand=[p.bot?pick([0,0,8,1,11]):0,pick([1,7,8,9,11])];p.shield=false});
 g.running=true;g.round=1;g.tick=0;g.players.forEach(p=>p.prev=tiles.length-1);
 g.quotes=[80,95,110,90,125,100];g.future=forecast();g.series='local';dropChest(g);log(g,'开市！经过金箱就能夺宝，首店自带揽客招牌。');begin(g);return true
}
function actor(g){return g.players[g.phase==='offer'?g.offer.to:g.turn]}
// Count completed rounds only. Use integer percentages to keep every client in sync.
const tier=g=>Math.max(0,Math.floor((g.round-1)/5));
const inflation=g=>100+10*tier(g);
const cost=(g,base)=>Math.round(base*inflation(g)/100);
const allowance=g=>380-200*tier(g);
const value=(g,i)=>cost(g,tiles[i].price+g.plots[i].level*600);
function worth(g,p){return p.out?0:p.cash-p.debt+p.shares.reduce((a,n,i)=>a+n*g.quotes[i],0)+g.plots.reduce((a,t,i)=>a+(t.owner===p.id?value(g,i):0),0)+(p.short?(p.short.price*2-g.quotes[p.short.i])*p.short.n:0)}
function rent(g,i){
 let t=g.plots[i],sector=tiles[i].sector;if(!t.owner||t.until>g.tick)return 0;
 let n=g.plots.filter((r,k)=>r.owner===t.owner&&tiles[k].sector===sector).length;
 return cost(g,(tiles[i].price*.36+(tiles[i].big?440:290)*t.level)*[0,1,1.5,2.3,2.6][Math.min(n,4)]*Math.min(1.6,Math.max(.6,g.quotes[sector]/100)))
}
function pay(g,p,n,to){
 if(p.cash<n){
  for(let j=0;j<6&&p.cash<n;j++){
   const sell=Math.min(p.shares[j],Math.ceil((n-p.cash)/g.quotes[j]));if(sell){p.shares[j]-=sell;p.cash+=sell*g.quotes[j];log(g,p.name+' 卖出 '+sell+' 股'+stocks[j]+'补款')}
  }
  while(p.cash<n){
   let i=g.plots.findIndex(x=>x.owner===p.id);if(i<0)break;
   p.cash+=Math.round(value(g,i)*.75);g.plots[i]={owner:null,level:0,until:0};log(g,p.name+' 折价卖出了'+tiles[i].name)
  }
 }
 let real=Math.min(p.cash,n);p.cash-=real;if(to)to.cash+=real;
 if(real<n){
  if(g.chest?.holder===p.id){g.chest.holder=null;g.chest.tile=p.pos}
  p.place=g.players.filter(q=>!q.out).length;p.out=true;p.short=null;log(g,p.name+' 资不抵债，退出竞争')}
 return real
}
function forecast(){return stocks.map(()=>pick([-25,-15,-10,-5,5,10,15,25]))}
function price(g,i,by){let old=g.quotes[i];g.quotes[i]=Math.min(380,Math.max(25,Math.round(old*(100+by)/100)));g.last[i]=Math.round((g.quotes[i]/old-1)*100)}
function market(g){
 let crisis=g.round%5===0?pick([-22,-16,18]):0;
 g.quotes.forEach((_,i)=>price(g,i,g.future[i]+crisis));g.future=forecast();
 log(g,crisis?'市场震荡，全行业额外'+(crisis>0?'+':'')+crisis+'%':'行情刷新 · '+stocks[g.quotes.indexOf(Math.max(...g.quotes))]+'领跑股价');
 // If several players cannot pay this round, settle the lowest net worth first.
 const active=g.players.filter(p=>!p.out).sort((a,b)=>worth(g,a)-worth(g,b));
 const net=allowance(g);
 for(let p of active){
  if(g.players.filter(q=>!q.out).length===1)break;
  p.secret=null;
  if(p.short){let {i,n,price:old}=p.short;p.short=null;let gain=(old-g.quotes[i])*n;p.cash+=old*n;log(g,p.name+' 做空'+stocks[i]+'结算 '+(gain>=0?'+':'')+gain);if(gain<0)pay(g,p,-gain);else p.cash+=gain}
  if(p.out)continue;
  if(p.debt)pay(g,p,100);
  if(!p.out){if(net<0)pay(g,p,-net);else p.cash+=net}
 }
}
function begin(g){
 g.phase='roll';g.revision++;g.trades=1;g.cardUsed=false;g.negotiated=false;g.loanUsed=false;g.offer=null;g.fixed=null;g.fixedBack=null;g.event='';
 const p=actor(g);
 g.rush=false;
 if(g.round>1&&g.round%2===1)draws(p);
 if(g.chest?.holder===p.id){
  const prize=g.chest.prize;g.chest=null;p.cash+=prize;
  log(g,p.name+' 守住金箱，领走 '+prize+' 金！'+draws(p))
 }
}
function end(g){
 g.running=false;g.phase='result';g.revision++;g.offer=null;log(g,g.players.find(p=>!p.out).name+' 坚持到了最后，赢得本局！')
}
function next(g){
 if(g.players.filter(p=>!p.out).length<=1)return end(g);
 do{
  g.tick++;g.turn++;
  if(g.turn===g.players.length){
   g.turn=0;market(g);if(g.players.filter(p=>!p.out).length<=1)return end(g);
   g.round++;
   if(!g.chest)dropChest(g);
   if((g.round-1)%5===0)log(g,'物价涨至 '+inflation(g)+'% · 每轮津贴抵扣开销后 '+(allowance(g)>=0?'+':'')+allowance(g)+' 金');
  }
 }while(g.players[g.turn].out);
 begin(g)
}
function roll(g,p){
 let n=g.fixed||1+rand(6),from=p.pos;
 g.dice={from,n,id:p.id,tick:g.tick,path:[]};
 g.ways=routes(g,p,n);g.dice.fork=g.ways.length>1;
 if(g.ways.length===1)return travel(g,p,0);
 g.phase='route';g.revision++
}
function travel(g,p,j){
 let path=g.ways[j],{n,from}=g.dice;p.pos=path.at(-1);p.prev=path.at(-2)??from;
 g.dice.path=path;g.ways=[];g.shopped=false;g.ridden=false;
 let i=p.pos,t=g.plots[i],info=tiles[i],other=g.players.find(v=>v.id===t.owner);
 g.phase='land';g.revision++;
 let note='';
 if(g.chest&&g.chest.holder!==p.id&&path.includes(target(g)))note+=grab(g,p);
 if(!g.rush&&attracts(g,p,i)){delete t.sign;note+='被'+other.name+'的招牌截停！'}
 if(!g.rush&&g.blocks.includes(i)){g.blocks.splice(g.blocks.indexOf(i),1);note+='遇到路障，强制停车。'}
 if(path.includes(0)){p.cash+=1300;note+='经过起点 +1300。'}
 if(info.sector>=0){
  if(!other)note+='这里还没有主人，可以买下它。';
  else if(other===p)note+='自家产业，可以扩建。';
  else if(!rent(g,i))note+='正在停业，免收租金。';
  else if(p.shield){p.shield=false;note+='免租券生效！'}
  else{let amt=pay(g,p,rent(g,i),other);note+='付给'+other.name+'租金 '+amt+'。'}
 }else if(info.name==='机会'||info.name==='嘉年华'){
  if(p.hand.length<5){note+=draws(p)}else{note+='手牌已满，折现 500。';p.cash+=500}
  if(info.name==='嘉年华'){p.cash+=400;note+='嘉年华奖金 +400。'}
  }else if(info.name==='地铁'){note+='可花 '+cost(g,250)+' 金换乘到其他地铁站。'}else if(info.name==='医院'){note+='体检收费 '+pay(g,p,cost(g,350))+'，送一张免租保障。';p.shield=true}
 else if(info.name==='商店'){note+='本回合可花 '+cost(g,350)+' 金买一张指定卡。'}
 else if(info.name==='银行'){p.cash+=500;note+='储蓄利息 +500。';if(p.debt){p.debt=Math.max(0,p.debt-500);note+='另免除 500 贷款。'}}
 else if(info.name==='金库'){p.cash+=950;note+='金库分红 +950。'}
 else if(info.name==='交易所'){p.cash+=550;g.trades+=2;note+='分红 +550，额外交易两次。'}
 else if(i!==0){
  let ev=rand(5),k=rand(6);
  if(ev===0){p.cash+=900;note+='中了城市大奖 +900。'}
  if(ev===1){note+='设备故障，花费 '+pay(g,p,cost(g,400))+'。'}
  if(ev===2||ev===3){price(g,k,ev===2?35:-35);note+=stocks[k]+(ev===2?'获大单，涨':'遭退单，跌')+'35%。'}
  if(ev===4){for(let q of g.players)if(!q.out)q.cash+=450;note+='消费补贴，全员 +450。'}
 }
 g.event=note;log(g,p.name+' 掷出 '+n+' · '+info.name+'，'+note)
 if(p.out)next(g)
}
function buyCost(g,p){
 let i=p.pos,t=g.plots[i];return !t.owner?value(g,i):t.owner===p.id?(t.level<3?cost(g,600):0):Math.round(value(g,i)*1.65)
}
function land(g,p,buy){
 if(buy){
  let i=p.pos,t=g.plots[i],n=buyCost(g,p);if(!n||p.cash<n||p.out)return false;
  let q=g.players.find(a=>a.id===t.owner);p.cash-=n;
  if(q===p)t.level++;
  else{if(q)q.cash+=n;t.owner=p.id;t.until=0;delete t.sign;
   if(!p.opened){p.opened=true;sign(g,p,i)}
  }
  log(g,p.name+' 花 '+n+(q===p?' 扩建':q?' 强购':' 买下')+tiles[i].name)
 }
 next(g);return true
}
function card(g,p,m){
 let k=p.hand[m.slot],i=m.i,t=g.plots[i],q=g.players[i];
 if(g.cardUsed||!Number.isInteger(m.slot)||!Number.isInteger(i)||k==null)return false;
 if(k===10){if(t?.owner!==p.id||t.sign||t.until>g.tick)return false;sign(g,p,i)}
 if(k===11)g.rush=true;
 if(k===12){if(!hookable(g,p))return false;log(g,p.name+' '+grab(g,p))}
 if(k===8){if(!t||g.blocks.includes(i)||i===0)return false;g.blocks.push(i)}
 if(k===9){if(p.prev==null)return false;g.fixedBack=p.prev}
 if(k===0){if(i<1||i>6)return false;g.fixed=i}
 if(k===1){if(p.shield)return false;p.shield=true}
 if(k===2||k===3||k===5){
  if(!stocks[i])return false;
  if(k===2){p.secret={i,pct:g.future[i]};g.trades++}else price(g,i,k===3?-25:25)
 }
 if(k===4){if(!t?.owner||t.owner===p.id)return false;t.until=g.tick+g.players.length}
 if(k===6){if(!q||q===p||q.out||!q.hand.length)return false;p.hand.push(...q.hand.splice(rand(q.hand.length),1))}
 if(k===7){if(t?.owner!==p.id||t.level>=3)return false;t.level++}
 p.hand.splice(m.slot,1);g.cardUsed=true;log(g,p.name+' 使用了'+cards[k][0]+([3,5].includes(k)?' · '+stocks[i]:'')+([4,7,10].includes(k)?' · '+tiles[i].name:''));return true
}
function deal(g,ok){
 let {i,to,price:cost}=g.offer,q=g.players[g.offer.seller],p=g.players[g.turn];
 if(ok&&p.cash>=cost&&g.plots[i].owner===q.id){p.cash-=cost;q.cash+=cost;g.plots[i].owner=p.id;delete g.plots[i].sign;log(g,p.name+' 与'+q.name+'私下成交 · '+tiles[i].name)}
 else log(g,'收购谈判未能达成。');
 g.phase='roll';g.offer=null;g.revision++;return true
}
function move(g,p,m){
 if(!g.running||actor(g)!==p||!m)return false;
 let {a,i,n}=m;
 if(g.phase==='offer'){
  if(a==='accept'||a==='reject')return deal(g,a==='accept');
  if(a!=='counter'||g.offer.counter||!Number.isInteger(n)||n<100||n>cost(g,20000))return false;
  Object.assign(g.offer,{counter:true,to:g.turn,price:n});g.revision++;return true
 }
 if(g.phase==='route'){if(a!=='route'||!Number.isInteger(i)||!g.ways[i])return false;travel(g,p,i);return true}
 if(a==='metro'&&g.phase==='land'&&!g.ridden&&tiles[p.pos].name==='地铁'&&Number.isInteger(i)&&tiles[i]?.name==='地铁'&&p.pos!==i&&p.cash>=cost(g,250)){p.prev=step(i,-heading(p));p.pos=i;p.cash-=cost(g,250);g.ridden=true;g.revision++;log(g,p.name+' 换乘地铁');return true}
 if(a==='shop'&&g.phase==='land'&&tiles[p.pos].name==='商店'&&!g.shopped&&p.cash>=cost(g,350)&&p.hand.length<5&&Number.isInteger(i)&&cards[i]){p.hand.push(i);p.cash-=cost(g,350);g.shopped=true;g.revision++;return true}
 if(a==='end'||a==='buy')return g.phase==='land'&&land(g,p,a==='buy');
 if(p.out)return false;
 if(a==='roll'&&g.phase==='roll'){roll(g,p);return true}
 if(a==='stock'){
  if(!Number.isInteger(i)||!stocks[i]||!Number.isInteger(n)||!n||Math.abs(n)>25||g.trades<1)return false;
  let cost=g.quotes[i]*n;
  if(cost>p.cash||p.shares[i]+n<0)return false;
  if(m.short){if(n<1||p.short)return false;p.short={i,n,price:g.quotes[i]}}else p.shares[i]+=n;
  p.cash-=cost;g.trades--;log(g,p.name+(m.short?' 做空':n>0?' 买进':' 卖出')+stocks[i]+' '+Math.abs(n)+' 股')
 }else if(a==='sell'){
  if(!Number.isInteger(i)||g.plots[i]?.owner!==p.id)return false;
  p.cash+=Math.round(.75*value(g,i));g.plots[i]={owner:null,until:0,level:0};log(g,p.name+' 折价出售'+tiles[i].name)
 }else if(a==='loan'){
  if(g.loanUsed||p.debt&&p.cash<p.debt)return false;
  p.cash+=p.debt?-p.debt:2000;p.debt=p.debt?0:2000;g.loanUsed=true;log(g,p.name+(p.debt?' 贷款 2000':' 偿清贷款'))
 }else if(a==='card'&&g.phase==='roll'){if(!card(g,p,m))return false}
 else if(a==='offer'&&!g.negotiated&&g.phase==='roll'){
  if(!Number.isInteger(i)||!Number.isInteger(n)||n<100||n>cost(g,20000)||n>p.cash)return false;
  let to=g.players.findIndex(q=>q.id===g.plots[i]?.owner);if(to===-1||to===g.turn)return false;
  g.negotiated=true;g.offer={to,seller:to,i,price:n};g.phase='offer'
 }else return false;
 g.revision++;return true
}
function timeout(g){
 let p=actor(g);if(!g.running)return;
 const bot=p.bot||!p.online;
 if(g.phase==='offer'){
  if(!bot)return deal(g,false);
  let o=g.offer,v=value(g,o.i);
  if(!o.counter&&o.price<v*1.18)return move(g,p,{a:'counter',n:Math.round(v*1.35)});
  return deal(g,o.counter?o.price<=v*1.48:o.price>=v*1.18)
 }
 if(g.phase==='route'){
 let score=g.ways.map(path=>aim(g,p,path));return travel(g,p,score.indexOf(Math.max(...score)))
 }
 if(g.phase==='land'){
  let c=buyCost(g,p);
  return land(g,p,!!(bot&&c&&p.cash>=c+500&&!p.out&&(c<=value(g,p.pos)||rand(3)===0)))
 }
 if(bot){
  const near=target(g),signAt=g.plots.findIndex(t=>t.owner===p.id&&!t.sign&&t.until<=g.tick);
  const k=[12,11,10,7,0,1,2,3,5,8,4,6,9].find(k=>p.hand.includes(k)&&(
   k===12?hookable(g,p):k===11?tiles[p.pos].links.some(i=>stops(g,p,i)):k===10?signAt>=0:k===7?g.plots.some(t=>t.owner===p.id&&t.level<3):k===1?!p.shield:true));
  let slot=p.hand.indexOf(k),i=rand(6);
  if(k===10)i=signAt;
  if(k===8)i=g.plots.findIndex(t=>t.owner===p.id&&!t.sign);
  if(k===4)i=g.plots.findIndex(t=>t.owner&&t.owner!==p.id&&t.until<=g.tick);
  if(k===6)i=g.players.findIndex(q=>q!==p&&!q.out&&q.hand.length);
  if(k===0){
   let best=-Infinity;
   for(let n=1;n<=6;n++)for(const path of routes(g,p,n)){
    const s=aim(g,p,path)+(path.at(-1)===near?100:0);
    if(s>best){best=s;i=n}
   }
  }
  if(k===7)i=g.plots.findIndex(t=>t.owner===p.id&&t.level<3);
  if(k===5)i=p.shares.indexOf(Math.max(...p.shares));
  if(k===3&&p.cash>1500&&g.trades)move(g,p,{a:'stock',i,n:6,short:true});
  if(slot>=0)move(g,p,{a:'card',slot,i});
  if(g.trades&&p.cash>2400&&rand(3))move(g,p,{a:'stock',n:6,i:p.secret?.i??rand(6),short:p.secret?.pct<0});
  if(p.cash<1700)move(g,p,{a:'stock',n:-5,i:p.shares.indexOf(Math.max(...p.shares))})
 }
 roll(g,p)
}
function view(g,id){
 let {future,...v}=g;
 v.players=g.players.map(p=>p.id===id?p:{...p,secret:null,hand:p.hand.map(()=>-1)});
 if(g.offer&&![g.players[g.offer.to].id,g.players[g.turn].id,g.plots[g.offer.i].owner].includes(id))v.offer={to:g.offer.to};
 return JSON.parse(JSON.stringify(v))
}
function timing(g,rolled){
 const bot=g.players[g.turn].bot,roll=rolled?(bot?690:980):0,step=bot?176:270;
 const walk=g.phase==='land'&&g.dice.path.length?step*g.dice.path.length+130:0;
 return {roll,step,total:roll+walk}
}
return {timing,titles,heading,routes,distance,target,attracts,hookable,cost,inflation,allowance,fresh,seat,view,reset,move,timeout,actor,start,vacate,log,rand,rent,value,buyCost,worth,colors,sectors,tiles,stocks,cards,names,LIMIT}
})();
