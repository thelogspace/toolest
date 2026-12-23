// Original stylised reliefs. Paint only when changing denomination or side.
const tau = Math.PI*2;
export function mint(canvas, unit, heads) {
  const tl=unit==='try', euro=unit==='eur', usd=unit==='usd';
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  g.translate(256,256);
  const gradient=(x,y,colors)=>{
    const p=g.createLinearGradient(-x,-y,x,y);
    colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));
    return p;
  };
  const gold=['#79501c','#f2d798','#b28d4c','#fff0af','#c2944a','#86602d'];
  const silver=['#656565','#faf9ee','#a4a4a1','#e8e6dc','#898986','#c6c6bb'];
  function disc(r,fill){
    g.beginPath();g.arc(0,0,r,0,tau);g.fillStyle=fill;g.fill();
  }
  const edge=gradient(180,180,['#fffadd','#7c6c4d','#fffbde','#554630']);
  disc(255,edge);disc(250,'#6b604c');disc(247,gradient(130,210,gold));
  if(!usd){disc(181,edge);disc(178,'#70695b');disc(176,gradient(140,175,silver));}
  // Raised lettering and ornament share a top-left light source.
  const metal=gradient(90,205,usd?['#fff3bf','#d2ad69','#fbe2a0']:['#fffce8','#a9a599','#e6e5dd']);
  function relief(fn,fill=metal){
    for(const [x,y,c] of [[2,4,'#473922'],[-2,-2,'#fff8d9'],[0,0,fill]]){
      g.save(); g.translate(x,y);g.fillStyle=c;fn();g.restore();
    }
  }
  function path(d){const p=new Path2D(d);relief(()=>g.fill(p,'evenodd'));}
  function text(str,x,y,size,font='Arial',fill){
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px '+font;
    relief(()=>g.fillText(str,x,y),fill);
  }
  function ring(str,span,below=false){
    const letters=Array.from(str);
    letters.forEach((c,i)=>{
      g.save();g.rotate((i/(letters.length-1)-.5)*span*(below?-1:1));
      text(c,0,below?211:-210,29,'Arial','#d5b678');g.restore();
    });
  }
  function star(x,y,r){
    g.save();g.translate(x,y);g.beginPath();
    for(let i=0;i<10;i++){const a=i*tau/10,k=i%2?r*.42:r;g.lineTo(Math.sin(a)*k,-Math.cos(a)*k);}
    g.closePath();relief(()=>g.fill(),'#e7ca89');g.restore();
  }
  for(let i=0;i<144;i++){
    g.rotate(tau/144);g.fillStyle='#76522d';g.fillRect(-1,-244,3,8);
    g.fillStyle='#ffe7a0';g.fillRect(-2,-244,2,8);
  }
  if(tl && !heads){
    ring('TÜRK LİRASI',2.05,true);
    for(const sign of [-1,1]) for(let i=0;i<8;i++){
      g.save();g.rotate(sign*(.42+i*.218));
      path('M0 -228L17 -210L0 -192L-17 -210Z M0 -220L9 -210L0 -200L-9 -210Z');g.restore();
    }
    path('M5 -227A24 24 0 1 0 5 -193A19 19 0 1 1 5 -227Z');star(20,-210,13);
    text('1',0,-12,263,'Georgia');text('2023',0,126,36);
  }else if(tl){
    ring('TÜRKİYE CUMHURİYETİ',4.78);
    path('M-121 118L-50 85L-45 54Q-92 10 -93 -51Q-91 -133 -18 -140Q52 -149 81 -103L72 -88L83 -52L77 -38L98 -6L81 0L85 13L79 18L82 25L77 30Q88 62 47 60L34 85L96 127Q-12 177 -121 118Z');
    path('M-84 -45Q-91 -128 -14 -132Q47 -138 72 -103Q20 -120 -2 -76L-22 -36Q-60 -66 -52 -8Z M-57 91L9 141L-16 93L33 74L32 120L52 98L78 123L18 146Z');
    path('M31 -51L71 -60L74 -49L61 -45L56 -37L48 -44Z M46 18L80 13L65 20Z M-27 -21Q-57 -56 -45 -13Q-39 8 -26 10Z');
  }else if(euro){
    for(let i=0;i<12;i++){star(0,-210,19);g.rotate(tau/12);}
    if(!heads){
      path('M23 -68L42 -107L73 -139L92 -125L66 -88L78 -70L105 -87L139 -34L120 4L135 33L92 24L115 68L85 48L71 24L52 32L80 75L59 68L36 39L6 58L-7 96L-52 92L-43 58L-14 48L-26 18L-3 -12L14 -7L40 -40L53 -61Z');
      text('1',-85,-7,207,'Georgia');text('EURO',53,5,49);
    }else{
      for(const sign of [-1,1]){
        g.save();g.scale(sign,1);
        for(let i=0;i<5;i++){g.save();g.rotate(i*.15);path('M22 -63Q119 -81 146 -114Q138 -51 36 -24Z');g.restore();}
        path('M13 31L67 94L87 93L62 103L56 117L51 99L0 66Z');g.restore();
      }
      path('M-12 -81L-51 -95Q-51 -121 -10 -119L16 -112L12 -83L51 -46L34 30L14 62L36 101L0 90L-36 101L-14 62L-34 30L-51 -46Z');
      text('2002',0,139,24);
    }
  }else if(heads){
    ring('IN GOD WE TRUST',2.55);
    path('M-108 142L-73 20L-114 -87L-90 -96L-27 -16L-12 -46L24 -46L39 -7L81 22L108 131Z M-108 -108L-127 -147L-85 -147L-95 -108Z M-123 -154Q-143 -177 -101 -197Q-114 -173 -92 -169L-96 -154Z');
    path('M-23 -66L-77 -80L-21 -82L-56 -119L-8 -91L-9 -143L8 -94L39 -128L21 -86L72 -99L31 -74L80 -56L21 -60L-16 -56Z M-50 62L29 -4L-20 80L47 35L-15 116Z');
    text('$1',109,-48,49);text('LIBERTY',0,188,30);
  }else{
    ring('UNITED STATES OF AMERICA',3.92);ring('AMERICAN INNOVATION',2.73,true);
    for(let i=0;i<16;i++){g.rotate(tau/16);relief(()=>g.fillRect(-11,-144,22,30));}
    path('M126 0A126 126 0 1 0-126 0A126 126 0 1 0 126 0 M99 0A99 99 0 1 0-99 0A99 99 0 1 0 99 0');
    text('FIRST',0,-54,30);text('PATENT',0,-12,36);text('1790',0,45,43,'Georgia');
  }
}
