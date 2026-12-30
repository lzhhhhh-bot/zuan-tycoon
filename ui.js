'use strict';
const $=s=>document.getElementById(s),safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=n=>Number(n).toLocaleString('en-US');
const paths={
 friends:'M8 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8m9 1a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M0 21v-2a8 6 0 0 1 16 0v2m2 0v-2q0-4-3-6 9-1 9 8',
 info:'M12 1a11 11 0 1 0 .01 0M10.5 6h3v3h-3zm0 5h3v7h-3z',
 chat:'M2 3h20v15h-8l-6 5v-5H2zm4 5v2h12V8zm0 5v2h8v-2z',
 volume:'M2 8h5l6-5v18l-6-5H2zm14-2q7 6 0 12l-1-2q5-4 0-8zm3-4q10 10 0 20l-1-2q7-8 0-16z',
 off:'M2 8h5l6-5v18l-6-5H2zm14 0 3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3-3-3z',
 focus:'M11 0h2v3a9 9 0 0 1 8 8h3v2h-3a9 9 0 0 1-8 8v3h-2v-3a9 9 0 0 1-8-8H0v-2h3a9 9 0 0 1 8-8zm1 6a6 6 0 1 0 .01 0m0 3a3 3 0 1 0 .01 0',
 plus:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',minus:'M3 10h18v4H3z',
 map:'M1 5 8 2l8 3 7-3v17l-7 3-8-3-7 3zm7 0v12l2 .8v-12zm6 2v12l2 .8v-12z',
 cash:'M1 4h22v16H1zm3 3v10h16V7zm8 1a4 4 0 1 0 .01 0',
 dice:'M6 1h12q5 0 5 5v12q0 5-5 5H6q-5 0-5-5V6q0-5 5-5M7 5a2 2 0 1 0 .01 0m10 0a2 2 0 1 0 .01 0m-5 5a2 2 0 1 0 .01 0m-5 5a2 2 0 1 0 .01 0m10 0a2 2 0 1 0 .01 0',
 estate:'M0 11 12 1l12 10-2 2-2-2v11h-6v-7h-4v7H4V11l-2 2z',
 card:'M5 2h14v20H5zm7 4-4 6 4 6 4-6zM3 6 0 7l3 13zm18 0 3 1-3 13z',
 stock:'M2 16h4v6H2zm8-4h4v10h-4zm8-4h4v14h-4zM1 11l7-6 4 2 5-5h-3V0h8v7h-2V4l-8 7-4-2-6 5z',
 deal:'M1 5h15V1l8 6-8 6V9H1zm22 10H8v-4l-8 6 8 6v-4h15z'
};
const ic=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[n]+'"/></svg>',btn=(a,t,k='',off=false,title='')=>'<button data-a="'+a+'" class="'+k+'" '+(off?'disabled':'')+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+t+'</button>',face=p=>'<span class="face" style="background-position:'+(p.avatar%4)*100/3+'% '+Math.floor(p.avatar/4)*50+'%;--col:'+palette[p.avatar]+'"></span>',money=n=>'<span class="money"><i class="coin">¥</i>'+fmt(n)+'</span>',row=(...a)=>'<div class="row">'+a.join('')+'</div>',stat=t=>'<div class="stat">'+t+'</div>',item=(a,b,d='',side='',off=false)=>btn(a,'<div>'+b+'<small>'+d+'</small></div>'+side,'item',off);
const tiles=City.tiles,loc=i=>{let {x,z}=tiles[i];return z<0?x<0?'金湾城':'星光湾':x<0?'樱花町':'晴帆港'};
let g,id,mode,room,deadline,page='',notify,rollTimer,playing=false,sound=true,mic=false,ac,rolling=false,linkStatus='',seats=4,pending='',lastChat=-1;
const self=()=>g.players.find(p=>p.id===id),turn=()=>g.players[g.turn],actor=()=>City.actor(g),my=()=>g.running&&actor()?.id===id,can=()=>my()&&['roll','land'].includes(g.phase)&&!self().out;
function tone(...notes){
 if(!sound||!window.AudioContext||(!ac&&navigator.userActivation?.hasBeenActive===false))return;
 try{ac??=new AudioContext();ac.resume();notes.forEach((hz,j)=>{let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+j*.068;o.frequency.value=hz;o.type='triangle';o.connect(v);v.connect(ac.destination);v.gain.setValueAtTime(.09,t);v.gain.exponentialRampToValueAtTime(.0001,t+.22);o.start(t);o.stop(t+.23)})}catch{}
}
function toast(t){$('note').hidden=false;$('note').textContent=t;clearTimeout(notify);notify=setTimeout(()=>$('note').hidden=true,2400)}
function pop(key,title,content,lock=false){
 page=key;$('cover').hidden=false;$('cover').className=key==='route'?'route':'';
 $('panel').innerHTML='<div class="spread"><h2>'+title+'</h2>'+(lock?'':btn('close','×','x'))+'</div>'+content;
 $('panel').scrollTop=0
}
function hide(){page='';$('cover').hidden=true}
function send(a,i,n,more={}){if(!my()||rolling)return;hide();Room.send({type:'move',a,i,n,rev:g.revision,...more})}
function ring(){
 $('round').innerHTML=g.running?'<strong>第 '+g.round+' 轮 · 物价 '+City.inflation(g)+'%</strong><i></i>'+(my()?'你的回合':safe(actor().name.slice(0,5))+' 行动中')+(deadline?' <b>'+Math.max(0,Math.ceil((deadline-Date.now())/1000))+'s</b>':''):g.phase==='result'?'本局已结束':'好友房 '+room
}
const bounty=document.createElement('button');
bounty.id='bounty';bounty.dataset.a='bounty';$('ticker').after(bounty);
function chestInfo(){
 const i=City.target(g),p=g.players.find(q=>q.id===g.chest?.holder),me=self();
 if(i<0)return {status:'下一轮刷新',i};
 const d=me?City.distance[me.pos][i]:null;
 const status=p?(p===me?'守到下回合':safe(p.name)+' 携带'):tiles[i].name+' · 经过即抢';
 return {status:status+(me&&me!==p?' · '+d+' 格':''),i}
}
function showChest(){
 const {status,i}=chestInfo(),p=self(),slot=p?.hand.indexOf(12);
 pop('bounty','海湾夺金',stat(i<0?status:'金箱 '+g.chest.prize+' 金 · '+status)+
 '<p>走过金箱或携带者就能夺箱。守到自己下回合开始，领奖金和一张随机卡，手牌满时只领奖金。每次易主加 200 金，最高 1,600 金。</p>'+
 '<p>首店自带揽客招牌，下一位经过的对手停车结算。可用停业整顿或冲关快车绕开，免租券只免租金。距离按最短道路计算。</p>'+
 row(i>=0?btn('find:'+i,'定位金箱','blue'):'',slot>=0&&my()&&g.phase==='roll'&&!g.cardUsed&&City.hookable(g,p)?btn('card:'+slot,'飞爪抢箱','gold'):'',btn('close','返回')))
}
function render(){
 const p=self(),solo=mode==='practice';
 $('top').innerHTML=btn('room',ic('friends')+(solo?'好友联机':room+(mode==='guest'?'<i class="signal"></i>':'')),'connect')+btn('chat',ic('chat'),' ',false,'快捷聊天')+btn('audio',ic(sound?'volume':'off'),'',false,'声音')+btn('help',ic('info'),'',false,'玩法与设置');
 ring();
 bounty.hidden=!g.running;
 if(g.running)bounty.innerHTML='<i></i><strong>'+(g.chest?g.chest.prize+' 金':'海湾夺金')+'</strong><span>'+chestInfo().status+'</span><b>›</b>';
 $('roster').innerHTML=g.players.map((p,i)=>btn('profile:'+i,face(p)+'<div><b>'+safe(p.name)+(p.id===id?' · 我':p.mic?' · 麦':p.bot?' · 电脑':!p.online?' · 离线':'')+'</b>'+money(p.cash)+'<small>'+(p.out?'已破产':'净资产 '+fmt(City.worth(g,p)))+'</small></div>','seat '+(p===actor()?'turn':''))).join('');
 let seat=$('roster').querySelector('.turn');if(seat)seat.scrollIntoView({block:'nearest',inline:'nearest'});
 $('ticker').innerHTML=ic('chat')+'<span>'+safe(g.log[0]?.text||'点击查看交易记录')+'</span>';
 const active=my(),action=g.phase==='result'?'rank':!g.running?'room':active?g.phase:'follow';
 const label=!g.running?g.phase==='lobby'?'好友房':'排行榜':!active?'查看行动':g.phase==='land'?'落点结算':g.phase==='offer'?'查看报价':g.phase==='roll'?(g.fixed?'走 '+g.fixed+' 步':'掷骰子'):'选择路线';
 $('dock').classList.toggle('inMotion',rolling);
 $('dock').innerHTML=btn('stock',ic('stock')+'股票')+btn('cards',ic('card')+'卡牌'+(p?.hand.length?'<span class="num">'+p.hand.length+'</span>':''))+btn(action,(g.running&&active&&action==='roll'?ic('dice'):'')+label,'main '+(g.running&&!active?'wait':''),rolling)+btn('estate',ic('estate')+'资产')+btn('trade',ic('deal')+'交易');
}
$('ticker').onclick=()=>historyPanel();
$('camera').innerHTML=[['map','全图'],['plus','放大'],['minus','缩小'],['focus','回到棋子']].map(([a,t])=>btn(a,ic(a),'',false,t)).join('');
function show(data,who,type,num,end){
 let old=g;g=data;id=who;mode=type;room=num;deadline=end;
 if(mode!=='practice')Voice.sync(g,id);
 const timing=Board.set(g,id);
 if(g.running&&old?.running&&g.series===old.series&&old.chest?.holder!==g.chest?.holder){
  bounty.getAnimations().forEach(a=>a.cancel());
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)bounty.animate([{filter:'brightness(1.75)'},{filter:'brightness(1)'}],{duration:660});
  if(!g.chest&&old.chest?.holder){tone(659,784,988,1319);toast((old.players.find(p=>p.id===old.chest.holder)?.name||'')+' 守住金箱 +'+old.chest.prize+' 金')}
  else if(g.chest?.holder&&!timing){tone(784,988);toast(g.players.find(p=>p.id===g.chest.holder).name+' 抢到金箱！')}
 }
 if(g.running&&old?.running&&old.series===g.series&&City.inflation(g)>City.inflation(old)){
  const net=City.allowance(g);
  toast('物价 '+City.inflation(g)+'% · 每轮净收支 '+(net>=0?'+':'')+net+' 金')
 }
 if(old?.phase==='land'&&old.series===g.series&&g.running){
  let i=g.plots.findIndex((t,i)=>t.owner&&(t.owner!==old.plots[i].owner||t.level!==old.plots[i].level));
  if(i>=0){tone(523,659,784,1046);toast(tiles[i].name+' · '+(old.plots[i].owner===g.plots[i].owner?'扩建完成':old.plots[i].owner?'易主':'开业'))}
 }
 let newStep=old?.revision!==g.revision||old?.series!==g.series||old?.phase!==g.phase||!playing;
 playing=true;
 if(g.chat[0]&&g.chat[0].n!==lastChat){lastChat=g.chat[0].n;toast(g.chat[0].name+'：'+lines[g.chat[0].i]);tone(700)}
 if(newStep){
  pending='';
  hide();clearTimeout(rollTimer);rolling=false;Dice.stop();
  if(timing){
   rolling=true;
   if(timing.roll)Dice.play(g.dice.n,timing.roll,tone);
   rollTimer=setTimeout(()=>{rolling=false;Dice.stop();render();if(my()&&!page)decision()},timing.total)
  }else if(g.phase==='result')rank();
  else if(g.phase==='lobby')lobby();
  else if(my()){if(ac)tone(620,850);decision()}
 }else if(page==='lobby'||page==='busy'&&g.phase==='lobby')lobby();
 else if(page==='busy')hide();
 render()
}
function decision(){
 if(!my())return;
 if(g.phase==='route')choose();
 if(g.phase==='land')land();
 if(g.phase==='offer')bid()
}
function choose(){
 pop('route','掷出 '+g.dice.n+' 点 · 选择落点',row(...g.ways.map((path,j)=>{
 let i=path.at(-1),t=tiles[i],o=g.plots[i].owner,r=City.rent(g,i);
 const grab=path.includes(City.target(g)),stopped=!g.rush&&(g.blocks.includes(i)||City.attracts(g,self(),i));
 const hint=(grab?'夺箱 · ':'')+(stopped?'截停 · ':'');
 return btn('route:'+j,'<b style="color:'+['#0576ff','#fa5279','#8b43ec','#0c9d80','#e89c0b'][j%5]+'">'+(j+1)+' · '+t.name+'</b><small>'+hint+(o===id?'自家产业':o?(self().shield&&r?'免租':'租金 '+r):t.price?'地价 '+City.value(g,i):loc(i))+'</small>',grab?'loot':'')
 })))
}
function land(){
 let p=self(),i=p.pos,t=tiles[i],o=g.plots[i].owner,cost=City.buyCost(g,p),name=o===id?'扩建':o?'强制收购':'买下';
 let extra=t.price&&Models?row(btn('model:'+i+':'+(o===id?Math.min(3,g.plots[i].level+1):g.plots[i].level),'查看建筑与升级外观')):'';
 if(t.name==='商店'&&!g.shopped)extra=btn('shop',City.cost(g,350)+' 金选一张卡','blue',p.hand.length>=5||p.cash<City.cost(g,350));
 if(t.name==='地铁'&&!g.ridden)extra=tiles.map((a,j)=>a.name==='地铁'&&j!==i?item('metro:'+j,loc(j)+'站','换乘 · '+City.cost(g,250)+' 金','',p.cash<City.cost(g,250)):'').join('');
 pop('land',loc(i)+' · '+t.name+(t.big?' ★':''),'<p>'+safe(g.event)+'</p>'+stat('现金 <strong>'+fmt(p.cash)+'</strong>'+(t.price?'　'+(o?'当前租金 '+City.rent(g,i):'地价 '+cost):''))+
 (t.price&&!p.opened&&o!==id?'<p class="launch">首店赠揽客招牌，下一名路过的对手必须停下结算。</p>':'')+
 (t.price?'<p>'+City.sectors[t.sector]+'业 · '+(t.big?'大型产业，扩建增加更多租金。':'同业连锁和股价都会影响租金。')+(o&&o!==id?'强购价为地块估值的 165%，原业主收款。':'')+'</p>':'')+extra+
 row(btn('end','结束回合'),cost?btn('buy',name+' '+fmt(cost),'gold',p.cash<cost||p.out):'')+(p.cash<cost&&!p.out?row(btn('estate','管理资产'),btn('stock','股票变现')):''))
}
function stocks(){
 let p=self(),a=g.quotes;
 pop('stock','股票交易所','<p>每回合可交易一次，最多 25 股。做空需押等额保证金，轮末结算。每第 5 轮还有全市场冲击。</p>'+stat('现金 '+fmt(p.cash)+'　可交易 '+(can()?g.trades:0)+' 次')+
 a.map((v,i)=>item('quote:'+i,City.stocks[i]+'　'+v,'持有 '+p.shares[i]+' 股'+(p.short?.i===i?'　做空 '+p.short.n:'')+(p.secret?.i===i?'　情报 '+p.secret.pct+'%':''),'<b style="color:'+(g.last[i]<0?'#00a574':'#ea5550')+'">'+(g.last[i]>0?'+':'')+g.last[i]+'%</b>')).join('')+(g.phase==='land'&&my()?row(btn('land','落点结算','blue')):''))
}
function quote(i){
 let p=self(),v=g.quotes[i],off=!can()||!g.trades;
 pop('quote',City.stocks[i],stat('每股 '+v+' 金　持股 '+p.shares[i])+'<p>最多可买 '+Math.min(25,Math.floor(p.cash/v))+' 股。股价会影响所有'+City.sectors[i]+'业的租金。</p><input id="qty" aria-label="股数" type="number" min="1" max="25" value="5">'+row(btn('purchase:'+i,'买入','blue',off),btn('sale:'+i,'卖出','',off||!p.shares[i]),btn('short:'+i,'做空','danger',off||!!p.short))+row(btn('stock','返回行情')))
}
function cards(shop=false){
 let p=self();
 pop(shop?'shop':'cards',shop?'卡牌商店':'手牌 · '+p.hand.length+' / 5','<p>'+(shop?'每次进店可购买一张，价格 '+City.cost(g,350)+' 金。':'掷骰前可用一张卡，每两轮补一张。'+(p.shield?'免租券生效中。':''))+'</p>'+
 (shop?City.cards.map((_,k)=>k):p.hand).map((k,j)=>item((shop?'paycard':'card')+':'+j,City.cards[k][0],City.cards[k][1],shop?City.cost(g,350):'使用',!shop&&(!my()||g.cardUsed||g.phase!=='roll'))).join('')+row(btn(shop?'land':'close','返回')))
}
function use(slot){
 let k=self().hand[slot],name=City.cards[k][0],s='';
 let b=(i,v)=>btn('use:'+slot+':'+i,v);
 if(k===0)s='<div class="dice-options">'+[1,2,3,4,5,6].map(n=>{
  const path=City.routes(g,self(),n)[0],i=path.at(-1),o=g.plots[i].owner;
  const gain=path.includes(City.target(g));
  const hint=o===id?'自家':o?(self().shield?'免租':'租 '+City.rent(g,i)):tiles[i].price?'地价 '+City.value(g,i):loc(i);
  return btn('use:'+slot+':'+n,'<b>'+n+' 点 · '+tiles[i].name+'</b><small>'+(gain?'夺箱 · ':'')+(path.length<n?'截停 · ':'')+hint+'</small>',gain?'gold':'')
 }).join('')+'</div>';
 if([2,3,5].includes(k))s=row(...City.stocks.map((v,i)=>b(i,v)));
 if([4,7].includes(k))s=row(...g.plots.map((t,i)=>t.owner&&(k===4?t.owner!==id:t.owner===id&&t.level<3)?b(i,tiles[i].name):'').filter(Boolean));
 if(k===10)s=row(...g.plots.map((t,i)=>t.owner===id&&!t.sign&&t.until<=g.tick?b(i,tiles[i].name):'').filter(Boolean));
 if(k===11)s=b(0,'冲过截停点');
 if(k===12){
  if(!City.hookable(g,self()))return toast('金箱须在 3 格内且不在你手里');
  s=b(0,'勾走 '+g.chest.prize+' 金的金箱')
 }
 if(k===6)s=row(...g.players.map((p,i)=>p.id!==id&&p.hand.length&&!p.out?b(i,safe(p.name)):'').filter(Boolean));
 if(k===8){hide();pending=slot;toast('点棋盘上的地块放路障，点手牌取消');return}
 if(k===9||k===1){if(k===1&&self().shield)return toast('免租券已生效');return send('card',0,0,{slot})}
 pop('use',name,'<p>'+City.cards[k][1]+'</p>'+(s.includes('button')?s:'暂无可用目标')+row(btn('cards','返回手牌')))
}
function profile(i){
 let p=g.players[i],own=p.id===id;
 let list=g.plots.map((t,j)=>t.owner===p.id?item('tile:'+j,tiles[j].name+' · '+(t.level+1)+' 级','估值 '+City.value(g,j),'租 '+City.rent(g,j)):'').join('');
 pop('estate',safe(p.name)+'的资产',(Models?'<div id="portrait" data-avatar="'+p.avatar+'"><small>左右拖动旋转</small></div>':'')+stat('现金 '+fmt(p.cash)+'　净资产 '+fmt(City.worth(g,p)))+'<p>负债 '+p.debt+' 金　股票市值 '+p.shares.reduce((v,n,j)=>v+n*g.quotes[j],0)+' 金</p>'+
 (own?'<p>贷款 2,000 金，每轮收息 100。<br>付不起租金时自动卖股、按七五折变卖产业。</p>'+row(btn('loan',p.debt?'还款 '+p.debt:'贷款 2,000','blue',!can()||g.loanUsed||p.debt>p.cash),btn('stock','股票'),my()&&g.phase==='land'?btn('land','落点结算'):''):'')+
 (list||'<p>还没有产业。</p>')+row(btn('find:'+p.pos,'定位棋子'),btn('rank','排行榜')))
}
function tile(i,level){
 let t=tiles[i],pl=g.plots[i],p=g.players.find(a=>a.id===pl.owner);
 const desc={'起点':'经过或停留可领取 1300 金。','机会':'随机获得一张卡，满手牌则获得 500 金。','金库':'领取 950 金。','交易所':'获得 550 金，并增加两次股票交易。','风云':'发生随机市场或个人事件。','银行':'分红 500，有贷款时再减免 500 本金。','医院':'体检花费 '+City.cost(g,350)+'，获得免租保障。','商店':'花 '+City.cost(g,350)+' 金买一张指定卡。','嘉年华':'抽卡并获得 400 金。','地铁':'花 '+City.cost(g,250)+' 金自由换乘其他站点。'};
 level??=pl.level;
 const preview=Models&&t.price?'<div id="portrait" data-lot="'+i+'" data-level="'+level+'" data-color="'+(p?palette[p.avatar]:City.colors[t.sector])+'"><small>拖动旋转 · 外观预览</small></div>'+row(...['开业','扩建','旗舰','地标'].map((name,j)=>btn('model:'+i+':'+j,name,j===level?'blue':''))):'';
 pop('tile',loc(i)+' · '+t.name, t.price?preview+(pl.sign?'<p class="launch">揽客招牌 · 营业时截停下一位对手</p>':'')+stat('估值 '+City.value(g,i)+'　租金 '+City.rent(g,i))+'<p>业主 · '+safe(p?.name||'待售')+'　行业 · '+City.sectors[t.sector]+(t.big?'　大型地块':'')+'</p>'+row(p?.id===id?btn('sell:'+i,'变卖 '+Math.round(City.value(g,i)*.75),'danger',!can()):p?btn('offer:'+i,'私下出价','blue',!my()||g.phase!=='roll'||g.negotiated):'',btn('find:'+i,'定位地块'),my()&&g.phase==='land'&&self().pos===i?btn('land','返回结算','blue'):''):'<p>'+desc[t.name]+'</p>')
}
window.selectTile=(i,j)=>{
 if(rolling)return;
 if(pending!==''&&my()&&g.phase==='roll'){let slot=pending;pending='';if(!i||g.blocks.includes(i))return toast('此处不能放置');send('card',i,0,{slot});return}
 if(my()&&g.phase==='route'&&j>=0)send('route',j);else tile(i)
}
function trade(){
 const list=g.plots.map((t,j)=>t.owner&&t.owner!==id?item('offer:'+j,tiles[j].name+' · '+safe(g.players.find(a=>a.id===t.owner).name),'估值 '+City.value(g,j)+' · 租金 '+City.rent(g,j),'出价',!my()||g.phase!=='roll'||g.negotiated):'').join('');
 pop('trade','私下收购','<p>掷骰前可向一名对手出价收购产业。对方可接受、拒绝或还一次价。谈判每回合限一次。</p>'+(list||stat('还没人置业，先去掷骰买地吧！'))+row(btn('close','返回棋盘')))
}
function bid(){
 let o=g.offer,price=o.price;
 pop('bid',tiles[o.i].name+' · '+(o.counter?'对方还价':'收到收购报价'),stat('对方出价 '+fmt(price)+'　估值 '+City.value(g,o.i))+'<p>当前现金 '+fmt(self().cash)+'</p>'+row(btn('reject','拒绝'),btn('accept','接受交易','gold',o.counter&&price>self().cash))+(o.counter?'':row('<input type="number" aria-label="还价" id="qty" value="'+Math.round(price*1.2)+'">',btn('counter','还价'))))
}
function rank(){
 let result=g.phase==='result',list=[...g.players].sort((a,b)=>Number(a.out)-Number(b.out)||(a.place||0)-(b.place||0)||City.worth(g,b)-City.worth(g,a));
 pop('rank',result?'赢家 · '+safe(list[0].name):'净资产排行',list.map((p,i)=>'<div class="item">'+(i+1)+face(p)+'<div>'+safe(p.name)+(p.id===id?' · 我':'')+'</div>'+(p.out?'破产':money(City.worth(g,p)))+'</div>').join('')+
 row(result?(mode==='practice'?btn('new','再来一局','gold'):mode==='host'?btn('next','返回大厅','gold'):'等待房主开新局'):btn('close','返回'),result?btn('room','好友房间'):''))
}
function historyPanel(){pop('history','城市快讯',g.log.map(a=>'<p>'+safe(a.text)+'</p>').join(''))}
function speeds(){
 const nav=performance.getEntriesByType('navigation')[0];
 const at=key=>performance.getEntriesByName('tycoon-'+key,'mark')[0]?.startTime;
 const time=(label,ms,empty='—')=>'<p class="spread"><span>'+label+'</span><b>'+(Number.isFinite(ms)?(Math.max(0,ms)/1000).toFixed(2)+' 秒':empty)+'</b></p>';
 const first=Math.max(at('controls'),at('board'));
 const details=nav?time('发出首页请求前',nav.requestStart)+time('等待首页首字节',nav.responseStart-nav.requestStart)+time('收到首字节至棋盘可用',first-nav.responseStart):'';
 pop('speeds','加载耗时',stat('棋盘可用　'+(first/1000).toFixed(2)+' 秒')+details+
  '<h3>从打开页面算起</h3>'+time('地图背景',at('art'),'简化棋盘')+time('3D 棋子',at('model'),'头像棋子')+time('高清地图',at('hd'),'未显示')+
  '<p>各项可同时加载。只统计本次页面，数据不上传。</p>'+row(btn('help','返回帮助'),btn('speeds','刷新','blue')))
}
function help(){pop('help','祖安大富翁',row(btn('bounty','海湾夺金 · 玩法','gold'))+'<p>每人 6,500 金。不限轮数。付不起时自动卖股、折价卖地，仍不足就破产。最后一位未破产的玩家获胜。</p><p>每过 5 轮，物价指数增加 10 个百分点，地价、扩建、租金和各类消费随之上涨。每轮津贴 380 金，生活费从 0 起每 5 轮增加 200 金，超出津贴的部分从现金扣除。经过起点另得 1,300。</p><p>掷骰前可用卡牌、交易股票或发起谈判。沿 50 格环路同向出发，转向卡可以掉头。抵达后买地、扩建或高价强购。同业连锁可提高租金，带星号的大型产业扩建更赚钱。</p><p>拖动地图查看街区，滚轮或双指缩放。右侧地图键查看全图，准星键跟随当前玩家，点任一格查看规则。</p>'+row(btn('rank','排行'),btn('history','快讯'),btn('room','好友房','blue'))+row(btn('speeds','加载耗时'))+row(mode==='practice'?btn('setup','新建单人局'):btn('exit','退出房间','danger'),btn('close','继续','blue')))}
function options(){
 return '<div class="row"><select id="seats" aria-label="席位">'+[4,5,6,7,8,9,10].map(n=>'<option value="'+n+'" '+(n===seats?'selected':'')+'>'+n+' 人桌</option>').join('')+'</select><span>破产淘汰制</span></div>'
}
function settings(){seats=Number($('seats')?.value)||4}
let chosen=0;
function wardrobe(lobbyMode){
 const current=lobbyMode?self()?.avatar:chosen;
 return '<div class="wardrobe">'+City.names.map((n,i)=>{
  const taken=lobbyMode&&g.players.some(p=>p.avatar===i&&p.id!==id);
  return btn((lobbyMode?'pick:':'skin:')+i,face({avatar:i})+'<span>'+n+'</span>',current===i?'blue':'',taken)
 }).join('')+'</div>'
}
let nick=City.names[0],joining=location.hash.slice(1).toUpperCase();
if(!/^[A-Z2-9]{6}$/.test(joining))joining='';
function roomMenu(){
 Room.prepareDirect();
 if(mode!=='practice'&&playing)return lobby();
 pop('room','好友联机','<p>4～10 人桌，两位真人即可开局，空位由电脑补足。联机适合可信好友，使用公开中继和浏览器直连。进入房间会结束当前单机局。</p><label>你的昵称</label><input id="nick" maxlength="10" value="'+safe(joining&&nick===City.names[0]?'玩家'+(10+City.rand(90)):nick)+'"><label>好友房间号</label><input id="code" maxlength="6" placeholder="六位房间号" value="'+safe(joining)+'">'+row(btn('host','创建房间'),btn('join','加入好友','blue'))+row(btn('close','返回单人局')))
}
function lobby(){
 let owner=mode==='host';
 pop('lobby','房间 '+safe(room),'<p>'+safe(linkStatus||'好友房')+' · '+g.players.filter(p=>p.online).length+' 人在线。'+(g.running?'短暂掉线保留 30 秒。':'至少两位真人开局，空位由电脑补足。')+'</p>'+row(btn('copy','复制邀请链接','blue'),btn('mic',mic?'闭麦':'开麦','',!Voice.capable))+
 g.players.filter(p=>!p.bot).map(p=>'<div class="item">'+face(p)+'<div>'+safe(p.name)+(p.id===g.hostId?' · 房主':'')+'</div>'+(p.online?'在线':'掉线')+(owner&&p.id!==id?btn('kick:'+p.id,'移出','danger'):'')+'</div>').join('')+
 (g.phase==='lobby'?wardrobe(true):'')+(owner&&g.phase==='lobby'?options():'')+row(btn('exit','退出房间','danger'),g.running?btn('close','返回棋盘','blue'):g.phase==='result'?btn('rank','查看结算'):owner?btn('start','开始对局','gold',g.players.filter(p=>p.online).length<2):'等待房主开局'))
}
function solo(){Room.leave();location.hash='';joining='';playing=false;linkStatus='';Room.practice(nick===City.names[0]?City.names[chosen]:nick,seats,chosen)}
function exit(){pop('exit','退出房间','<p>退出后本局由电脑接替。若你是房主，将尝试移交给在线好友。</p>'+row(btn('room','留下'),btn('solo','退出并返回单机','danger')))}
function connect(host){
 let n=Room.clean($('nick').value),k=$('code').value.trim().toUpperCase();
 if(!n||(!host&&!/^[A-Z2-9]{6}$/.test(k)))return toast('请填好昵称和六位房间号');
 if(!crypto.subtle)return toast('联机需要通过 HTTPS 或本机浏览器打开');
 nick=n;joining=host?'':k;playing=false;Room.connect(nick,joining)
}
function act(code){
 let [a,v,h]=code.split(':'),i=Number(v),n=Math.floor(Number($('qty')?.value));
 tone(590);
 if(a==='model')return tile(i,Number(h));
 if(a==='close'){hide();if(!playing)solo();return}
 if(a==='map'||a==='minus'||a==='plus'||a==='focus'){Board.scale({map:0,plus:1.22,minus:.82,focus:2}[a]);return}
 if(a==='roll'){pending='';send('roll');return}
 if(a==='find'){hide();Board.find(i);return}
 if(a==='follow'){Board.focus(turn().pos);toast(safe(turn().name)+' · '+tiles[turn().pos].name+' '+g.event);return}
 if(a==='route')return v==null?choose():send('route',i);
 if(a==='offer'){
  if(v==null)return bid();
  return pop('offer','收购'+tiles[i].name,stat('估值 '+City.value(g,i)+'　现金 '+fmt(self().cash))+'<label>出价金额</label><input type="number" id="qty" value="'+Math.round(City.value(g,i)*1.2)+'">'+row(btn('trade','返回'),btn('submit:'+i,'发送报价','blue')))
 }
 if(a==='counter'||a==='submit'){
  if(!Number.isInteger(n)||n<100||n>City.cost(g,20000)||a==='submit'&&n>self().cash)return toast('请输入可支付的金额，范围 100～'+fmt(City.cost(g,20000)));
  return send(a==='submit'?'offer':'counter',i,n)
 }
 if(['end','buy','accept','reject','sell','metro','loan'].includes(a))return send(a,i);
 if(['sale','purchase','short'].includes(a)){
  if(!(n>=1&&n<=25)||a==='sale'&&self().shares[i]<n||a!=='sale'&&self().cash<n*g.quotes[i])return toast('请检查股数和现金');
  return send('stock',i,a==='sale'?-n:n,{short:a==='short'})
 }
 if(a==='tile')return tile(i);if(a==='profile')return profile(i);
 if(a==='quote')return quote(i);if(a==='card')return use(i);
 if(a==='use')return send('card',Number(h),0,{slot:i});
 if(a==='paycard')return send('shop',i);
 if(a==='audio'){sound=!sound;Voice.setSound(sound);render();toast(sound?'声音已开启':'已静音');return}
 if(a==='chat')return pop('chat','快捷喊话',row(...lines.map((t,i)=>btn('say:'+i,t))));
 if(a==='say'){hide();Room.send({type:'say',i});return}
 if(a==='pick')return Room.send({type:'avatar',i});
 if(a==='skin'){settings();chosen=i;return act('setup')}
 if(a==='setup')return pop('setup','新建单人局',wardrobe(false)+'<p>选择角色和席位，重开会结束当前单人局。</p>'+options()+row(btn('close','取消'),btn('new','重新开局','gold')));
 if(a==='new'){if($('seats'))settings();return solo()}
 if(a==='start'){settings();Room.send({type:'start',count:seats});return}
 if(a==='next'){Room.send({type:'next',rev:g.revision});return}
 if(a==='mic'){Voice.toggle();return}
 if(a==='kick'){Room.send({type:'remove',id:v});return}
 if(a==='host'||a==='join')return connect(a==='host');
 if(a==='copy'){
 let url=location.href.split('#')[0]+'#'+room;
 if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>toast('已复制邀请链接'),()=>toast('房间号 '+room));else toast('房间号 '+room);return
 }
 const fn={bounty:showChest,speeds,trade,stock:stocks,estate:()=>profile(g.players.indexOf(self())),land,history:historyPanel,help,rank,room:roomMenu,exit,solo,shop:()=>cards(true),cards:()=>{pending='';cards()}};
 fn[a]?.()
}
document.addEventListener('click',e=>{let el=e.target.closest('button[data-a]');if(el&&!el.disabled)act(el.dataset.a);else if(e.target===$('cover')&&$('panel').querySelector('.x'))act('close')});
document.addEventListener('change',e=>{if(e.target.id==='seats')settings()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('panel').querySelector('.x'))act('close');if(e.code==='Space'&&!page&&!e.repeat&&my()&&g.phase==='roll'){e.preventDefault();act('roll')}});
Voice.init((has,on)=>{mic=on;if(page==='lobby')lobby()},toast,true);
Room.init({show,note:toast,voiceCapable:Voice.capable,signal:m=>Voice.signal(m),voiceStop:()=>Voice.stop(),network:n=>{
 linkStatus=n;const light=document.querySelector('.signal');
 if(light){light.title=n;light.classList.toggle('slow',Number(n.match(/(\d+) ms/)?.[1])>400)}
},
 busy:t=>pop('busy','正在联机','<p>'+safe(t)+'</p>'+row(btn('solo','取消并返回单机')),true),
 ready:t=>{linkStatus=t||'已连接';playing=false;hide()},
 fail:(t,k)=>{playing=false;joining=k||'';pop('error','连接提示','<p>'+safe(t)+'</p>'+row(btn('solo','返回单机'),btn('room','重新连接','blue')),true)}
});
Room.practice(nick,4);performance.mark('tycoon-controls');if(joining)roomMenu();setInterval(()=>{if(deadline&&playing)ring()},500);
