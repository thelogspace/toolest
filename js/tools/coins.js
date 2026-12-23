// Original sun and moon token. Render once per side, then rotate the solid in CSS.
export function mint(canvas, moon) {
  canvas.width=canvas.height=640;
  const g=canvas.getContext('2d'), tau=2*Math.PI;
  g.translate(320,320);
  function gradient(colors,angle=.8) {
    const x=Math.cos(angle)*320,y=Math.sin(angle)*320;
    const grad=g.createLinearGradient(-x,-y,x,y);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  const colors=['#814525','#e8ae5b','#fff3bf','#c68b43','#865026','#ffd78a','#fff1c4','#a66129'];
  const metal=gradient(colors), rim=gradient(colors,2.6);
  const inset=gradient(moon?['#172039','#354878','#1d2845','#101831']:['#532328','#ae4d2c','#8e361c','#4b1921']);
  const light=gradient(['#e4ad59','#fff9cf','#ffdf91','#c7833a','#ffefb3'],1.15);
  function circle(r,fill,x=0,y=0){
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill();
  }
  function repeat(n,fn){
    g.save();
    for(let i=0;i<n;i++){fn(i);g.rotate(tau/n);}
    g.restore();
  }
  function relief(draw){
    for(const [offset,color] of [[5,'#321908'],[-2,'#fff5c3'],[0,light]]){
      g.save();g.translate(0,offset);g.fillStyle=color;draw();g.restore();
    }
  }
  function sparkle(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r);
    g.fill(new Path2D('M0 -1Q.12 -.12 .75 0Q.12 .12 0 1Q-.12 .12 -.75 0Q-.12 -.12 0 -1'));
    g.restore();
  }
  circle(318,metal);circle(310,'#66371d');circle(306,rim);
  repeat(120,i=>{
    g.fillStyle=i%2?'#48251188':'#fff9d488';
    g.fillRect(-2,-303,4,15);
  });
  circle(286,'#573117');circle(282,metal);circle(270,inset);
  circle(263,rim);circle(257,inset);
  repeat(60,i=>circle(i%5===0?5:2,light,0,-240));
  g.save();g.translate(0,-38);
  if(moon){
    relief(()=>{
      g.fill(new Path2D('M-15 -144 A144 144 0 1 0 139 45 A130 130 0 0 1 -15 -144Z'));
      sparkle(66,-55,55);sparkle(132,-112,22);sparkle(6,5,15);
    });
  }else{
    relief(()=>repeat(16,i=>{
      g.beginPath();g.moveTo(-13,-105);g.lineTo(0,i%2?-139:-166);g.lineTo(13,-105);g.closePath();g.fill();
    }));
    circle(92,'#59260d',0,4);circle(92,rim);circle(84,light);
    circle(75,metal);circle(70,light);
  }
  g.restore();
  g.textAlign='center';g.textBaseline='middle';g.font='bold 52px Georgia,serif';
  relief(()=>{
    g.fillText(moon?'T U R A':'Y A Z I',0,176);
    sparkle(-126,165,13);sparkle(126,165,13);
  });
}
