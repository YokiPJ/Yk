/** Plaza mosaic and baked contact shadows. Units are tiles, +Z points down the texture. */
export function paintSquare(ctx,gs,g){
  ctx.save();
  ctx.scale(gs,gs);ctx.translate(.5,.5);
  const tau=2*Math.PI;
  // Recessed curbs on paving edges only. Keep bridges and connecting paths open.
  for(let x=1;x<g.W-1;x++)for(let z=1;z<g.W-1;z++){
    if(g.G[x][z]!==2)continue;
    for(const [a,b] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const tile=g.G[x+a][z+b];
      if(tile!==0 && tile!==3)continue;
      ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(b,a));
      ctx.fillStyle=tile===3?'#374e5c':'#68534b';ctx.fillRect(.296,-.5,.204,1);
      ctx.fillStyle=tile===3?'#e4c499':'#d0b18b';ctx.fillRect(.322,-.47,.114,.94);
      ctx.restore();
    }
  }
  // Limestone borders and inset tesserae carry the same sun motif through each ward.
  function avenue(x,z,u,v,width){
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.lineWidth=width;ctx.stroke();
  }
  for(const [x,z,u,v] of [[6,32,47,32],[6,36,47,36],[51,32,63,32],[51,36,63,36],
     [32,13,32,22],[36,13,36,22],[32,38,32,50],[36,38,36,50],
     [47,5,47,64],[51,5,51,64],[7,20,46,20],[7,46,46,46],[7,56,46,56]]){
    ctx.strokeStyle='#735253';avenue(x,z,u,v,.53);
    ctx.strokeStyle='#e2bd7a';avenue(x,z,u,v,.37);
    ctx.strokeStyle='#945844';ctx.setLineDash([.33,.19]);avenue(x,z,u,v,.193);ctx.setLineDash([]);
  }
  for(const [x,z] of [[34,31],[56,31],[14,32],[34,52],[14,14],[56,14],[34,15]]){
    const r=x===14&&z===14?1.43:2.277;
    for(const [s,c,w] of [[1,'#805754',.42],[1,'#ffd583',.093],[.88,'#d0874e',.164],[.68,'#586a74',.213]]){
      ctx.beginPath();ctx.arc(x,z,r*s,0,tau);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    }
  }
  for(const [x,z,w,h] of [[34,17,2.48,8.4],[34,28.73,1.96,2.55],[14,13,.97,2.3],[56,14,1.42,4.87]]){
    ctx.fillStyle='#b83f47';ctx.fillRect(x-w/2,z-h/2,w,h);
    ctx.strokeStyle='#eed28b';ctx.lineWidth=.082;ctx.strokeRect(x-w/2+.112,z-h/2+.104,w-.224,h-.21);
    for(let j=0;j<h-1;j++){
      ctx.save();ctx.translate(x,z-h/2+.59+j);ctx.rotate(Math.PI*.25);ctx.strokeRect(-.157,-.157,.314,.314);ctx.restore();
    }
  }
  for(const [x,z] of g.town.beds){
    ctx.beginPath();ctx.arc(x,z,1.06,0,tau);ctx.fillStyle='#528545';ctx.fill();ctx.strokeStyle='#e8cfab';ctx.lineWidth=.149;ctx.stroke();
  }
  ctx.save();ctx.translate(34,35);
  const ring=(r,c,width)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()};
  shade(0,.085,2.99,2.9,.58);
  ctx.fillStyle='#43475b';ctx.beginPath();ctx.arc(0,0,2.55,0,tau);ctx.fill();
  for(const [r,n,cols] of [[2.32,40,['#b39378','#c19f80']],[1.94,32,['#45556a','#586478']],[1.61,32,['#b17756','#b17c60']]]){
    for(let j=0;j<n;j++){
      ctx.beginPath();ctx.arc(0,0,r,tau*j/n+.007,tau*(j+1)/n-.007);
      ctx.lineWidth=.315;ctx.strokeStyle=cols[j%2];ctx.stroke();
    }
  }
  for(const r of [2.52,2.14,1.75,1.42,.731])ring(r,'#e6b260',.064);
  for(let j=0;j<8;j++){
    ctx.rotate(tau/8);
    const spike=j%2?1.44:2.04;
    for(const s of [-1,1]){
      ctx.fillStyle=s>0?'#f7c769':'#ab7142';ctx.beginPath();ctx.moveTo(0,.341);
      ctx.lineTo(.245*s,.849);ctx.lineTo(0,spike);ctx.closePath();ctx.fill();
    }
  }
  ctx.fillStyle='#356677';ctx.beginPath();ctx.arc(0,0,.548,0,tau);ctx.fill();
  ring(.537,'#edbb67',.067);
  ring(2.58,'#58404a',.064);
  for(let i=0;i<8;i++){
    ctx.rotate(tau/8);
    ctx.fillStyle=i%2?'#e6b260':'#fff0ae';ctx.fillRect(-.055,2.18,.11,.28);
  }
  ctx.restore();
  function shade(x,z,w,d,strength){
    ctx.save();ctx.translate(x,z);ctx.scale(w,d);
    const grad=ctx.createRadialGradient(0,0,.04,0,0,1);
    grad.addColorStop(0,'rgba(24,15,38,'+strength+')');
    grad.addColorStop(.62,'rgba(24,15,38,'+strength*.63+')');
    grad.addColorStop(1,'rgba(24,15,38,0)');
    ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const h of [...g.HO.filter(h=>!h.district),...g.town.homes,...g.town.buildings.map(b=>({...b,w:b.a*2+1,d:b.b*2+1}))]) {
    shade(h.x-.555,h.z-.467,h.w*.97,h.d*.96,.65);
    shade(h.x,h.z,h.w*.771,h.d*.795,.58);
  }
  const sizes={blossom:1.35,cypress:.93,bench:.63,pennant:.36,pine:1.16,oak:1.49,barrel:.55,crate:.61,well:1.05,stall:1.612,lantern:.456,flowerbed:.49,rock:.715,bush:.692,cliff:1.444,tent:1.835,altar:1.061,wall:.794,pillar:.694};
  for(const o of g.OB)if(sizes[o.t]||/^(grove|spire|obelisk)/.test(o.t)){
    const r=(sizes[o.t]||.96)*o.s;shade(o.x-.142*r,o.z-.122*r,r,r*.79,.58);
  }
  for(const c of g.CH)shade(c.x,c.z,.682,.464,.63);
  ctx.restore();
}
