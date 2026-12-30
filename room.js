'use strict';
// One acting host and one trusted, in-memory standby. The UI only sees City.view.
const Room = (() => {
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codeOf=n=>Array.from({length:n},()=>chars[City.rand(chars.length)]).join('');
  const clean=s=>typeof s==='string'?s.trim().replace(/[\x00-\x1F\u202a-\u202e\u2066-\u2069]/g,'').slice(0,10):'';
  const key=code=>'zatycoon-session-'+code;
  async function fingerprint(value){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }
  let peer,game,timer,waiter,channel,mode='practice',room='',me='host',live=false;
  let epoch=0,connections=new Map(),tokens=new Map(),hooks,deadline=0,serial=0;
  let relay,heartbeat,retry,signaling,notifyTimer,token='',tokenRoom='',attempt=0;
  const kicked=new Set(),departures=new Map();
  const reactions=new Map();
  const GRACE_MS=30000,grace=new Map();
  function cancelGrace(id){
    const item=grace.get(id);
    if(item)clearTimeout(item.timer);
    grace.delete(id);
  }
  function holdSeat(id,ms=GRACE_MS){
    cancelGrace(id);
    const item={until:Date.now()+Math.max(0,ms)};
    grace.set(id,item);
    item.timer=setTimeout(()=>{
      if(grace.get(id)!==item||mode!=='host'||!live||transferring)return;
      const p=game.players.find(q=>q.id===id);
      if(p&&!p.online&&!p.bot&&!p.departed)release(id,'掉线超时离桌');
      else cancelGrace(id);
    },Math.max(0,ms));
  }
  const timeLeft=item=>Math.max(0,item.until-Date.now());
  // Complete snapshots, indexed by plot. A lost frame does not break later snapshots.
  function compact(state){
    const {plots,...rest}=state;
    const lots=[];
    plots.forEach((p,i)=>{if(p.owner||p.level||p.until)lots.push([i,p])});
    return {...rest,lots}
  }
  function expand(state){
    if(!state?.lots)return;
    state.plots=City.tiles.map(()=>({owner:null,level:0,until:0}));
    for(const [i,p] of state.lots)state.plots[i]=p;
    delete state.lots
  }
  let pendingMove=null,repeatTimer=0;
  function settled(){clearTimeout(repeatTimer);pendingMove=null}
  function resend(){
    const m=pendingMove;
    if(!m)return;
    if(m.series!==game.series||m.rev!==game.revision||m.room!==room||Date.now()>m.expires)return settled();
    if(live&&channel?.open&&!game.migrating){
      channel.send(m.msg);
      m.delay=Math.min(3200,m.delay*1.6)
    }
    clearTimeout(repeatTimer);repeatTimer=setTimeout(resend,m.delay)
  }
  function publicView(id){
    const view=City.view(game,id);
    for(const p of view.players)if(grace.has(p.id))p.reconnectMs=timeLeft(grace.get(p.id));
    return view;
  }
  let staged=null,resume=null,transferring=false;
  const moving={type:'moving'};
  let spare=null,guard,watchCode='',pulseTimer,election,term=0,lastBeat=0,knownHost='',beatNo=0,seenBeat=0;
  let returning=null,alternate=null,wake=null,probeTimer,refillTimer;
  function network(){
    if(!live||mode!=='guest'||!channel)return '';
    const ms=channel.latency;
    const backup=alternate?.open&&Date.now()-alternate.checked<12500;
    return (channel.relay?'中继':'直连')+(ms!=null?' · '+ms+' ms':'')+(backup?' · 备用线路就绪':'');
  }
  function stepDown(offline){
    const name=game.players.find(p=>p.id===me)?.name;
    for(const c of connections.values())if(c.open&&!offline)c.send(moving);
    connections.clear();
    stop();
    mode='guest';
    if(offline){
      returning={name,room};
      hooks.busy('网络已断开。请在 30 秒内恢复连接，超时自动离桌。');
    }else connect(name,room,true);
  }
  window.addEventListener?.('offline',()=>{
    if(mode==='host'&&live&&staged)stepDown(true);
  });
  window.addEventListener?.('online',()=>{
    if(returning)return connect(returning.name,returning.room,true);
    if(mode==='guest'&&spare)lastBeat=Date.now();
    wake?.();
  });
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)wake?.();
  });
  function clearGuard(){
    clearInterval(pulseTimer);clearTimeout(election);guard?.stop();
    guard=null;spare=null;watchCode='';term=0;knownHost='';lastBeat=seenBeat=beatNo=0;
  }
  function announce(){
    if(mode==='host'&&live&&!transferring)guard?.pulse({term,id:me,n:++beatNo});
  }
  function monitor(secret,generation,owner){
    if(watchCode!==secret){
      clearGuard();watchCode=secret;
      guard=Relay.watch(secret,beat=>{
        if(watchCode!==secret||!Number.isSafeInteger(beat.term)||typeof beat.id!=='string')return;
        if(beat.term<term)return;
        if(beat.term===term&&beat.id===knownHost){
          if(beat.n>seenBeat){lastBeat=Date.now();seenBeat=beat.n}
          return;
        }
        // A former host must relinquish its transports on hearing the newer term.
        if(beat.term===term&&beat.id>=knownHost)return;
        if(mode==='host'&&live)stepDown(false);
        else if(mode==='guest'){
          spare=null;clearTimeout(election);
        }
      });
      pulseTimer=setInterval(announce,1800);
    }
    if(term!==generation||knownHost!==owner)seenBeat=beatNo=0;
    term=generation;knownHost=owner;
  }
  function scheduleElection(){
    if(!spare)return;
    const packet=spare;
    clearTimeout(election);
    function check(){
      if(spare!==packet||mode!=='guest'||live)return;
      // Give the normal join path and an independent heartbeat a chance first.
      if(navigator.onLine===false||Date.now()-lastBeat<5500){
        election=setTimeout(check,1200);return;
      }
      connect(packet.state.players.find(p=>p.id===packet.next).name,'',false,packet);
    }
    // A failed warm switch already spent part of the host election grace interval.
    election=setTimeout(check,Math.max(0,6000-(Date.now()-(packet.lostAt??Date.now()))));
  }
  // The backup travels in the same ordered frame as the standby's public view.
  // It is never stored in localStorage or passed to the rendering or voice layers.
  function stageExit(){
    staged=null;
    const next=game.players.find(p=>p.id!==me&&p.online&&connections.get(p.id)?.open&&connections.get(p.id).standby)
      ||game.players.find(p=>p.id!==me&&p.online&&connections.get(p.id)?.open&&connections.get(p.id).migrate);
    if(!next)return;
    const c=connections.get(next.id);
    const {history,...state}=game;
    const seats=[...departures].map(([k,p])=>[k,game.players.includes(p)?p.id:{id:p.id,stack:p.stack,uses:p.uses,wins:p.wins}]);
    const packet={type:'succession',room,next:next.id,state:c.compact?compact(state):state,serial,tokens:[...tokens],kicked:[...kicked],seats,
      interrupted:true,watchCode,term,grace:[...grace].map(([id,item])=>[id,timeLeft(item)]),
      remaining:resume?.remaining??Math.max(0,deadline-Date.now())};
    // A backup is for a lost connection. A delivered handoff is an explicit exit.
    staged={c,packet,exit:{...packet,interrupted:false,prepared:true}};
  }
  function transfer(unloading=false){
    if(mode!=='host'||!live||transferring)return false;
    if(!staged?.c.open)stageExit();
    if(!staged)return false;
    const {c,exit}=staged;
    transferring=true;
    clearTimeout(timer);clearTimeout(resume?.timer);
    if(unloading&&c.flushPrepared)c.flushPrepared(exit);
    else c.send({...exit,prepared:false,grace:[...grace].map(([id,item])=>[id,timeLeft(item)]),remaining:resume?.remaining??Math.max(0,deadline-Date.now())});
    for(const other of connections.values())if(other!==c&&other.open){
      if(unloading&&other.flushPrepared)other.flushPrepared(moving);
      else other.send(moving);
    }
    connections.clear();
    return true;
  }
  const leavingTable={type:'leave'};
  window.addEventListener?.('pagehide',()=>{
    if(!live||mode==='practice')return;
    if(!me.startsWith('v'))try{
      if(localStorage.getItem('zatycoon-last-room')===room)localStorage.removeItem('zatycoon-last-room');
    }catch{}
    leave(true);
    stop();
  });
  window.addEventListener?.('pageshow',event=>{
    if(event.persisted&&mode!=='practice'&&!live)location.reload();
  });
  function leave(unloading=false){
    if(mode==='host')return transfer(unloading);
    if(mode==='guest'&&channel?.open&&live){
      if(unloading&&channel.flushPrepared)channel.flushPrepared(leavingTable);
      else channel.send(leavingTable);
      // Let the leave message flush before tearing down the transport.
      channel=null;
    }
  }
  function stop(keepGuard=false){
    returning=null;wake=null;
    clearInterval(probeTimer);clearTimeout(refillTimer);
    clearTimeout(repeatTimer);if(!keepGuard){clearGuard();settled()}
    clearTimeout(resume?.timer);resume=null;staged=null;transferring=false;
    epoch++;clearTimeout(timer);clearTimeout(waiter);clearTimeout(retry);clearInterval(heartbeat);
    clearTimeout(signaling);clearTimeout(notifyTimer);live=false;
    if(alternate?.open)alternate.close();
    alternate=null;
    hooks?.voiceStop?.();
    if(mode==='guest'&&channel?.open)channel.close();
    if(mode==='host')for(const c of connections.values())if(c.open)c.send({type:'end'});
    const old=peer,bridge=relay;relay=null;
    setTimeout(()=>{old?.destroy();bridge?.stop()},600);
    for(const id of grace.keys())cancelGrace(id);
    reactions.clear();kicked.clear();departures.clear();connections.clear();tokens.clear();peer=null;channel=null;deadline=0;
  }
  function practice(name,count=4,avatar=0){
    stop();mode='practice';room='';me='host';game=City.fresh();
    City.seat(game,me,name);
    game.players[0].avatar=City.names[avatar]?avatar:0;game.hostId=me;City.start(game,true,count);update()
  }
  function update(until=0){
    clearTimeout(timer);
    const g=game,solo=mode==='practice';
    const auto=()=>{City.timeout(g);update()};
    deadline=0;
    if(g.running){
      const actor=City.actor(g);
      const bot=actor.bot;
      const show=g.dice&&['route','land'].includes(g.phase)?City.timing(g,g.phase==='route'||!g.dice.fork).total:0;
      const ms=bot?(g.phase==='roll'?680:show+650):(solo?0:g.phase==='offer'?20000:g.phase==='roll'?35000:24000+show);
      if(ms)deadline=until?Math.min(until,Date.now()+ms):Date.now()+ms;
    }
    if(deadline)timer=setTimeout(auto,Math.max(5,deadline-Date.now()));
    broadcast();
  }
  function release(id,reason){
    if(mode!=='host'||id===me)return;
    const leaving=game.players.find(p=>p.id===id);
    if(leaving?.bot||!City.vacate(game,id,reason))return;
    cancelGrace(id);
    for(const [k,v] of tokens)if(v===id){
      tokens.delete(k);
      if(reason==='被房主移出')kicked.add(k);
      // Hold the seat by reference so a returning bidder keeps their balance.
      else departures.set(k,leaving);
    }
    const c=connections.get(id);
    connections.delete(id);
    if(c?.open){
      if(reason==='被房主移出')c.send({type:'kicked'});
      setTimeout(()=>c.close(),500);
    }
    // Removing a different seat must not grant the current player extra time.
    if(resume){
      resume.waiting.delete(id);
      if(!resume.waiting.size)return finishResume();
      return broadcast();
    }
    update(deadline);
  }
  function broadcast(){
    if(mode==='host'){
      game.viewers=[...connections.values()].filter(c=>c.open&&c.viewer).map(c=>c.viewer);
      stageExit();
      game.standbyId=staged?.c.standby?staged.packet.next:null;
    }
    if(mode==='host')for(const [id,c] of connections)if(c.open){
      sendState(id,c);
      if(staged)c.prepare?.(staged.c===c?staged.exit:moving);
    }
    if(!resume)hooks.show(publicView(me),me,mode,room,deadline);
  }
  function sendState(id,c){
      const state=publicView(id);
      if(c.viewer&&c.retired?.())state.retired=true;
      const backup=c.standby&&staged?.c===c?staged.packet:undefined;
      c.send({type:'state',boardSize:City.tiles.length,version:2,warm:true,id,game:c.compact?compact(state):state,backup,remaining:Math.max(0,deadline-Date.now())});
  }
  function handle(id,msg){
    const p=game.players.find(p=>p.id===id);
    if(!p||!p.online||p.bot||!msg)return;
    if(resume&&msg.type!=='leave')return;
    if(msg.type==='say'&&Number.isInteger(msg.i)&&lines[msg.i]&&Date.now()>=(reactions.get(id)||0)){
      reactions.set(id,Date.now()+1500);
      game.chat=[{id,name:p.name,i:msg.i,n:++game.seq},...game.chat].slice(0,8);
      return broadcast()
    }
    if(msg.type==='avatar'&&game.phase==='lobby'&&Number.isInteger(msg.i)&&City.names[msg.i]){
      if(!game.players.some(q=>q.avatar===msg.i))p.avatar=msg.i;
      broadcast();return
    }
    if(msg.type==='start'&&id===me&&City.start(game,mode==='practice',msg.count)){
      game.series=codeOf(12);departures.clear();return update()
    }
    if(msg.type==='move'&&id!==me&&(msg.rev!==game.revision||msg.series&&msg.series!==game.series)){
      const c=connections.get(id);if(c?.open)sendState(id,c);
      return
    }
    if(msg.rev===game.revision){
      if(msg.type==='next'&&id===me&&game.phase==='result'){City.reset(game);return update()}
      if(msg.type==='move'){
        if(deadline&&Date.now()>=deadline)return;
        const before=game.phase,turn=game.turn; if(City.move(game,p,msg))return update(game.phase===before&&game.turn===turn?deadline:0);
        const text='操作未生效，请检查余额、回合和行动次数';
        if(id===me)hooks.note(text);else connections.get(id)?.send({type:'notice',text,invalid:msg.rev});
        return
      }
    }
    if(msg.type==='mic'&&p.voice&&typeof msg.on==='boolean'){
      if(p.mic!==msg.on){p.mic=msg.on;broadcast()}
      return;
    }
    if(msg.type==='rtc'){
      // Bind both endpoints to the current seats; never trust a sender supplied by a guest.
      const target=game.players.find(q=>q.id===msg.to&&q.online&&q.voice&&q.voice===msg.session);
      if(!p.voice||!target||target===p||!(p.mic||target.mic))return;
      if(typeof msg.signal!=='string'||msg.signal.length>16000)return;
      const packet={type:'rtc',from:id,session:p.voice,signal:msg.signal};
      if(target.id===me)hooks.signal?.(packet);
      else connections.get(target.id)?.send(packet);
      return;
    }
    if(msg.type==='remove'&&id===me)release(msg.id,'被房主移出');
    if(msg.type==='leave'&&id!==me)release(id,'离桌');
  }
  function send(msg){
    if(mode==='guest'){
      if(msg.type==='move'){
        if(pendingMove)return hooks.note('正在同步上一次行动…');
        pendingMove={room,series:game.series,rev:msg.rev,msg:{...msg,series:game.series},delay:530,expires:Date.now()+24000};
        return resend()
      }
      if(channel?.open&&live)channel.send(msg);return
    }
    handle(me,msg);
  }
  function accept(c,e){
    let id;
    let last=Date.now();
    const check=setInterval(()=>{
      if(e!==epoch||((!id||c.protocol2)&&Date.now()-last>(c.standby?10000:18000))){drop();c.close()}
    },2000);
    const drop=()=>{
      clearInterval(check);
      if(e!==epoch||!id||connections.get(id)!==c)return;
      connections.delete(id);
      if(c.viewer){broadcast();return}
      const p=game.players.find(p=>p.id===id);p.online=false;p.mic=false;p.voice='';
      holdSeat(id);
      City.log(game,p.name+' · 离线，保留座位 30 秒');update(deadline);
    };
    c.on('close',drop);c.on('error',drop);
    c.on('data',async msg=>{
      if(e!==epoch||!msg)return;
      last=Date.now();
      // A spare transport is not a seat. No state, identity or cards before authentication.
      if(!id&&msg.type==='probe'){c.send({type:'probeOK'});return}
      if(id){
        if(connections.get(id)!==c)return;
        if(msg.type==='ping'){c.send({type:'pong',at:Number.isFinite(msg.at)?msg.at:0});return}
        if(c.viewer){
          if(msg.type==='sit'&&!resume)c.sit();
          if(msg.type==='leave'){drop();c.close()}
          return;
        }
        handle(id,msg);return;
      }
      function reject(text){
        if(c.viewer)return c.send({type:'notice',text});
        c.send({type:'denied',text});setTimeout(()=>c.close(),500);
      }
      const name=clean(msg.name);
      if(msg.boardSize!==City.tiles.length)return reject('棋盘版本不同，请双方刷新后重新开房');
      if(!['join','watch'].includes(msg.type)||!name||typeof msg.token!=='string'||!/^[A-Z2-9]{32}$/.test(msg.token))return reject('入座资料不完整');
      if(c.joining)return;
      c.joining=true;
      const seatKey=await fingerprint(msg.token);
      if(e!==epoch||!c.open)return;
      c.compact=msg.compact===true;
      c.delta=msg.delta===true;
      if(c.delta&&game.series&&msg.series===game.series&&Number.isSafeInteger(msg.lastHand)&&msg.lastHand>=0)c.sentHistory=msg.lastHand;
      const retired=()=>false;
      if(msg.type==='watch'||retired()){
        if(kicked.has(seatKey))return reject('房主已将你移出此桌');
        const viewers=[...connections].filter(([,q])=>q.viewer);
        const prior=msg.reconnect&&viewers.find(([,q])=>q.viewerKey===seatKey);
        if(!prior&&viewers.length>=8)return reject('观战席已满，请稍后再试');
        id=prior?prior[0]:'v'+(++serial);c.protocol2=true;c.viewer=name;c.sit=sit;c.viewerKey=seatKey;
        c.retired=retired;
        connections.set(id,c);
        if(prior){prior[1].send({type:'replaced'});prior[1].close()}
        broadcast();return;
      }
      sit();
      function sit(){
        if(kicked.has(seatKey))return reject('房主已将你移出此桌');
        if(retired())return reject('本场已离桌，请等下一场再入座。');
        let next=tokens.get(seatKey);
        if(next===me)return reject('你已在其他页面主持这个棋局。');
        if(next&&grace.has(next)&&!timeLeft(grace.get(next))){
          release(next,'掉线超时离桌');
          return reject('重连已超时，座位已释放。');
        }
        if(!next){
          const prior=departures.get(seatKey);
          if(prior&&game.players.includes(prior))return reject('请等本局结算后再回来观战。');
          if(game.players.some(q=>!q.departed&&q.name===name))return reject('昵称已被使用，请换一个昵称');
          next='p'+(++serial);
          if(game.running)return reject('本局已开始，可等结算后加入。');if(!City.seat(game,next,name))return reject('本桌已满，最多 '+City.LIMIT+' 人');
          if(prior){
            const seat=game.players[game.players.length-1];
            seat.stack=prior.stack||0;

            departures.delete(seatKey);
          }
          tokens.set(seatKey,next);
        }
        if(c.viewer){connections.delete(id);delete c.viewer;delete c.sit;delete c.retired;delete c.viewerKey}
        c.protocol2=msg.version===2;c.migrate=msg.migrate===true;
        c.standby=msg.standby===true;
        id=next;const old=connections.get(id);connections.set(id,c);
        cancelGrace(id);
        if(old?.open)old.send({type:'replaced'});
        if(old)setTimeout(()=>old.close(),300);
        const p=game.players.find(p=>p.id===id);p.online=true;
        p.voice=msg.voice===true?codeOf(16):'';p.mic=false;
        if(resume){
          resume.waiting.delete(id);
          if(!resume.waiting.size)return finishResume();
        }else City.log(game,p.name+(msg.reconnect?' · 重连':game.running?' · 下一场入赛':' · 入座'));
        broadcast();
      }
    });
  }
  function finishResume(){
    if(!resume)return;
    const {remaining}=resume;
    clearTimeout(resume.timer);resume=null;delete game.migrating;
    hooks.ready('你已接任房主');
    update(game.running?Date.now()+remaining:0);
  }
  function takeOver(packet){
    const history=packet.history||game.history;
    game=packet.state;game.history=history;serial=packet.serial;
    monitor(packet.watchCode||codeOf(32),(packet.term||0)+1,me);announce();
    for(const [k,id] of packet.tokens)tokens.set(k,id);
    for(const k of packet.kicked)kicked.add(k);
    for(const [k,value] of packet.seats)departures.set(k,typeof value==='string'?game.players.find(p=>p.id===value):value);
    const previous=game.hostId,leaving=game.players.find(p=>p.id===previous);
    if(packet.interrupted){
      leaving.online=false;
      City.log(game,leaving.name+' · 房主离线，保留座位');
    }else{
      for(const [k,id] of tokens)if(id===previous){tokens.delete(k);departures.set(k,leaving)}
      City.vacate(game,previous,'房主离桌');
    }
    game.hostId=me;
    const remaining=packet.remaining;
    const waiting=new Set();
    const previousGrace=new Map(packet.grace||[]);
    const elapsed=Math.max(0,Date.now()-(packet.receivedAt??Date.now()));
    for(const p of game.players){
      if(p.departed||p.bot)continue;
      p.mic=false;
      if(p.id===me){
        p.voice=hooks.voiceCapable?codeOf(16):'';
        City.log(game,p.name+' · 接任房主');
        continue;
      }
      if(p.online)waiting.add(p.id);
      p.online=false;p.voice='';
      const left=previousGrace.has(p.id)?previousGrace.get(p.id)-elapsed:
        p.id===previous?GRACE_MS-(Date.now()-(packet.lostAt??Date.now())):GRACE_MS;
      holdSeat(p.id,left);
    }
    game.migrating=true;
    resume={waiting,remaining,timer:setTimeout(finishResume,12000)};
    if(!waiting.size)finishResume();
  }
  function connect(name,code='',rejoining=false,takeover=null,watch=false){
    stop(rejoining);const e=epoch;room=takeover?.room||code||codeOf(6);mode=code?'guest':'host';me=takeover?.next||'host';
    if(!rejoining)attempt=0;
    if(tokenRoom!==room){
      tokenRoom=room;token=codeOf(32);
      // Reuse this room's identity across tabs. No name-based claims on other seats.
      try{
        token=localStorage.getItem(key(room))||sessionStorage.getItem(key(room))||token;
        localStorage.setItem(key(room),token);
      }catch{
        try{token=sessionStorage.getItem(key(room))||token;sessionStorage.setItem(key(room),token)}catch{}
      }
    }
    hooks.busy(takeover?'正在接任房主，等待队员回桌…':watch?'正在连接观战席…':rejoining?'正在恢复原座位…':code?'正在连接房主…':'正在创建房间…');
    const fail=(text,canRetry=true)=>{
      if(epoch!==e)return;
      stop();
      hooks.fail(text,canRetry?code:'',watch);
    };
    const recover=()=>{
      if(e!==epoch)return;
      const wasLive=live;
      stop(true);
      if(wasLive&&spare)scheduleElection();
      if(attempt>=5&&!spare){clearGuard();return hooks.fail('暂时无法连接棋局。网络恢复后可用原房间号重进。',code,watch)}
      hooks.busy(watch?'正在恢复观战…':spare?'正在检查房主连接，准备接管棋局…':'正在重连，掉线超过 30 秒将自动离桌…');
      const again=()=>{
        if(epoch!==e+1)return;
        if(navigator.onLine===false){retry=setTimeout(again,1200);return}
        connect(name,code,true,null,watch);
      };
      wake=again;
      retry=setTimeout(again,[120,350,700,1200][Math.min(attempt++,3)]+City.rand(120));
    };
    waiter=setTimeout(()=>{
      if(rejoining)return recover();
      if(takeover){
        hooks.busy('正在恢复联机服务，棋局进度已保留…');
        retry=setTimeout(()=>{if(e===epoch&&!live)connect(name,'',false,takeover)},1500);
        return;
      }
      fail(code?'未收到房主回应。请核对房间号，确保房主页面在前台。若在微信内，请用系统浏览器打开。':'暂时无法连接联机服务，请切换网络后重试。');
    },rejoining?(attempt<=2?4500:6500):25000);
    notifyTimer=setTimeout(()=>{
      if(epoch===e&&!live)hooks.busy(code?'正在尝试备用中继，请保持房主页面在前台…':'正在连接备用中继…');
    },4500);
    const prefix='zatycoon-lzh-v2-';
    async function hosted(){
      if(e!==epoch||live||code)return;
      if(takeover){
        live=true;clearTimeout(waiter);
        takeOver(takeover);return;
      }
      const seatKey=await fingerprint(token);
      if(e!==epoch||live)return;
      game=City.fresh();game.series=codeOf(12);City.seat(game,me,name);
      game.hostId=me;tokens.set(seatKey,me);
      monitor(codeOf(32),1,me);
      game.voiceEnabled=true;game.players[0].voice=hooks.voiceCapable?codeOf(16):'';
      live=true;clearTimeout(waiter);hooks.ready();update();
    }
    let allowWarm=true,swapping=false;
    function replenish(delay=1800){
      if(!code||e!==epoch||!live||alternate||!allowWarm)return;
      clearTimeout(refillTimer);
      refillTimer=setTimeout(()=>{
        if(e!==epoch||!live||alternate||!channel)return;
        if(channel.relay){
          relay?.refill?.(channel);
          if(window.Peer&&window.RTCPeerConnection){
            const old=peer;peer=null;old?.destroy();direct();
          }
        }else{
          relay?.stop();relay=null;bridge();
        }
        replenish(16000);
      },delay+City.rand(450));
    }
    async function opened(c){
      if(e!==epoch){c.close();return}
      if(!code){
        if(!live)await hosted();
        if(e===epoch&&live)accept(c,e);
        return;
      }
      let last=Date.now(),turnEnds=0,lastTick=0,missedAt=0,lastReply=0;
      const dropped=()=>{
        if(e!==epoch)return;
        if(alternate===c){
          alternate=null;clearInterval(probeTimer);replenish();return;
        }
        if(channel!==c)return;
        if(spare)spare.lostAt??=Date.now();
        if(spare&&turnEnds)spare.remaining=Math.max(0,Math.min(spare.remaining,turnEnds-last));
        if(!swapping&&alternate?.open&&Date.now()-alternate.checked<12500){
          const next=alternate;
          alternate=null;channel=next;swapping=true;clearTimeout(waiter);
          clearInterval(heartbeat);clearInterval(probeTimer);clearTimeout(refillTimer);
          if(c.open)c.close();
          hooks.voiceStop?.();
          hooks.busy('正在切换线路，保留原座位…');
          waiter=setTimeout(()=>{if(epoch===e&&swapping)recover()},2800);
          next.activate();
          return;
        }
        recover();
      };
      c.on('close',dropped);c.on('error',dropped);
      c.on('data',msg=>{
        if(e!==epoch||!msg)return;
        if(alternate===c&&msg.type==='probeOK'){
          c.checked=Date.now();hooks.network?.(network());return;
        }
        if(channel!==c||msg.type==='probeOK')return;
        last=Date.now();
        if(msg.type==='pong'){
          lastReply=last;missedAt=0;
          if(msg.at>0&&last>=msg.at)c.latency=last-msg.at;
          hooks.network?.(network());return;
        }
        if(msg.type==='succession')expand(msg.state);
        if(msg.type==='notice'&&pendingMove&&msg.invalid===pendingMove.rev)settled();
        if(msg.type==='succession'&&live&&msg.room===room&&msg.next===me&&msg.state?.hostId===game.hostId){
          if(turnEnds&&game.revision===msg.state.revision)msg.remaining=Math.min(msg.remaining,Math.max(0,turnEnds-Date.now()));
          msg.receivedAt=msg.prepared&&spare?.receivedAt?spare.receivedAt:Date.now();
          return connect(name,'',false,msg);
        }
        if(msg.type==='moving'&&live)return recover();
        if(msg.type==='denied')return fail(msg.text);
        if(msg.type==='kicked')return fail('房主已将你移出此桌。',false);
        if(msg.type==='end')return fail('房主已解散棋局',false);
        if(msg.type==='replaced')return fail('原座位已在其他页面恢复。',false);
        if(msg.type==='rtc'&&live)return hooks.signal?.(msg);
        if(msg.type==='fun'&&live)return hooks.fun?.(msg);
        if(msg.type==='notice'&&live)return hooks.note?.(msg.text);
        if(msg.type!=='state')return;
        if(msg.boardSize!==City.tiles.length)return fail('棋盘版本不同，请双方刷新后重新开房');
        lastReply=last;missedAt=0;
        expand(msg.game);expand(msg.backup?.state);
        if(live&&!swapping&&msg.game.series===game.series&&msg.game.revision<game.revision)return;
        clearTimeout(election);
        if(!live||swapping){
          if(msg.version!==2)clearInterval(heartbeat);
          const switched=swapping;
          clearTimeout(waiter);live=true;swapping=false;attempt=0;lastReply=last;
          allowWarm=msg.warm===true;
          if(!allowWarm){
            alternate?.close();relay?.stop(c.relay?c:null);
            if(c.relay){const old=peer;peer=null;old?.destroy()}
          }else replenish(switched?1400:6500);
          hooks.ready(c.relay?'中继':'直连',switched||rejoining);
          c.prepare?.(leavingTable);
        }
        me=msg.id;game=msg.game;
        watch=me.startsWith('v');
        if(msg.backup?.next===me&&msg.backup.room===room&&msg.backup.state.hostId===game.hostId){
          monitor(msg.backup.watchCode,msg.backup.term,game.hostId);
          spare=msg.backup;spare.history=game.history;lastBeat=spare.receivedAt=Date.now();
        }else if(watchCode)clearGuard();
        if(msg.game.migrating){c.resuming=true;hooks.busy('房主已交接，正在恢复棋局…');return}
        if(c.resuming){c.resuming=false;hooks.ready('棋局已恢复')}
        turnEnds=msg.remaining?Date.now()+msg.remaining:0;
        if(pendingMove){
          if(game.revision!==pendingMove.rev||game.series!==pendingMove.series)settled();
          else if(!repeatTimer||rejoining&&c.restored!==true){c.restored=true;resend()}
        }
        hooks.show(game,me,mode,room,turnEnds);
      });
      c.activate=()=>{
        last=lastTick=Date.now();missedAt=0;
        const reconnect=swapping||rejoining;
        c.send({type:watch?'watch':'join',name,token,boardSize:City.tiles.length,version:2,reconnect,delta:true,
          series:reconnect?game?.series:undefined,lastHand:game?.history?.[0]?.hand||0,
          compact:true,migrate:true,standby:true,voice:!!hooks.voiceCapable});
        const check=(resume=false)=>{
          if(e!==epoch||channel!==c)return;
          const now=Date.now(),woke=resume||now-lastTick>3200;
          lastTick=now;
          if(!c.open)return dropped();
          if(!live||swapping){
            if(now-last>(alternate?.checked?2300:6000))dropped();
            return;
          }
          // A throttled tab gets a fresh probe before we disconnect it.
          if(woke||now-(allowWarm?lastReply:last)>Math.min(7800,3200+3*(c.latency||0))){
            if(!woke&&missedAt&&now-missedAt>=1100)return dropped();
            if(!missedAt||woke)missedAt=now;
          }
          c.send({type:'ping',at:now});
        };
        wake=()=>check(true);
        heartbeat=setInterval(check,1250);
      };
      if(!channel){channel=c;c.activate();return}
      if(!allowWarm||swapping||(alternate&&(c.relay||!alternate.relay))){c.close();return}
      const old=alternate;alternate=c;old?.close();clearInterval(probeTimer);clearTimeout(refillTimer);
      if(!channel.relay||!c.relay)relay?.stop(channel.relay?channel:c);
      const probe=()=>{
        if(e!==epoch||alternate!==c)return;
        if(!c.open||Date.now()-(c.checked||last)>14500){dropped();c.close();return}
        c.send({type:'probe'});
      };
      probe();probeTimer=setInterval(probe,3500);
    }
    function bridge(){
      if(e===epoch&&!relay&&(!code||allowWarm))relay=Relay.start(room,!code,hosted,opened,rejoining);
    }
    function direct(){
      if(e!==epoch||!window.Peer||!window.RTCPeerConnection)return bridge();
      let p;
      try{
        // An explicit client ID avoids a separate HTTP request for ID allocation.
        p=peer=new Peer(code?'zatycoon-g-'+codeOf(20):prefix+room,{debug:0});
      }catch{return bridge()}
      const current=()=>e===epoch&&p===peer;
      function restore(){
        if(!current()||channel&&!channel.relay)return;
        clearTimeout(signaling);
        signaling=setTimeout(()=>{
          if(!current()||channel&&!channel.relay)return;
          if(p.destroyed)return direct();
          if(p.disconnected){
            try{p.reconnect()}catch{restore()}
          }
        },2500+City.rand(1000));
      }
      p.on('error',err=>{
        if(!current())return;
        bridge();
        if(err.type==='peer-unavailable'&&code&&rejoining&&!channel){
          clearTimeout(signaling);
          signaling=setTimeout(()=>{if(current()&&!channel&&!p.disconnected&&!p.destroyed)dial()},900+City.rand(300));
          return;
        }
        if(err.type==='unavailable-id'&&takeover){
          peer=null;p.destroy();clearTimeout(signaling);
          signaling=setTimeout(direct,1800);return;
        }
        if(err.type==='unavailable-id'&&!code&&!live)return fail('房间号冲突，请重新创建房间。');
        if(p.destroyed||p.disconnected)restore();
      });
      p.on('disconnected',restore);
      p.on('connection',c=>{if(current()&&!code)opened(c);else c.close()});
      function dial(){
        if(!current()||channel&&(!channel.relay||alternate&&!alternate.relay))return;
        if(!code)return hosted();
        const c=p.connect(prefix+room,{reliable:true,serialization:'json'});
        if(!c)return bridge();
        c.on('open',()=>opened(c));
        c.on('error',()=>{if(current()&&!channel)bridge()});
      }
      p.on('open',dial);
    }
    if(!code||rejoining)bridge();
    else setTimeout(bridge,350);
    const tryDirect=()=>{
      if(e!==epoch)return;
      if(takeover)signaling=setTimeout(direct,850);
      else direct()
    };
    if(window.Peer)tryDirect();
    else prepareDirect().then(tryDirect);
  }
  // PeerJS probes WebRTC synchronously at evaluation. Load it only for a room.
  let peerScript;
  function prepareDirect(){
    if(window.Peer||!window.RTCPeerConnection)return Promise.resolve();
    if(!peerScript){
      peerScript=new Promise(done=>{
        const script=document.createElement('script');
        script.src='peerjs.min.js';
        script.onload=()=>done();
        script.onerror=()=>{peerScript=null;script.remove();done()};
        document.head.appendChild(script)
      })
    }
    return peerScript
  }
  function successor(){return staged?.packet.state.players.find(p=>p.id===staged.packet.next)?.name}
  return {init:h=>hooks=h,prepareDirect,practice,send,connect,watch:(name,code)=>connect(name,code,false,null,true),clean,stop,leave,successor,network};
})();
