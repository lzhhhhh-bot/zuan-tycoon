'use strict';
// Model space: front +Z, one road tile per unit. Static parts are packed by Models.
const Architecture=(()=>{
 const T=window.THREE;if(!T)return null;
 const barrel=new T.CylinderGeometry(1,1,1,16),cone=new T.CylinderGeometry(.05,1,1,16),
  bowl=new T.CylinderGeometry(1,.64,1,16),ball=new T.SphereGeometry(1,12,8),
  loop=new T.TorusGeometry(1,.14,7,24),hip=new T.CylinderGeometry(.28,1,1,4);
 const cream=0xfff2cf,white=0xfffeef,ink=0x22365a,glass=0x2373a0,ice=0x6de9ff,
  gold=0xffb31d,red=0xf34439,leaf=0x42bd66,wood=0x994432,sea=0x08bfae;
 const paints=[[red,0x008476,0x933266,0xe5323e,0xc85222,0x624ebd,0xfa7ca6,0x008975,0x4272ce,0xff8527],
 [0x743cc7,red,0x018fd7,0x253397,0xbc2084,0x6e4fda,0x028f87,0xde3744,0xe95195,0x2c5279],
 [0x236fdb,sea,red,0x4956bf,0xcc6730,0x653fd1,0x225cd1,0x17aaa9,0x304274,0x28975b],
 [0x097fbe,0xe34836,0xf67d20,0x175fc3,0x008381,0x7a60aa,0x009566,red,0x395dbb,0x038fb0],
 [0x214377,0x057975,0xad3d36,0x903450,0x103653,0x275290,0x5a31ac,0x35676e,ink,0xb44428],
 [0x2264ad,0xd9502e,0x41a266,0x3770ba,0x8d4338,0xfe664a,0x356185,0x1298b5,0xd8417a,0x973832]];
 function build({put,B},root,t,l,owner){
  const k=t.sector,alt=t.name.startsWith('新'),v=City.titles[k].indexOf(t.name.slice(-2));
  const paint=paints[k][v],trim=alt?0xffcb48:white,side=alt?-1:1;
  const box=(...a)=>B(root,...a),shape=(geo,...a)=>put(root,geo,...a);
  const cyl=(c,x,y,z,r,h,...rot)=>shape(barrel,c,x,y,z,r,h,r,...rot);
  const orb=(c,x,y,z,r,h=r,d=r)=>shape(ball,c,x,y,z,r,h,d);
  const ring=(c,x,y,z,r)=>shape(loop,c,x,y,z,r,r,r);
  const roof=(x,y,z,r,h,c=paint)=>shape(hip,c,x,y+h/2,z,r*1.414,h,r*1.414,0,0,Math.PI/4);
  const glassBox=(x,y,z,w,h,d,c=paint)=>{
   box(c,x,y+h/2,z,w,h,d);box(glass,x,y+h*.54,z,w+.012,h*.52,d+.012);
   for(let s of [-1,1]){
    box(trim,x+s*w*.32,y+h*.54,z,.024,h*.62,d+.015);
    box(trim,x,y+h*.54,z+s*d*.32,w+.015,h*.62,.024)
   }
   box(trim,x,y+h,z,w+.035,.048,d+.035)
  };
  const tree=(x,z,h=.29)=>{
   cyl(wood,x,.14+h/2,z,.023,h);
   for(let j=0;j<5;j++){
    const a=1.257*j;
    box(j%2?leaf:0x96db48,x+.072*Math.sin(a),.14+h,z+.072*Math.cos(a),.068,.043,.19,0,.34,a)
   }
  };
  const flag=(x,y,z)=>{
   cyl(ink,x,y+.157,z,.012,.32);orb(gold,x,y+.32,z,.023);
   box(owner,x-.086,y+.248,z,.17,.103,.022);
   box(white,x-.132,y+.248,z,.023,.095,.024);
  };
  box(0x426080,0,.046,0,.82,.092,.82);box(owner,0,.104,0,.82,.054,.82);
  box(cream,0,.136,0,.768,.026,.768);
  if(t.big){for(let d of [-1,1])cyl(gold,d*.35,.166,.35,.035,.047)}
  let y=.15;
  function icon(x,z){
   const base=y;
   const disc=(c,r,h)=>{cyl(c,x,y+h*.5,z,r,h);y+=h};
   if(k===0){
    if(v===9){disc(wood,.188,.025);orb(trim,x,y,z,.173,.151,.173);orb(gold,x,y+.162,z,.032)}
    else if([0,3].includes(v)){
     shape(bowl,v===3?red:trim,x,y+.078,z,.18,.156,.18);y+=.16;
     cyl(v===9?leaf:gold,x,y,z,.154,.032);
     for(let d of [-1,1]){orb(d>0?red:white,x+d*.063,y+.028,z+.023,.047);box(wood,x+.078+d*.029,y+.088,z-.038,.018,.235,.018,-.42)}
    }else if(v===1||v===7){
     ring(trim,x+.133,y+.102,z,.071);disc(white,.18,.026);disc(v===7?cream:sea,.134,.172);disc(wood,.116,.012);
     orb(white,x,y+.007,z,.06,.008,.033);
    }else if(v===2){disc(0x51224c,.104,.19);disc(0x361b40,.05,.104);disc(gold,.06,.036);cyl(cream,x,base+.099,z,.108,.081)}
    else if(v===4||v===5){for(let s of [-1,1]){box(wood,x+s*.07,y+.14,z,.021,.33,.02,s*.22);
     for(let j=0;j<3;j++)orb([red,gold,wood][j],x+s*(.05+.015*j),y+.1+j*.074,z,.055)}}
    else {disc(0xf87397,.18,.099);disc(white,.184,.045);disc(0xfe94af,.121,.079);disc(white,.128,.04);orb(red,x,y+.044,z,.052)}
   }else if(k===1){
    if([0,7].includes(v)){cyl(ink,x,y+.18,z,.18,.105,0,Math.PI/2);cyl(trim,x,y+.18,z+.062,.178,.028,0,Math.PI/2);
     for(let i=0;i<5;i++)cyl(ink,x+.105*Math.cos(i*1.257),y+.18+.105*Math.sin(i*1.257),z+.082,.041,.024,0,Math.PI/2)}
    else if(v===2||v===8){
     let r=.18+.044*l;ring(gold,x,y+r+.05,z,r);
     for(let i=0;i<8;i++){let a=i*.7854;box(cream,x,y+r+.05,z,.016,2*r,.02,a);
      orb([red,ice,gold,sea][i%4],x+r*Math.cos(a),y+r+.05+r*Math.sin(a),z+.025,.048)}
     cyl(red,x,y+r+.05,z+.025,.063,.112,0,Math.PI/2)
    }else if(v===5){box(ink,x,y+.036,z,.327,.078,.245);disc(ink,.03,.195);orb(red,x,y+.032,z,.106)}
    else if(v===6||v===3){orb(v===6?gold:ice,x,y+.164,z,.164);ring(ink,x,y+.164,z,.148);box(white,x,y+.165,z,.03,.032,.349)}
    else if(v===4){for(let d of [-1,1]){cyl(gold,x+d*.086,y+.196,z,.023,.29);orb(cream,x+d*.086-.043,y+.069,z,.081,.055,.047)}box(gold,x,y+.33,z,.22,.065,.049,.11)}
    else{shape(cone,paint,x,y+.119,z,.26,.246,.26);orb(gold,x,y+.263,z,.044)}
   }else if(k===2){
    if(v===6){disc(ink,.076,.061);disc(white,.104,.29);shape(cone,red,x,y+.095,z,.105,.19,.105);
     cyl(glass,x,y-.092,z+.093,.049,.036,0,Math.PI/2);for(let s of [-1,1])box(red,x+s*.111,y-.211,z,.067,.156,.067,s*.3)}
    else if(v===4){disc(ink,.083,.146);box(trim,x,y+.105,z,.321,.206,.24);
     for(let d of [-1,1]){box(glass,x+d*.077,y+.122,z+.123,.074,.076,.021);box(gold,x+d*.187,y+.13,z,.064,.107,.139)}
     box(ink,x,y+.045,z+.133,.126,.023,.019);orb(red,x,y+.243,z,.042)}
    else if(v===2||v===7){disc(trim,.069,.28);orb(red,x,y+.062,z,.069);ring(ice,x,y+.062,z,.126);ring(trim,x,y+.062,z,.199)}
    else if(v===1){for(let d of [-1,0,1])orb(white,x+d*.113,y+(d?.103:.165),z,.11,.115,.09)}
    else if(v===9){disc(ink,.123,.04);disc(leaf,.122,.24);disc(white,.125,.042);disc(ink,.056,.036);box(white,x,y-.173,z+.123,.114,.032,.02);box(white,x,y-.173,z+.123,.032,.114,.02)}
    else if(v===0||v===5||v===8){
     box(ink,x,y+.153,z,.33,.3,.134);box(ice,x,y+.153,z+.07,.203,.173,.019);
     for(let d of [-1,1])for(let j of [-1,0,1])box(gold,x+d*.182,y+.153+j*.083,z,.063,.029,.064)
    }else{disc(ink,.04,.108);shape(bowl,trim,x,y+.144,z,.223,.127,.223,-.48,.31);orb(gold,x-.094,y+.285,z+.042,.053)}
   }else if(k===3){
    if(v===3){orb(white,x,y+.143,z,.068,.078,.314);box(paint,x,y+.142,z,.571,.046,.134);box(red,x,y+.236,z-.236,.032,.169,.092,0,-.35)}
    else if(v===4){
     for(let j=0;j<3;j++){
      let a=x+(j===2?0:j?.123:-.123),h=y+(j===2?.239:.077);
      box([sea,red,gold][j],a,h,z,.219,.151,.172);box(trim,a,h,z,.037,.154,.174)
     }
    }else if(v===7){
     disc(ink,.135,.046);
     for(let j=0;j<3;j++)disc(j%2?cream:red,.094-j*.009,.086);
     disc(ink,.132,.024);disc(gold,.084,.106);shape(cone,red,x,y+.062,z,.146,.127,.146)
    }else if(v===1){
     box(gold,x,y+.21,z,.074,.42,.072);box(gold,x,y+.405,z,.591,.049,.069);box(ink,x-.234,y+.36,z,.106,.099,.098);
     box(ink,x+.214,y+.28,z,.015,.24,.015);box(red,x+.214,y+.14,z,.119,.098,.115)
    }else if(v===0||v===9){shape(bowl,paint,x,y+.073,z,.25,.136,.125);box(white,x,y+.188,z,.312,.117,.169);cyl(red,x-.074,y+.264,z,.043,.103)}
    else if(v===6){box(cream,x,y+.128,z,.36,.25,.066);for(let d of [-1,1])box(red,x+d*.085,y+.175,z+.041,.226,.024,.022,d*.61)}
    else {box(v===8?ice:gold,x,y+.13,z,.312,.162,.17);box(ink,x,y+.162,z+.09,.27,.067,.02);
     for(let d of [-1,1])cyl(ink,x+d*.099,y+.06,z+.071,.056,.081,0,Math.PI/2)}
   }else if(k===4){
    if(v===8){box(ink,x,y+.161,z,.357,.32,.17);cyl(gold,x,y+.159,z+.094,.128,.061,0,Math.PI/2);
     ring(wood,x,y+.159,z+.132,.092);for(let j=0;j<3;j++)box(wood,x,y+.159,z+.14,.022,.171,.024,j*1.047)}
    else if(v===6){shape(cone,ice,x,y+.103,z,.186,.206,.186,Math.PI);shape(hip,trim,x,y+.243,z,.225,.086,.225,0,0,.78)}
    else if([2,8,0].includes(v)){
     cyl(ink,x,y+.178,z,.175,.14,0,Math.PI/2);ring(gold,x,y+.178,z+.073,.157);
     for(let d of [-1,1])box(trim,x+d*.036,y+.206,z+.09,.03,.135,.022,d>0?.99:0);
    }else if(v===4||v===1){for(let i=0;i<4;i++)box([sea,ice,red,gold][i],x+(i-1.5)*.09,y+.05*(i+1),z,.072,.1*(i+1),.13)}
    else{cyl(gold,x,y+.172,z,.17,.086,0,Math.PI/2);ring(cream,x,y+.172,z+.046,.145);
     for(let d of [-1,1])box(wood,x+d*.04,y+.22,z+.052,.028,.13,.026,d*.77);
     box(wood,x,y+.129,z+.052,.026,.127,.027);box(wood,x,y+.143,z+.052,.126,.023,.027)}
   }else{
    if(v===5||v===1||v===8){cyl(wood,x,y+.15,z,.019,.3);shape(cone,v===8?red:paint,x,y+.32,z,.229,.16,.229);orb(gold,x,y+.405,z,.026)}
    else if(v===7||v===3){for(let d of [-1,1]){cyl(red,x+d*.093,y+.121,z,.058,.255);cyl(ink,x+d*.093,y+.212,z,.061,.052)}}
    else if(v===4){disc(wood,.17,.104);disc(ice,.151,.024);for(let d of [-1,0,1])orb(white,x+d*.073,y+.082,z,.029,.064,.026)}
    else if(v===0){for(let s of [-1,1])box(gold,x+s*.099,y+.132,z,.061,.26,.05);box(gold,x,y+.133,z,.205,.051,.05)}
    else{roof(x,y,z,.222,.158);orb(gold,x,y+.18,z,.038)}
   }
   y=base
  }
  // The ground plan and roofline change at each tier, independently of the business emblem.
  const x=l===2?.11*side:0;
  if(k===0){
   const w=l?.59:.435;
   if(!l){
    box(paint,0,.243,0,w,.182,.37);
    for(let s of [-1,1])box(wood,s*.19,.356,0,.029,.39,.039);
    box(cream,0,.346,.045,.51,.034,.427);y=.55;
   }else{
    glassBox(x,y,-.057,w,.295,.47);y+=.32;
    if(l>=2){glassBox(x,y,-.09,.446,.232,.365);y+=.25;
     glassBox(-side*.236,.15,.106,.227,.28,.37,wood);tree(-side*.29,-.248)}
    if(l===3){roof(0,y,-.085,.318,.114);y+=.105;glassBox(0,y,-.081,.368,.206,.298);y+=.234}
   }
   for(let j=-3;j<=3;j++){
    let c=j%2?paint:trim,u=(w+.104)/7;
    box(c,x+j*u,l?.425:.518,l?.249:.039,u+.002,.047,l?.224:.516,0,l?.274:.064);
    box(c,x+j*u,l?.372:.469,l?.342:.274,u,.073,.03)
   }
   if(l){for(let s of [-1,1])orb(red,x+s*.243,.334,.27,.049,.075,.049);
    if(alt||v===1||v===3){roof(x,y,-.075,.275,.102);y+=.102}}
  }else if(k===1){
   const h=[.173,.34,.493,.657][l],r=l?.292:.219;
   if(v%2||v===2){
    cyl(paint,0,y+h/2,0,r,h);cyl(ink,0,y+h*.48,0,r+.005,h*.44);
    for(let j=0;j<10;j++){let a=j*.628;cyl(trim,r*Math.cos(a),y+h/2,r*Math.sin(a),.018,h)}
    cyl(gold,0,y+h,0,r+.04,.062)
   }else{glassBox(0,y,0,r*2,h,r*1.8);box(ink,0,y+h*.5,r*.91,r*1.67,h*.6,.03)}
   if(l){box(paint,0,y+h*.69,.283,.611,.106,.13);for(let j=-3;j<=3;j++)orb(gold,j*.084,y+h*.69,.351,.026)}
   if(l>=2)for(let d of [-1,1]){
    let H=h+(d===side?.132:.015);cyl(ink,d*.284,y+H/2,.177,.075,H);cyl(gold,d*.284,y+H,.177,.08,.048);
    shape(cone,paint,d*.284,y+H+.106,.177,.103,.196,.103)
   }
   y+=h+.032;
   if(l===3){cyl(trim,0,y+.074,0,.207,.143);cyl(paint,0,y+.164,0,.248,.047);y+=.19}
  }else if(k===2){
   const h=[.205,.398,.705,.974][l];
   if(l>=1){glassBox(0,y,0,.643,.172,.567);y+=.19}
   if(v%2===0){
    box(ink,x,y+h/2,-.04,.351,h,.337);
    for(let j=0;j<=l+1;j++)box(j%2?ice:paint,x,y+(j+.5)*h/(l+2),-.04,.391,h/(l+2)*.6,.366,0,0,alt?j*.16:0)
   }else{
    cyl(glass,x,y+h/2,-.04,.211,h);
    for(let j=0;j<=l+1;j++)cyl(ice,x,y+j*h/(l+2),-.04,.224,.033)
   }
   if(l>=2)for(let d of l===2?[-side]:[-1,1]){
    let H=d===side?.577:.406;glassBox(d*.252,y,.083,.168,H,.267);
    cyl(ice,d*.248,y+H+.094,.083,.019,.226)
   }
   y+=h;box(trim,x,y,-.04,.429,.067,.421);y+=.034;
  }else if(k===3){
   const h=l?.33:.19;
   if(l===0){box(paint,0,y+h/2,0,.545,h,.366);for(let j=-3;j<=3;j++)box(trim,j*.077,y+h/2,0,.022,h,.38)}
   else{
    box(paint,0,y+h/2,-.099,.657,h,.435);
    for(let s of [-1,1]){box(ink,s*.155,y+.126,.126,.254,.252,.025);
     for(let j=0;j<3;j++)box(ice,s*.155,y+.10+j*.05,.143,.236,.019,.015)}
    box(trim,0,y+h,-.075,.725,.049,.52);
    for(let j=-1;j<=1;j++)box([red,gold,sea][j+1],j*.197,.216,.257,.182,.129,.144)
   }
   y+=h+.026;
   if(l>=2){glassBox(x,y,-.107,.372,.293,.352);box(gold,-side*.24,y+.087,-.157,.178,.174,.25);y+=.316}
   if(l===3){cyl(ink,0,y+.147,-.104,.106,.29);shape(bowl,ice,0,y+.321,-.102,.228,.168,.228);cyl(trim,0,y+.424,-.102,.24,.049);y+=.45}
  }else if(k===4){
   for(let j=0;j<3;j++)box(j===2?trim:0xd0c3ad,0,y+j*.031,.02,.72-j*.061,.05,.697-j*.055);y+=.086;
   const h=l?.321:.21;
   box(paint,0,y+h/2,-.058,.517,h,.307);
   for(let j=0;j<(l?5:3);j++){let a=(j-(l?2:1))*(l?.124:.209);
    cyl(cream,a,y+h/2,.198,.039,h);cyl(gold,a,y+h-.03,.198,.053,.049)}
   y+=h;box(trim,0,y,0,.693,.058,.599);y+=.034;
   if(l>=2){glassBox(0,y,0,.458,.341,.403,paint);y+=.365;
    if(l===3){glassBox(0,y,0,.324,.284,.313);y+=.296;
     for(let s of [-1,1])cyl(gold,s*.282,.758,0,.045,.426)}
   }
   if(l){if(v%2)roof(0,y,0,l===1?.338:.243,.147,gold);
    else orb(gold,0,y,0,l===1?.267:.209,.157,l===1?.267:.209);y+=.137}
  }else{
   const resort=[3,5,7,0].includes(v);
   if(l){box(ice,0,.168,.183,.57,.047,.308);tree(-side*.266,.24,.263+l*.051)}
   let levels=l+1;
   for(let j=0;j<levels;j++){
    const w=(l?.57:.429)-j*.073;
    if(resort){
     let h=.21+j*.011;
     glassBox(x,y,-.108,w,h,.325,paint);y+=h;
     box(cream,x,y,.069,w+.054,.057,.115);y+=.042;
    }else{
     glassBox(x,y,-.098,w,.167,.31,wood);y+=.17;
     roof(x,y,-.098,w*.54,.117);y+=.111
    }
   }
   if(l>=2){glassBox(-.243*side,.15,-.04,.209,.226,.283);if(l===3)tree(.284*side,.24)}
  }
  icon(x,k===5||k===3&&l?-.095:k===0&&l?-.07:0);
  flag(.333,l===3?.306:.15,-.322);
  if(l===3)cyl(ink,.333,.231,-.322,.024,.168);
  if(alt&&k!==5)tree(-.321,-.316,.228)
 }
 return build
})();
