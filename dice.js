'use strict';
// Orthographic projection of six local face planes. Keep the winning face forward at rest.
const Dice=(()=>{
 const canvas=document.getElementById('dice'),ctx=canvas.getContext('2d');
 const dots=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,1],[-1,1],[1,-1]]];
 dots.push([...dots[4],[0,0]],[...dots[4],[-1,0],[1,0]]);
 let raf=0;
 function stop(){cancelAnimationFrame(raf);canvas.hidden=true}
 function play(n,duration,tone){
  stop();canvas.hidden=false;canvas.setAttribute('aria-label','掷出 '+n+' 点');
  const start=performance.now(),other=[1,2,3].filter(i=>i!==Math.min(n,7-n));
  const faces=[other[0],other[1],n,7-other[0],7-other[1],7-n];
  let impact=0;
  function frame(now){
   const p=Math.min(1,(now-start)/duration),r=Math.min(1,p/.77),k=1-r;
   const az=-.075+4*k*k,ay=-.21-8*k*k,ax=.19+12*k*k;
   const cs=Math.cos,sn=Math.sin;
   const axes=[[1,0,0],[0,1,0],[0,0,1]].map(([x,y,z])=>{
    let b=y*cs(ax)-z*sn(ax),c=z*cs(ax)+y*sn(ax),a=x*cs(ay)+c*sn(ay);
    return [a*cs(az)-b*sn(az),a*sn(az)+b*cs(az),c*cs(ay)-x*sn(ay)]
   });
   const lift=r<.55?75*sn(r/.55*Math.PI):r<.84?22*sn((r-.55)/.29*Math.PI):6*sn((r-.84)/.16*Math.PI);
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,360,244);
   ctx.globalAlpha=Math.min(1,(1-p)*13,.22+p*16);ctx.translate(180-133*k*k,190);
   ctx.fillStyle='#0b253859';ctx.beginPath();ctx.ellipse(0,0,53-lift*.23,12,0,0,7);ctx.fill();
   if(r>=[0,.55,.84,1][impact])tone([282,390,530,830][impact++]);
   if(r>.55&&r<1)for(let i=0;i<8;i++){
    const a=i*2.4;ctx.fillStyle=i%2?'#ffdc3f':'#fff';ctx.beginPath();
    ctx.arc(Math.cos(a)*(55+110*(r-.55)),-22-38*Math.sin((r-.55)*6)+Math.sin(a)*24,8*(1-r),0,7);ctx.fill()
   }
   ctx.translate(0,-53-lift);let s=38+Math.sin(Math.PI*r)*4;
   ctx.scale(s,s);
   axes.forEach((axis,i)=>{
    const sign=axis[2]>0?1:-1,j=faces[i+(sign<0?3:0)];
    if(Math.abs(axis[2])<.001)return;
    const a=axes[(i+1)%3],b=axes[(i+2)%3];
    ctx.save();ctx.transform(...[a[0],a[1],b[0],b[1],sign*axis[0],sign*axis[1]]);
    ctx.fillStyle=axis[2]*sign>.77?'#fffdf1':axis[1]*sign<0?'#ffe1a6':'#b4d7fa';
    ctx.lineJoin='round';ctx.strokeStyle='#25406b';ctx.lineWidth=.085;ctx.beginPath();ctx.roundRect(-1,-1,2,2,.155);ctx.stroke();ctx.fill();
    ctx.lineWidth=.045;ctx.strokeStyle='#ffffffb0';ctx.strokeRect(-.91,-.91,1.82,1.82);
    for(const [x,y] of dots[j]){
     ctx.beginPath();ctx.arc(x*.55,y*.55,j===1?.344:.188,0,7);ctx.fillStyle=j===1||j===4?'#fa3846':'#173766';ctx.fill();
    }
    ctx.restore()
   });
   if(p<1)raf=requestAnimationFrame(frame);else stop()
  }
  raf=requestAnimationFrame(frame)
 }
 return {play,stop}
})();
