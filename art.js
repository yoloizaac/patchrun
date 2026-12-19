// Original pixel scenery. Only the moving pieces need redrawing each frame.
function makeWorld(canvas){
  const sky=document.createElement('canvas');
  sky.width=canvas.width; sky.height=canvas.height;
  let ctx=sky.getContext('2d');
  const W=640,H=400,size=38,ox=111,oy=78;
  let seed=4101;
  const rng=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function grad(x,y,w,h,colors){
    const g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    box(x,y,w,h,g);
  }
  function glow(x,y,r,c){
    const g=ctx.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,'transparent');
    box(x-r,y-r,r*2,r*2,g);
  }
  grad(0,0,W,H,['#0c1130','#32235c','#815381','#f29275','#332453']);
  const stars=[];
  for(let i=0;i<185;i++){
    const x=rng()*W,y=rng()*205;
    stars.push([x,y]);
    box(x,y,1+i%2,1+i%2,i%4?'#c5b8fa85':'#fff5e5');
    if(i%13===0){box(x-2,y,5,1,'#cbd9ff');box(x,y-2,1,5,'#cbd9ff');}
  }
  // A striped planet rising just behind the terminal.
  glow(493,94,135,'#eb659c9a');
  for(let y=-61;y<62;y+=2) {
    const r=2*Math.round(Math.sqrt(62**2-y*y)/2);
    const band=y<-32?'#ffe4a3':y<-10?'#ffc476':y<6?'#ff9975':y<33?'#fa7277':'#dc5389';
    box(493-r,94+y,r*2,2,band);
    if(y%10===-1||y%12===1) box(493-r,94+y,Math.ceil(r*1.6),2,'#ffdfac60');
  }
  for(let i=0;i<36;i++){
    const x=rng()*650-30,y=rng()*130+56;
    box(x,y,20+Math.floor(rng()*80),2,'#db9bc237');
    box(x+8,y-2,20,2,'#db9bc224');
  }
  function skyline(ybase,wide,tone,lit){
    for(let x=-12;x<650;){
      const w=12+Math.floor(rng()*wide), y=ybase+Math.floor(rng()*85);
      box(x,y,w,400-y,tone);box(x+3,y-5,w-9,5,tone);
      if(rng()>.35){box(x+6,y-25,2,20,tone);box(x+6,y-26,2,2,'#ff9984');}
      for(let p=x+4;p<x+w-3;p+=6)for(let q=y+6;q<300;q+=10)
        if(rng()>.62)box(p,q,3,5,lit);
      x+=w+Math.floor(rng()*7);
    }
  }
  skyline(93,19,'#503573','#db739690');
  skyline(145,30,'#312855','#f8af7d91');
  skyline(198,43,'#151932','#a28dff85');
  function tower(x,y){
    box(x,y,46,400-y,'#0a1025');box(x+4,y-5,19,7,'#1e2942');
    box(x+11,y-36,3,32,'#131a32');glow(x+12,y-36,19,'#ff674499');
    box(x+10,y-37,5,4,'#ffaf62');
    for(let j=0;j<4;j++){box(x+5+j*9,y+9,6,39,'#28365b');box(x+7+j*9,y+10,2,34,'#ff9769');}
    for(let j=0;j<6;j++)box(x,y+57+18*j,46,3,'#242c4c');
  }
  tower(-13,157);tower(610,122);
  for(let i=0;i<69;i++){
    const x=rng()*640,y=rng()*75+298;
    box(x,y,1+rng()*3,1+rng()*5,'#6874c170');
  }
  for(const x of [0,536]){
    for(let i=0;i<105;i++)box(x+i,213+Math.sin(i/105*Math.PI)*16,1,2,'#0f152d');
    box(x,287,108,18,'#0b1228');box(x,287,106,3,'#394569');
    for(let n=0;n<7;n++)box(x+n*17,294,9,3,'#da815e');
  }
  grad(0,344,640,56,['#11182c00','#080e22']);
  for(const x of [132,168,432,468]){
    box(x,352,35,36,'#090f20');box(x+7,352,21,34,'#252c49');
    box(x+7,372,21,5,'#57f6ed');glow(x+17,380,28,'#47d9ff85');
  }
  // Bevelled rim and floor.
  box(101,70,438,294,'#080e20');box(105,65,430,291,'#0a1223');
  box(102,69,436,285,'#354562');box(103,69,434,4,'#7686a3');
  box(107,74,426,274,'#0d1424');box(103,351,434,4,'#263350');
  for(let x=112;x<535;x+=38){
    box(x,352,34,9,'#161f35');box(x+4,354,26,2,'#475778');
    box(x+8,358,18,2,'#0c1223');
  }
  for(const x of [105,529])for(const y of [85,192,310]){
    box(x,y,4,21,'#11182a');box(x+1,y+1,2,16,'#6cfad5');
  }
  ctx.font='bold 9px monospace';ctx.textAlign='center';
  for(let i=0;i<11;i++){
    box(ox+i*size+11,50,16,14,'#10162fd9');
    ctx.fillStyle='#e3e4ff';ctx.fillText(String.fromCharCode(65+i),ox+i*size+19,61);
  }
  for(let i=0;i<7;i++){
    box(85,oy+i*size+11,14,15,'#13162aa4');
    ctx.fillStyle='#e3e4ff';ctx.fillText(i+1,92,oy+i*size+22);
  }
  for(let i=0;i<77;i++){
    let [x,y]=pos(i);
    box(x,y,37,37,['#24304a','#26344e','#26334d'][i%3]);
    box(x+1,y+1,35,1,'#374762');box(x+1,y+2,1,34,'#324260');
    box(x+3,y+4,2,2,'#4b5972');box(x+32,y+32,2,2,'#152239');
    box(x+17,y+18,3,1,'#374769');box(x+18,y+17,1,3,'#374769');
  }
  function pos(i){return [ox+(i%11)*size,oy+Math.floor(i/11)*size];}
  function wall(x,y,i){
    box(x,y,37,37,'#0b1429');box(x+2,y+1,33,34,'#3e4e72');
    box(x+3,y+18,31,14,'#344161');box(x+6,y+30,23,3,'#172038');
    box(x+2,y-5,33,32,'#7c90ac');box(x+4,y-3,29,28,'#54678a');
    box(x+5,y-2,28,25,i%2?'#586d8d':'#506485');
    box(x+3,y-5,31,2,'#a7b7cf');box(x+3,y+24,31,3,'#354565');
    for(const a of [6,28])for(const b of [0,18]) box(x+a,y+b,3,3,'#3d4f70');
    if(i%3!==2){
      for(let k=0;k<3;k++)box(x+12,y+6+k*4,13,2,'#3b4d6b');
    }else{
      box(x+11,y+6,15,10,'#667fa1');box(x+13,y+7,11,7,'#465777');
    }
    box(x+25,y+30,5,2,'#8e9eb3');
  }
  function crate(x,y,win){
    glow(x+19,y+15,44,win?'#48ffca7a':'#ff892947');
    box(x+1,y+1,35,35,'#10162c');box(x+3,y+1,31,32,'#aa471c');
    box(x+2,y-3,33,31,'#ffb136');box(x+4,y-2,29,2,'#ffed9f');
    box(x+6,y+2,25,22,'#9d461c');box(x+8,y+4,21,18,'#df711c');
    for(let n=0;n<9;n++){
      box(x+8+n*2,y+4+n*2,5,3,'#ffca59');
      box(x+24-n*2,y+4+n*2,5,3,'#ffca59');
    }
    box(x+13,y+8,11,10,'#ffda6c');box(x+16,y+10,5,5,'#a64b18');
    for(const a of [5,26])box(x+a,y+29,6,3,'#ffac43');
    if(win)glow(x+18,y+15,30,'#66ffbd70');
  }
  function robot(x,y,t,dir){
    const bob=Math.round(Math.sin(t/250));
    const look=dir==='L'?-2:dir==='R'?2:0;
    box(x+5,y+28,28,7,'#111b2f');
    for(const n of [8,22]){
      box(x+n,y+23,8,10,'#10142c');box(x+n,y+26,7,4,'#9caaca');
    }
    y+=bob;
    box(x+10,y+15,18,12,'#7e96b6');box(x+12,y+18,14,6,'#edf4ff');
    box(x+15,y+19,8,5,'#0e3957');box(x+17,y+20,4,2,'#49ffff');
    for(const n of [4,29])box(x+n,y+15,5,9,'#c1cee7');
    box(x+23,y-9,2,8,'#9aafd6');box(x+21,y-11,6,5,'#62ffd6');
    glow(x+24,y-9,13,'#72ffdf90');
    box(x+6,y-4,26,23,'#192641');box(x+4,y,30,15,'#17213a');
    box(x+6,y-1,26,16,'#afbfdc');box(x+9,y-4,20,21,'#edf4ff');
    box(x+6,y,26,12,'#fff');box(x+8+look,y+2,22,12,'#102142');
    for(const n of [12,22])box(x+n+look,y+5,4,5,'#5af9ec');
  }
  ctx=canvas.getContext('2d');
  function draw(b,s,old,transition,t,dir,phase,highlight,ghost){
    ctx.drawImage(sky,0,0);
    if(world.cue!=null){
      const [x,y]=pos(world.cue);
      box(x+2,y+2,33,33,'#ffb54b');box(x+4,y+4,29,29,'#342733');
      for(let n=0;n<5;n++)box(x+6+n*5,y+6,2,25,'#ce8945');
    }
    const pulse=(Math.sin(t/260)+1)/2;
    for(let [x,y] of stars.slice(0,25))if(y<53||x<80||x>540)box(x,y,2,2,'rgba(255,255,255,'+pulse+')');
    const [gx,gy]=pos(b.goal);
    box(gx,gy,37,37,'#15574e');glow(gx+18,gy+18,40,'#4dffd54d');
    for(let a of [2,25])for(let d of [2,25]){
      box(gx+a,gy+(d===2?2:32),10,3,'#7fffcc');
      box(gx+(a===2?2:32),gy+d,3,10,'#7fffcc');
    }
    box(gx+13,gy+13,11,11,'#62e5ba');box(gx+16,gy+16,5,5,'#0d604d');
    if(phase==='scan'){
      const q=Math.floor((t/8)%266);
      box(ox,oy+q,417,3,'#74ffe787');box(ox,oy+q,417,1,'#bafff6');
      for(let i=0;i<77;i++)if(!b.walls.includes(i)&&i/11*38<q)box(...pos(i),37,37,'#72f3cc27');
    }
    if(highlight!=null){
      const [x,y]=pos(highlight);
      box(x,y,37,37,'#1e615c');
      ctx.lineWidth=2;ctx.strokeStyle='#7affd5';
      ctx.setLineDash([4,4]);ctx.strokeRect(x+1,y+1,35,35);ctx.setLineDash([]);
    }
    if(ghost){
      let p=b.start;
      for(const d of ghost){
        p=b.move(p,d); if(!p) break;
        const [x,y]=pos(p.r);
        box(x+16,y+16,5,5,'#80efd580');
      }
    }
    for(const i of b.walls)if(i!==highlight)wall(...pos(i),i);
    const interp=key=>{
      const [x0,y0]=pos(old[key]),[x,y]=pos(s[key]);
      return [x0+(x-x0)*transition,y0+(y-y0)*transition];
    };
    crate(...interp('c'),s.c===b.goal);
    robot(...interp('r'),t,dir);
    if(s.c===b.goal) {
      for(let i=1;i<46;i++){
        const dx=Math.sin(i*37)*((t/6+i*12)%86), dy=((t/6+i*11)%88);
        box(gx+17+dx,gy+14-dy,3,4,['#7ef9d7','#ffcc68','#899aff'][i%3]);
      }
    }
  }
  return {draw,pos};
}
