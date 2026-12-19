import {bubbleTriangles,bubbleHeights,indexedBubble} from './bubble';
import {loadStand,standGeometry,standExport,standFallback} from './stand';
import {qrSettings,qrGeometry,qrExport} from './qr';
import marcoUrl from '../assets/marco.png';
import VICKY_MESH from '../assets/vicky.mesh.json';
import MATRICULA_MESH from '../assets/matricula.mesh.json';
import * as THREE from 'three';
import {traceAlphaContours,relaxContour,contourArea} from './contours';
import {pv} from './registry.js';
import {zipMulti,meshXML} from './three-mf.js';
// Ported geometry, raster and mesh algorithms; isolated per print bed.
export function createGeometryEngine(bed){
  const [BEDX,BEDY,BEDZ]=bed;
  var BASE=3,RO=7,RI=2.6,OV=3,GAP=6,MAXP=40,TAM=75,DC=46,MINF=6,S4=12;
  var mk=function(t,c){var e=document.createElement(t);if(c)e.className=c;return e};
  /* Geometría de cada pieza (una por línea de texto). Origen = centro del disco; y hacia arriba */
  var mcx=document.createElement('canvas').getContext('2d');
  /* Todas las piezas miden lo mismo (TAM mm). La letra se ajusta sola al ancho disponible. */
  function ajuste(o,t){
    var D=o.forma==='copo'?DC:TAM,ancho=D*(o.forma==='copo'?.8:.82),maxF=.45*D,ref=100;
    mcx.font=ref+'px "'+o.font+'", sans-serif';
    var w100=Math.max(mcx.measureText(t).width,1),fs=(ancho-o.gr)*ref/w100;
    fs=Math.max(MINF,Math.min(maxF,fs));
    return {D:D,fs:fs,largo:(w100*fs/ref+o.gr)>ancho*1.1};
  }
  function lineas(o){
    var l=String(o.t).split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);
    return (l.length?l:['Nombre']).slice(0,MAXP);
  }
  var f2=function(n){return Math.round(n*100)/100};
  function ext(b,x,y){if(x<b.x0)b.x0=x;if(x>b.x1)b.x1=x;if(y<b.y0)b.y0=y;if(y>b.y1)b.y1=y}
  function caja(pr){
    var b={x0:1e9,x1:-1e9,y0:1e9,y1:-1e9};
    pr.forEach(function(e){
      if(e.c){ext(b,-e.c[2],-e.c[2]);ext(b,e.c[2],e.c[2])}
      else{var h=e.l[4]/2;ext(b,e.l[0]-h,e.l[1]-h);ext(b,e.l[0]+h,e.l[1]+h);ext(b,e.l[2]-h,e.l[3]-h);ext(b,e.l[2]+h,e.l[3]+h)}
    });
    return b;
  }
  function geom(o,t){
    var aj=ajuste(o,t),D=aj.D,R=D/2,p={t:t,D:D,fs:aj.fs,largo:aj.largo},k;
    if(o.forma==='copo'){
      var La=TAM/2-R,wA=Math.max(4.5,D*.06),wb=Math.max(4,wA*.85),pr=[{c:[0,0,R]}];
      for(k=0;k<6;k++){
        var a=(90+60*k)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a);
        pr.push({l:[(R-1)*ux,(R-1)*uy,(R+La)*ux,(R+La)*uy,wA]});
        [[.45,.32],[.78,.22]].forEach(function(br){
          var r=R+La*br[0],bx=r*ux,by=r*uy,bl=La*br[1];
          [-1,1].forEach(function(sg){
            var ba=a+sg*Math.PI/3;
            pr.push({l:[bx,by,bx+bl*Math.cos(ba),by+bl*Math.sin(ba),wb]});
          });
        });
      }
      p.pr=pr;p.sb=caja(pr);
    }else p.sb={x0:-R,x1:R,y0:-R,y1:R};
    p.ry=p.sb.y1+RO-OV;                       /* centro de la anilla */
    p.x0=Math.min(p.sb.x0,-RO);p.x1=Math.max(p.sb.x1,RO);p.y0=p.sb.y0;p.y1=p.ry+RO;
    return p;
  }
  function svgCopo(p){
    var b=p.sb,W=f2(b.x1-b.x0),H=f2(b.y1-b.y0);
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="'+f2(b.x0)+' '+f2(-b.y1)+' '+W+' '+H+'"><g fill="#000" stroke="#000" stroke-linecap="round">';
    p.pr.forEach(function(e){
      if(e.c)s+='<circle cx="0" cy="0" r="'+f2(e.c[2])+'" stroke="none"/>';
      else s+='<line x1="'+f2(e.l[0])+'" y1="'+f2(-e.l[1])+'" x2="'+f2(e.l[2])+'" y2="'+f2(-e.l[3])+'" stroke-width="'+f2(e.l[4])+'"/>';
    });
    return s+'</g></svg>';
  }
  function piezas(o){
    return lineas(o).map(function(t){
      var p=geom(o,t);
      if(o.forma==='copo')p.url='data:image/svg+xml,'+encodeURIComponent(svgCopo(p));
      return p;
    });
  }
  /* Reparte las piezas por filas en la cama, centradas */
  function colocar(ps){
    var maxW=BEDX-8,rows=[],row=null,tot=0,maxw=0,y,porFila=2;
    ps.forEach(function(p){
      var w=p.x1-p.x0,h=p.y1-p.y0;
      if(!row||(porFila&&row.items.length>=porFila)||row.w+(row.items.length?GAP:0)+w>maxW){row={items:[],w:0,h:0};rows.push(row)}
      row.w+=(row.items.length?GAP:0)+w;row.h=Math.max(row.h,h);row.items.push(p);
    });
    rows.forEach(function(r,i){tot+=r.h+(i?GAP:0)});
    y=tot/2;
    rows.forEach(function(r){
      var x=-r.w/2;maxw=Math.max(maxw,r.w);
      r.items.forEach(function(p){p.px=x-p.x0;p.py=y-p.y1;x+=p.x1-p.x0+GAP});
      y-=r.h+GAP;
    });
    return {w:maxw,h:tot,n:ps.length,cabe:maxw<=BEDX&&tot<=BEDY,largos:ps.filter(function(p){return p.largo}).length};
  }
  var RZ=function(o){return Math.max(o.rel,.6)};
  function cv(w,h,s){s=s||S4;var c=document.createElement('canvas');c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);var g=c.getContext('2d');g.scale(s,s);g.fillStyle='#000';return {c:c,g:g}}
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  function hueco(g,x,y,r){g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()}
  function star(g,x,y,R){g.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2?R*.45:R;g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}g.closePath();g.fill()}
  function m100(f,t){mcx.font='100px "'+f+'", sans-serif';return Math.max(mcx.measureText(t).width,1)}
  function dibT(g,t,f,fs,x,y){g.font=fs+'px "'+f+'", sans-serif';g.textAlign='center';g.textBaseline='alphabetic';var me=g.measureText(t);g.fillText(t,x,y+(me.actualBoundingBoxAscent-me.actualBoundingBoxDescent)/2)}
  /* Ajustes propios de cada llavero */
  function chaf(g,x,y,w,h,c){c=Math.min(c,h/2,w/2);g.beginPath();g.moveTo(x+c,y);g.lineTo(x+w-c,y);g.lineTo(x+w,y+c);g.lineTo(x+w,y+h-c);g.lineTo(x+w-c,y+h);g.lineTo(x+c,y+h);g.lineTo(x,y+h-c);g.lineTo(x,y+c);g.closePath()}
  /* Bola calada: disco macizo con decoraciones recortadas, nombre en relieve y lazo opcional */
  function deco(g,tp,x,y,S){
    g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.strokeStyle='#000';
    if(tp==='estrellas')star(g,x,y,S/2);
    else if(tp==='arboles'){
      var y0=y-S/2,cfg=[[0,.4,.2],[.2,.7,.3],[.4,.95,.4]];
      cfg.forEach(function(c){g.beginPath();g.moveTo(x,y0+S*c[0]);g.lineTo(x+S*c[2],y0+S*c[1]);g.lineTo(x-S*c[2],y0+S*c[1]);g.closePath();g.fill()});
      g.fillRect(x-S*.06,y0+S*.9,S*.12,S*.14);
    }else{
      g.lineWidth=S*.13;g.lineCap='round';
      for(var k=0;k<3;k++){var a=k*Math.PI/3,dx=Math.cos(a)*S/2,dy=Math.sin(a)*S/2;g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);g.stroke()}
      for(var j=0;j<6;j++){var an=j*Math.PI/3,bx=Math.cos(an)*S*.31,by=Math.sin(an)*S*.31;[-1,1].forEach(function(sg){var bb=an+sg*Math.PI/3;g.beginPath();g.moveTo(x+bx,y+by);g.lineTo(x+bx+Math.cos(bb)*S*.17,y+by+Math.sin(bb)*S*.17);g.stroke()})}
      g.beginPath();g.arc(x,y,S*.16,0,7);g.fill();
    }
    g.restore();
  }
  function lazo(g,x,y){
    g.beginPath();g.ellipse(x-5.2,y,5.2,3.4,-.35,0,7);g.fill();
    g.beginPath();g.ellipse(x+5.2,y,5.2,3.4,.35,0,7);g.fill();
    rr(g,x-2.2,y-2.6,4.4,5.2,1.2);g.fill();
    g.beginPath();g.moveTo(x-1.6,y+2);g.lineTo(x-5.5,y+9);g.lineTo(x-2.3,y+8);g.lineTo(x,y+3);g.closePath();g.fill();
    g.beginPath();g.moveTo(x+1.6,y+2);g.lineTo(x+5.5,y+9);g.lineTo(x+2.3,y+8);g.lineTo(x,y+3);g.closePath();g.fill();
  }
  /* Bola con marco calado (diseño propio del usuario): la silueta viene de una imagen incrustada */
  var marcoImg=new Image();

  marcoImg.src=marcoUrl;
  function pMarco(o,t){
    var k=.7564*pv(o,'esc')/100,W=85.9*k,H=101.1*k,B=pv(o,'base'),w100=m100(o.font,t),fs=Math.max(MINF,Math.min(15*k,56*k*100/w100));
    return {w:W,h:H,S:S4,largo:w100*fs/100>58*k,parts:[
      {n:'Marco',c:o.cb,z0:0,z1:B,draw:function(g){g.imageSmoothingQuality='high';if(marcoImg.complete&&marcoImg.naturalWidth)g.drawImage(marcoImg,0,0,W,H)}},
      {n:'Nombre',c:o.cl,z0:B-.3,z1:B+RZ(o),draw:function(g){dibT(g,t,o.font,fs,W/2,69.9*k)}}]};
  }
  function pBola(o,t){
    var D=75,R=D/2,top=9,cy=top+R,B=pv(o,'base'),nd=pv(o,'ndec'),S=pv(o,'tdec'),dc=pv(o,'dec'),lz=pv(o,'lazo'),w100=m100(o.font,t),fs=Math.max(MINF,Math.min(17,63*100/w100));
    var parts=[{n:'Bola',c:o.cb,z0:0,z1:B,draw:function(g){
        g.beginPath();g.arc(R,cy,R,0,7);g.fill();g.beginPath();g.arc(R,5.5,5.5,0,7);g.fill();
        var sp=Math.min(S*1.5,44/Math.max(nd-1,1));
        for(var i=0;i<nd;i++){var x=R+(i-(nd-1)/2)*sp;deco(g,dc,x,cy-15,S);deco(g,dc,x,cy+16,S)}
        hueco(g,R,5.5,2.4)}},
      {n:'Nombre',c:o.cl,z0:B,z1:B+RZ(o),draw:function(g){dibT(g,t,o.font,fs,R,cy)}}];
    if(lz)parts.push({n:'Lazo',c:o.cx,z0:B,z1:B+RZ(o),draw:function(g){lazo(g,R,top+6.5)}});
    return {w:D,h:top+D,largo:w100*fs/100>66,parts:parts};
  }
  /* Geometría exacta del 3MF de referencia; texto separado del marco. */

  function matriculaFuente(o){return o.font==='Original 3MF'?'Rubik':o.font}
  function matriculaCodigo(value){return String(value||'E').toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)||'E'}
  function matriculaTrazar(g,m,e,W,H){
    var v=m.v,top=Math.max.apply(null,v.map(function(q){return q[2]}));
    m.t.forEach(function(t){var a=v[t[0]],b=v[t[1]],c=v[t[2]];
      if(Math.abs(a[2]-top)>.0001||Math.abs(b[2]-top)>.0001||Math.abs(c[2]-top)>.0001)return;
      g.moveTo(a[0]*e+W/2,H/2-a[1]*e);g.lineTo(b[0]*e+W/2,H/2-b[1]*e);g.lineTo(c[0]*e+W/2,H/2-c[1]*e);g.closePath();
    });
  }
  function matriculaMascara(g,m,e,W,H){g.beginPath();matriculaTrazar(g,m,e,W,H);g.fill()}
  /* The original E remains a vector mesh. Other codes are inlaid in a shared
     pixel grid, so the blue band, stars and code do not intersect. */
  var matriculaPaisCache=null;
  function matriculaPaisMascaras(code,e,W,H){
    var key=code+'|'+e;
    if(matriculaPaisCache&&matriculaPaisCache.key===key)return matriculaPaisCache;
    var S=16,base=cv(W,H,S),stars=cv(W,H,S),letter=cv(W,H,S),g=base.g;
    g.beginPath();
    ['banda','estrellas','pais'].forEach(function(k){matriculaTrazar(g,MATRICULA_MESH[k],e,W,H)});
    g.fill();
    matriculaMascara(stars.g,MATRICULA_MESH.estrellas,e,W,H);
    var lg=letter.g;
    lg.font='bold 100px Arial, sans-serif';lg.textAlign='center';lg.textBaseline='alphabetic';
    var m=lg.measureText(code),tw=Math.max(1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight),th=Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
    var fs=Math.min(7.5*e*100/tw,4.5*e*100/th,12*e);
    lg.font='bold '+fs+'px Arial, sans-serif';
    m=lg.measureText(code);
    lg.fillText(code,W/2-29.746*e+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,H/2+3.63*e+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    var w=base.c.width,h=base.c.height;
    var b=g.getImageData(0,0,w,h).data,a=stars.g.getImageData(0,0,w,h).data,l=lg.getImageData(0,0,w,h).data,labels=new Uint8Array(w*h);
    for(var i=0;i<labels.length;i++)if(b[i*4+3]>127||a[i*4+3]>127)labels[i]=a[i*4+3]>127?2:l[i*4+3]>127?3:1;
    // Resolve corner-only contacts once in the shared grid; keep every pixel
    // assigned to at most one material, including along the inlay boundaries.
    for(var pass=0;pass<24;pass++){
      var changed=false;
      for(var y=0;y<h-1;y++)for(var x=0;x<w-1;x++){
        var k=y*w+x,a0=labels[k],b0=labels[k+1],c0=labels[k+w],d0=labels[k+w+1];
        if(a0&&a0===d0&&b0!==a0&&c0!==a0&&(b0!==c0||a0>=b0)){labels[k+1]=a0;changed=true}
        else if(b0&&b0===c0&&a0!==b0&&d0!==b0){labels[k]=b0;changed=true}
      }
      if(!changed)break;
    }
    function make(n){
      var c=document.createElement('canvas');c.width=w;c.height=h;
      var ctx=c.getContext('2d'),img=ctx.createImageData(w,h),mask=new Uint8Array(w*h);
      for(var i=0;i<mask.length;i++)if(labels[i]===n){mask[i]=1;img.data[i*4+3]=255}
      ctx.putImageData(img,0,0);
      return {canvas:c,mask:mask,S:S};
    }
    return matriculaPaisCache={key:key,parts:[make(1),make(2),make(3)]};
  }
  function pMatricula(o,t){
    t=String(t).trim().toUpperCase().replace(/\s+/g,' ');
    var e=pv(o,'esc')/100,B=+pv(o,'base'),R=Math.max(.4,+o.rel||.8),W=88*e,H=16.9228*e,band=!!pv(o,'banda'),parts=[],font=matriculaFuente(o),cx=(band?8.654:4)*e,exact=t==='1234 BCD'&&o.font==='Original 3MF'&&band,fs=10*e;
    function original(key,n,c,base){
      var mesh=MATRICULA_MESH[key];parts.push({n:n,c:c,z0:base?0:B,z1:base?B:B+R,mesh:mesh,scale:e,draw:function(g){matriculaMascara(g,mesh,e,W,H)}});
    }
    original('placa','Placa',o.cb,true);original('marco','Marco',o.cl,false);
    if(exact)original('texto','Matricula',o.cl,false);
    else{
      mcx.font='100px "'+font+'", sans-serif';
      var m=mcx.measureText(t),hh=(m.actualBoundingBoxAscent||72)+(m.actualBoundingBoxDescent||0),tw=Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0),1);
      fs=Math.min((band?61:74)*e*100/tw,11*e*100/Math.max(hh,1),16*e);
      parts.push({n:'Matricula',c:o.cl,z0:B,z1:B+R,draw:function(g){dibT(g,t,font,fs,W/2+cx,H/2)}});
    }
    if(band){
      var code=matriculaCodigo(pv(o,'pais'));
      if(code==='E'){
        original('banda','Banda europea',o.cx,false);original('estrellas','Estrellas',o.ce||'#ffcc00',false);original('pais','Codigo pais',o.cb,false);
      }else{
        var grids=matriculaPaisMascaras(code,e,W,H).parts,names=['Banda europea','Estrellas','Codigo pais'],colors=[o.cx,o.ce||'#ffcc00',o.cb];
        grids.forEach(function(q,i){parts.push({n:names[i],c:colors[i],z0:B,z1:B+R,canvas:q.canvas,mask:q.mask,S:q.S})});
      }
    }
    return {w:W,h:H,S:16,parts:parts,largo:fs<5*e,alto:B+R};
  }
  /* Cuadrícula cerrada: las tapas y paredes comparten las mismas aristas. */
  function matriculaExtruir(p,pt){
    var c=maskCanvas(p,pt),w=c.width,h=c.height,S=pt.S||p.S,out=[],mask=pt.mask||new Uint8Array(w*h);
    if(!pt.mask){var d=c.getContext('2d').getImageData(0,0,w,h).data;
      for(var i=0;i<mask.length;i++)mask[i]=d[i*4+3]>127?1:0;
    }
    // Evita contactos exclusivamente por una esquina (aristas no manifold).
    if(!pt.mask)for(var y=0;y<h-1;y++)for(var x=0;x<w-1;x++){var k=y*w+x,a=mask[k],b=mask[k+1],c0=mask[k+w],d0=mask[k+w+1];if(a&&d0&&!b&&!c0)mask[k+1]=1;else if(b&&c0&&!a&&!d0)mask[k]=1}
    function on(x,y){return x>=0&&y>=0&&x<w&&y<h&&mask[y*w+x]}
    function P(x,y,z){return [x/S-p.w/2+p.px,p.h/2-y/S+p.py,z]}
    function Q(a,b,c,d){out.push(a,b,c,a,c,d)}
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      if(!on(x,y))continue;
      var a=P(x,y,pt.z0),b=P(x+1,y,pt.z0),c0=P(x+1,y+1,pt.z0),d0=P(x,y+1,pt.z0),A=P(x,y,pt.z1),B=P(x+1,y,pt.z1),C=P(x+1,y+1,pt.z1),D=P(x,y+1,pt.z1);
      Q(a,b,c0,d0);Q(A,D,C,B);
      if(!on(x,y-1))Q(a,A,B,b);if(!on(x+1,y))Q(b,B,C,c0);if(!on(x,y+1))Q(c0,C,D,d0);if(!on(x-1,y))Q(d0,D,A,a);
    }return out;
  }
  function matriculaGeometria(o){
    var ps=piezasK(o),groups=Object.create(null),order=[],layout=colocar(ps);
    ps.forEach(function(p){p.parts.forEach(function(pt){
      var g=groups[pt.n];if(!g){g=groups[pt.n]={n:pt.n,c:pt.c,tris:[]};order.push(g)}
      if(pt.mesh){
        var v=pt.mesh.v.map(function(q){return [q[0]*pt.scale+p.px,q[1]*pt.scale+p.py,pt.z0+(q[2]-(pt.sourceZ0!==undefined?pt.sourceZ0:pt.z0===0?0:2.4))/(pt.sourceHeight|| (pt.z0===0?2.4:.8))*(pt.z1-pt.z0)]});
        pt.mesh.t.forEach(function(t){g.tris.push(v[t[0]],v[t[1]],v[t[2]])});
      }else{var tr=pt.rounded?bubbleTriangles(bubbleMask(p,pt),[p.px-p.w/2,p.py+p.h/2,pt.z0],pt.z1-pt.z0):pt.mask?matriculaExtruir(p,pt):extrudeMaskContour(p,pt);for(var j=0;j<tr.length;j++)g.tris.push(tr[j])}
    })});return {parts:order.filter(function(g){return g.tris.length}),n:ps.length,largos:layout.largos,layout:layout};
  }
  function generarMatricula(o,hook){
    var pre=document.fonts&&document.fonts.load?document.fonts.load('40px "'+(o.tipo==='vicky'||o.tipo==='maria'?vickyFuente(o):matriculaFuente(o))+'"'):Promise.resolve();
    return pre.catch(function(){}).then(function(){
      var g=matriculaGeometria(o);if(hook){if(o.tipo==='maria')g.parts=g.parts.map(p=>p.n==='Letras'?{n:p.n,c:p.c,tris:[],indexed:indexedBubble(p.tris)}:p);hook(g);return}
      if(!g.layout.cabe||+pv(o,'base')+Math.max(.4,+o.rel||(o.tipo==='maria'?3.2:o.tipo==='vicky'?1.2:.8))>BEDZ)throw new Error('no-cabe');
      if(!g.parts.some(function(p){return p.n===(o.tipo==='vicky'||o.tipo==='maria'?'Letras':'Matricula')}))throw new Error('vacio');
      var materials=[],ob='',comp='';
      g.parts.forEach(function(p,i){var color=p.c.toUpperCase(),k=materials.indexOf(color);if(k<0){k=materials.length;materials.push(color)}
        ob+='<object id="'+(i+2)+'" name="'+p.n+'" type="model" pid="1" pindex="'+k+'">'+meshXML(p.tris,1,k)+'</object>';comp+='<component objectid="'+(i+2)+'"/>';
      });
      var id=g.parts.length+2;
      var model='<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">Taller 3D</metadata><resources><basematerials id="1">'+materials.map(function(c,i){return '<base name="Color '+(i+1)+'" displaycolor="'+c+'FF"/>'}).join('')+'</basematerials>'+ob+'<object id="'+id+'" name="'+(o.tipo==='maria'?'Llavero Bubble':o.tipo==='vicky'?'Llavero nombre':'Llavero matricula')+'" type="model"><components>'+comp+'</components></object></resources><build><item objectid="'+id+'"/></build></model>';
      return zipMulti([{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'},{name:'3D/3dmodel.model',data:model}]);
    });
  }


  function vickyFuente(o){return o.font==='Original 3MF'?(o.tipo==='maria'?'Bagel Fat One':'Pacifico'):o.font}
  function vickyMask(c){
    var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,m=new Uint8Array(c.width*c.height);
    for(var i=0;i<m.length;i++)m[i]=d[4*i+3]>127?1:0;return m;
  }
  function vickyPaint(c,m){
    var g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
    for(var i=0;i<m.length;i++)if(m[i])im.data[4*i+3]=255;
    g.putImageData(im,0,0);
  }
  // Fill internal holes in the base silhouette, then cut the ring separately.
  function vickySolid(c){
    var W=c.width,H=c.height,m=vickyMask(c),seen=new Uint8Array(m.length),q=new Int32Array(m.length),a=0,b=0;
    function put(i){if(!m[i]&&!seen[i]){seen[i]=1;q[b++]=i}}
    for(var x=0;x<W;x++){put(x);put((H-1)*W+x)}
    for(var y=0;y<H;y++){put(y*W);put(y*W+W-1)}
    while(a<b){var k=q[a++],x=k%W,y=(k/W)|0;if(x)put(k-1);if(x<W-1)put(k+1);if(y)put(k-W);if(y<H-1)put(k+W)}
    for(var i=0;i<m.length;i++)if(!seen[i])m[i]=1;
    vickyPaint(c,m);
  }
  // Join separate islands (e.g. accent marks or spaced names) using short bridges.
  function vickyJoin(c,S,width){
    var W=c.width,H=c.height,m=vickyMask(c),seen=new Uint8Array(m.length),q=new Int32Array(m.length),groups=[];
    for(var i=0;i<m.length;i++){
      if(!m[i]||seen[i])continue;
      var a=0,b=0,edge=[];seen[i]=1;q[b++]=i;
      while(a<b){
        var k=q[a++],x=k%W,y=(k/W)|0,isEdge=false;
        var nb=[x?k-1:-1,x<W-1?k+1:-1,y?k-W:-1,y<H-1?k+W:-1];
        for(var j=0;j<4;j++){var n=nb[j];if(n<0||!m[n])isEdge=true;else if(!seen[n]){seen[n]=1;q[b++]=n}}
        if(isEdge)edge.push([x,y]);
      }
      groups.push({size:b,edge:edge});
    }
    groups.sort(function(a,b){return b.size-a.size});
    if(groups.length<2)return;
    var g=c.getContext('2d'),main=groups[0].edge;
    g.save();g.strokeStyle='#000';g.lineCap='round';g.lineWidth=width;
    for(var k=1;k<groups.length;k++){
      var e=groups[k].edge,dist=Infinity,A=null,B=null;
      for(var i=0;i<e.length;i+=Math.max(1,Math.floor(e.length/600))){
        for(var j=0;j<main.length;j+=Math.max(1,Math.floor(main.length/1200))){
          var dx=e[i][0]-main[j][0],dy=e[i][1]-main[j][1],d=dx*dx+dy*dy;
          if(d<dist){dist=d;A=e[i];B=main[j]}
        }
      }
      if(A){g.beginPath();g.moveTo((A[0]+.5)/S,(A[1]+.5)/S);g.lineTo((B[0]+.5)/S,(B[1]+.5)/S);g.stroke()}
      main=main.concat(e);
    }
    g.restore();
  }

  // Polygonize the pixel contour for customized names rather than tessellating
  // every filled pixel. Flat faces are triangulated once, retaining the holes.

  // Compact fallback with matching horizontal strip boundaries; no T junctions.
  function extrudeMaskStrips(p,pt){
    var c=maskCanvas(p,pt),w=c.width,h=c.height,S=pt.S||p.S||S4,m=vickyMask(c),out=[],rows=[];
    for(var pass=0;pass<4;pass++){
      var change=false;
      for(var y=0;y<h-1;y++)for(var x=0;x<w-1;x++){var k=y*w+x,a=m[k],b=m[k+1],d=m[k+w],e=m[k+w+1];
        if(a&&e&&!b&&!d){m[k+1]=1;change=true}else if(b&&d&&!a&&!e){m[k]=1;change=true}}
      if(!change)break;
    }
    function on(x,y){return x>=0&&y>=0&&x<w&&y<h&&m[y*w+x]}
    for(var y=0;y<h;y++){var r=[];for(var x=0;x<w;){if(!on(x,y)){x++;continue}var a=x;while(x<w&&on(x,y))x++;r.push([a,x])}rows.push(r)}
    function breaks(a,b,neighbor){
      var xs=[a,b];neighbor.forEach(function(r){r.forEach(function(x){if(x>a&&x<b)xs.push(x)})});
      return Array.from(new Set(xs)).sort((a,b)=>a-b);
    }
    function P(x,y,z){return [x/S-p.w/2+p.px,p.h/2-y/S+p.py,z]}
    function wall(a,b){var A=P(a[0],a[1],pt.z0),B=P(b[0],b[1],pt.z0),C=P(b[0],b[1],pt.z1),D=P(a[0],a[1],pt.z1);out.push(A,D,C,A,C,B)}
    rows.forEach(function(row,y){row.forEach(function(r){
      var a=r[0],b=r[1],top=breaks(a,b,rows[y-1]||[]),bottom=breaks(a,b,rows[y+1]||[]);
      var poly=top.map(x=>[x,y]).concat(bottom.slice().reverse().map(x=>[x,y+1]));
      var center0=P((a+b)/2,y+.5,pt.z0),center1=P((a+b)/2,y+.5,pt.z1);
      for(var i=0;i<poly.length;i++){var A=poly[i],B=poly[(i+1)%poly.length];
        out.push(center0,P(A[0],A[1],pt.z0),P(B[0],B[1],pt.z0),center1,P(B[0],B[1],pt.z1),P(A[0],A[1],pt.z1));
      }
      for(var i=0;i<top.length-1;i++)if(!on(top[i],y-1))wall([top[i],y],[top[i+1],y]);
      for(var i=0;i<bottom.length-1;i++)if(!on(bottom[i],y+1))wall([bottom[i+1],y+1],[bottom[i],y+1]);
      wall([b,y],[b,y+1]);wall([a,y+1],[a,y]);
    })});
    return out;
  }

  function extrudeMaskContour(p,pt){
    var c=maskCanvas(p,pt),w=c.width,h=c.height,S=pt.S||p.S||S4;
    var rgba=c.getContext('2d').getImageData(0,0,w,h).data,alpha=new Uint8Array(w*h);
    for(var i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];
    function contains(poly,p){var inside=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
    // Match the exact quantization of meshXML before triangulating so that
    // nearly coincident sample intersections never collapse during export.
    function snap(a){return [Math.round(a[0]/S*1000)/1000*S,Math.round(a[1]/S*1000)/1000*S]}
    function P(a,z){return [a[0]/S-p.w/2+p.px,p.h/2-a[1]/S+p.py,z]}
    function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
    function clean(loop){
      var list=[];
      loop.map(snap).forEach(function(q){var last=list[list.length-1];if(!last||q[0]!==last[0]||q[1]!==last[1])list.push(q)});
      if(list.length>1&&list[0][0]===list[list.length-1][0]&&list[0][1]===list[list.length-1][1])list.pop();
      var changed=true;
      while(changed&&list.length>3){
        var next=list.filter(function(q,i){var a=list[(i+list.length-1)%list.length],b=list[(i+1)%list.length];return Math.abs(cross(a,q,b))>1e-8});
        changed=next.length!==list.length;list=next;
      }
      return list;
    }
    function build(raw,smooth){
      var out=[],loops=raw.map(function(l){var q=clean(smooth?relaxContour(l,S):l);return {p:q,area:contourArea(q),holes:[]}});
      if(loops.some(l=>l.p.length<3||!l.area))throw Error('small contour');
      var outer=loops.filter(l=>l.area>0),holes=loops.filter(l=>l.area<0);
      holes.forEach(function(h){var owner=outer.filter(o=>contains(o.p,h.p[0])).sort((a,b)=>a.area-b.area)[0];if(!owner)throw Error('orphan hole');owner.holes.push(h.p)});
      outer.forEach(function(o){
        var all=[o.p].concat(o.holes),points=all.flat(),vec=a=>a.map(v=>new THREE.Vector2(v[0],v[1]));
        var faces=THREE.ShapeUtils.triangulateShape(vec(o.p),o.holes.map(vec)),surface=0;
        faces.forEach(function(t){var a=points[t[0]],b=points[t[1]],c=points[t[2]],sign=cross(a,b,c);
          if(Math.abs(sign)<1e-8)throw Error('degenerate cap');
          surface+=Math.abs(sign)/2;
          if(sign>0){var tmp=b;b=c;c=tmp}
          out.push(P(a,pt.z1),P(b,pt.z1),P(c,pt.z1),P(a,pt.z0),P(c,pt.z0),P(b,pt.z0));
        });
        var expected=all.reduce((a,l)=>a+contourArea(l),0);
        if(Math.abs(surface-expected)>Math.max(.001,expected*.0001))throw Error('cap area mismatch');
        all.forEach(function(l){for(var i=0;i<l.length;i++){var a=l[i],b=l[(i+1)%l.length];out.push(P(a,pt.z0),P(a,pt.z1),P(b,pt.z1),P(a,pt.z0),P(b,pt.z1),P(b,pt.z0))}});
      });
      var counts=new Map();
      function key(v){return v.map(n=>Math.round(n*1000)).join(',')}
      for(var i=0;i<out.length;i+=3){
        var a=key(out[i]),b=key(out[i+1]),c=key(out[i+2]);if(a===b||b===c||a===c)throw Error('degenerate');
        [[a,b],[b,c],[c,a]].forEach(e=>{var k=e.sort().join('|');counts.set(k,(counts.get(k)||0)+1)});
      }
      if(Array.from(counts.values()).some(n=>n!==2))throw Error('open mesh');
      return out;
    }
    try{
      var raw=traceAlphaContours(alpha,w,h,false);
      if(!raw.length)return extrudeMaskStrips(p,pt);
      var filtered=traceAlphaContours(alpha,w,h,true);
      // Do not discard fine marks or close holes during filtering.
      var signature=l=>l.map(p=>Math.sign(contourArea(p))).sort().join(',');
      if(signature(raw)===signature(filtered)){
        try{return build(filtered,true)}catch(e){}
      }
      try{return build(raw,true)}catch(e){return build(raw,false)}
    }catch(e){return extrudeMaskStrips(p,pt)}
  }

  function pVicky(o,t){return pName(o,t,false)}
  function pBubble(o,t){return pName(o,t,true)}
  function pName(o,t,bubble){
    var e=+pv(o,'esc')/100,B=+pv(o,'base'),R=Math.max(.4,+o.rel||(bubble?3.2:1.2)),border=+pv(o,'borde')*e,hole=+pv(o,'agj')*e/2,right=!!pv(o,'lado'),S=bubble?10:16;
    var exact=!bubble&&t==='Vicky'&&o.font==='Original 3MF'&&+pv(o,'borde')===3&&+pv(o,'agj')===4.5&&!right;
    if(exact){
      var W=44.128*e,H=25.0744*e;
      return {w:W,h:H,S:S,alto:B+R,parts:['base','letras'].map(function(k,i){
        var mesh=VICKY_MESH[k];return {n:i?'Letras':'Base',c:i?o.cl:o.cb,z0:i?B:0,z1:i?B+R:B,mesh:mesh,scale:e,sourceZ0:i?3:0,sourceHeight:i?1.2:3,draw:function(g){matriculaMascara(g,mesh,e,W,H)}};
      })};
    }
    var font=vickyFuente(o),str=String(t).trim().slice(0,40)||'Nombre';
    mcx.font='100px "'+font+'", sans-serif';mcx.textAlign='left';mcx.textBaseline='alphabetic';
    var m=mcx.measureText(str),L=m.actualBoundingBoxLeft||0,U=m.actualBoundingBoxRight||m.width,A=m.actualBoundingBoxAscent||75,D=m.actualBoundingBoxDescent||0;
    var f=Math.min((bubble?12.25:19.0793)*e/Math.max(1,A+D),150*e/Math.max(1,L+U)),tw=(L+U)*f,th=(A+D)*f,fs=100*f,ring=hole+2.25*e,pad=1;
    var W=Math.ceil((tw+2*border+2*ring+2*pad)*S)/S,H=Math.ceil((th+2*Math.max(border,ring)+2*pad)*S)/S;
    var left=pad+border+(right?0:2*ring),cy=H/2,baseline=cy+(A-D)*f/2;
    var base=cv(W,H,S),letters=cv(W,H,S);
    function text(g,stroke){
      g.font=fs+'px "'+font+'", sans-serif';g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#000';g.strokeStyle='#000';g.lineJoin='round';g.lineCap='round';
      if(stroke){g.lineWidth=2*border;g.strokeText(str,left+L*f,baseline)}g.fillText(str,left+L*f,baseline);
    }
    text(letters.g,false);text(base.g,true);
    // Place the eyelet against the actual end glyph, not at a fixed distance
    // from the nominal text box. Its outer disk overlaps the letter silhouette
    // directly; the hole stays outside the raised lettering.
    var mask=vickyMask(letters.c),ww=letters.c.width,hh=letters.c.height;
    var edge=right?-1:ww;
    for(var y=0;y<hh;y++)for(var x=0;x<ww;x++)if(mask[y*ww+x]){
      edge=right?Math.max(edge,x):Math.min(edge,x);
    }
    if(edge<0||edge>=ww)throw new Error('vacio');
    var edgeX=(edge+.5)/S,anchorY=cy,score=Infinity,band=Math.max(1,Math.floor(.6*e*S));
    // Among pixels close to the side edge, prefer one near the vertical center.
    for(var y=0;y<hh;y++)for(var x=Math.max(0,edge-band);x<=Math.min(ww-1,edge+band);x++)if(mask[y*ww+x]){
      var py=(y+.5)/S,d=Math.abs(py-cy);
      if(d<score){score=d;anchorY=py}
    }
    var rx=edgeX+(right?1:-1)*(hole+.75*e+.5/S),ry=anchorY;
    var g=base.g;g.fillStyle='#000';
    g.beginPath();g.arc(rx,ry,ring,0,Math.PI*2);g.fill();
    vickyJoin(base.c,S,Math.max(2,2*border));vickySolid(base.c);hueco(g,rx,ry,hole);
    var bm=vickyMask(base.c),lm=vickyMask(letters.c);
    // Crop the masks together so print-bed dimensions match the actual model.
    var x0=ww,y0=hh,x1=0,y1=0;
    for(var y=0;y<hh;y++)for(var x=0;x<ww;x++)if(bm[y*ww+x]||lm[y*ww+x]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}
    if(x1<=x0||y1<=y0)throw new Error('vacio');
    x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(ww,x1+2);y1=Math.min(hh,y1+2);
    function crop(source){var c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;c.getContext('2d').drawImage(source,x0,y0,c.width,c.height,0,0,c.width,c.height);return c}
    W=(x1-x0)/S;H=(y1-y0)/S;
    return {w:W,h:H,S:S,alto:B+R,largo:str!==String(t).trim(),parts:[{n:'Base',c:o.cb,z0:0,z1:B,canvas:crop(base.c),S:S},{n:'Letras',c:o.cl,z0:B,z1:B+R,canvas:crop(letters.c),S:S,rounded:bubble}]};
  }

  // The QR uses an independent, exact grid mesh; masks are only for CSS fallback.
  function pQr(o){
    var q=qrSettings(o),size=q.size;
    return {w:size,h:size,S:12,alto:q.base+q.rel,parts:[
      {n:'Base',c:o.cb,z0:0,z1:q.base,draw:function(g){rr(g,0,0,size,size,q.radius);g.fill()}},
      {n:'Codigo QR',c:o.cl,z0:q.base,z1:q.base+q.rel,draw:function(g){
        for(var r=0;r<q.modules.size;r++)for(var c=0;c<q.modules.size;c++)if(q.modules.get(r,c))g.fillRect(q.margin+c*q.pitch,q.margin+r*q.pitch,q.pitch,q.pitch);
      }}
    ]};
  }
  function piezasK(o){
    var L=o.tipo==='qrcode'?[pQr(o)]:lineas(o).map(function(t){return o.tipo==='bolalazo'?pMarco(o,t):o.tipo==='matricula'?pMatricula(o,t):o.tipo==='vicky'?pVicky(o,t):o.tipo==='maria'?pBubble(o,t):pBola(o,t)});
    L.forEach(function(p){p.x0=-p.w/2;p.x1=p.w/2;p.y0=-p.h/2;p.y1=p.h/2});return L;
  }
  function maskCanvas(p,pt){if(pt.canvas)return pt.canvas;var q=cv(p.w,p.h,p.S);pt.draw(q.g);return q.c}
  function bubbleMask(p,pt){var c=maskCanvas(p,pt),rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data,alpha=new Uint8Array(c.width*c.height);for(var i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];return {alpha,width:c.width,height:c.height,samples:pt.S||p.S}}
  function generarK(o,hook){
    if(o.tipo==='matricula'||o.tipo==='vicky'||o.tipo==='maria')return generarMatricula(o,hook);
    var pre=Promise.all([document.fonts?.load('40px "'+o.font+'"').catch(()=>{}),o.tipo==='bolalazo'?marcoImg.decode().catch(()=>{}):Promise.resolve()]);
    return pre.catch(function(){}).then(function(){
      var ps=piezasK(o),tr=[],nom=[],col=[],layout=colocar(ps);if(!hook&&(!layout.cabe||+pv(o,'base')+RZ(o)>BEDZ))throw new Error('no-cabe');
      ps.forEach(function(p){p.parts.forEach(function(pt,k){
        if(!tr[k]){tr[k]=[];nom[k]=pt.n;col[k]=pt.c}
        var triangles=extrudeMaskContour(p,pt);
        for(var j=0;j<triangles.length;j++)tr[k].push(triangles[j]);
      })});
      if(hook){hook({parts:nom.map(function(nm,k){return {n:nm,c:col[k],tris:tr[k]||[]}}),n:ps.length,largos:ps.filter(function(p){return p.largo}).length});return}
      var bm='',ob='',comp='',n=nom.length,k;
      for(k=0;k<n;k++){bm+='<base name="'+nom[k]+'" displaycolor="'+col[k].toUpperCase()+'"/>';ob+='<object id="'+(k+2)+'" name="'+nom[k]+'" type="model" pid="1" pindex="'+k+'">'+meshXML(tr[k],1,k)+'</object>';comp+='<component objectid="'+(k+2)+'"/>'}
      var ct='<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
      var rels='<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
      var model='<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">Taller 3D</metadata><resources><basematerials id="1">'+bm+'</basematerials>'+ob+'<object id="'+(n+2)+'" name="Llavero_Taller3D" type="model"><components>'+comp+'</components></object></resources><build><item objectid="'+(n+2)+'"/></build></model>';
      return zipMulti([{name:'[Content_Types].xml',data:ct},{name:'_rels/.rels',data:rels},{name:'3D/3dmodel.model',data:model}]);
    });
  }
  function generar3MF(o,hook){
    var pre=Promise.all([document.fonts?.load('40px "'+o.font+'"').catch(()=>{}),o.tipo==='bolalazo'?marcoImg.decode().catch(()=>{}):Promise.resolve()]);
    return pre.catch(function(){}).then(function(){
      var ht=o.rel<=0?.6:o.rel,ps=piezas(o),trisBase=[],trisLetras=[],algo=false;
      var layout=colocar(ps);if(!hook&&(!layout.cabe||BASE+ht>BEDZ))throw new Error('no-cabe');
      function append(target,triangles){for(var i=0;i<triangles.length;i++)target.push(triangles[i])}
      function solidBase(p){
        var W=p.x1-p.x0,H=p.y1-p.y0,centerX=(p.x0+p.x1)/2,centerY=(p.y0+p.y1)/2;
        var q=cv(W,H,S4),g=q.g;
        g.translate(-p.x0,p.y1);g.fillStyle='#000';g.strokeStyle='#000';g.lineCap='round';
        function circle(x,y,r){g.beginPath();g.arc(x,-y,r,0,Math.PI*2);g.fill()}
        if(p.pr)p.pr.forEach(function(e){
          if(e.c)circle(e.c[0],e.c[1],e.c[2]);
          else{g.lineWidth=e.l[4];g.beginPath();g.moveTo(e.l[0],-e.l[1]);g.lineTo(e.l[2],-e.l[3]);g.stroke()}
        });
        else circle(0,0,p.D/2);
        circle(0,p.ry,RO);hueco(g,0,-p.ry,RI);
        append(trisBase,extrudeMaskContour({w:W,h:H,S:S4,px:p.px+centerX,py:p.py+centerY},{canvas:q.c,z0:0,z1:BASE}));
      }
      function letras(p){
        var D=p.D,q=cv(D,D,16),cx=q.g;
        dibT(cx,p.t,o.font,p.fs,D/2,D/2);
        if(o.gr>0){
          cx.font=p.fs+'px "'+o.font+'", sans-serif';cx.textAlign='center';cx.textBaseline='alphabetic';
          var me=cx.measureText(p.t),by=D/2+(me.actualBoundingBoxAscent-me.actualBoundingBoxDescent)/2;
          cx.lineWidth=o.gr;cx.lineJoin='round';cx.strokeStyle='#000';cx.strokeText(p.t,D/2,by);
        }
        var triangles=extrudeMaskContour({w:D,h:D,S:16,px:p.px,py:p.py},{canvas:q.c,z0:BASE,z1:BASE+ht});
        if(triangles.length){algo=true;append(trisLetras,triangles)}
      }
      ps.forEach(function(p){solidBase(p);letras(p)});
      if(!algo)throw new Error('vacio');
      if(hook){hook({parts:[{n:'Pieza',c:o.cb,tris:trisBase},{n:'Letras',c:o.cl,tris:trisLetras}],n:ps.length,largos:layout.largos});return}
      var colBase=o.cb.toUpperCase();
      var colLetras=o.cl.toUpperCase();
      var ct='<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
      var rels='<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
      var model='<?xml version="1.0" encoding="UTF-8"?>\n'
        +'<model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">'
        +'<metadata name="Application">Taller 3D</metadata>'
        +'<resources>'
        +'<basematerials id="1">'
        +'<base name="Pieza" displaycolor="'+colBase+'"/>'
        +'<base name="Letras" displaycolor="'+colLetras+'"/>'
        +'</basematerials>'
        +'<object id="2" name="Pieza" type="model" pid="1" pindex="0">'+meshXML(trisBase,1,0)+'</object>'
        +'<object id="3" name="Letras" type="model" pid="1" pindex="1">'+meshXML(trisLetras,1,1)+'</object>'
        +'<object id="4" name="Modelo_Taller3D" type="model"><components><component objectid="2"/><component objectid="3"/></components></object>'
        +'</resources>'
        +'<build><item objectid="4"/></build>'
        +'</model>';

      return zipMulti([
        {name:'[Content_Types].xml',data:ct},
        {name:'_rels/.rels',data:rels},
        {name:'3D/3dmodel.model',data:model}
      ]);
    });
  }

  function shade(h,f){
    var n=parseInt(h.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;
    return 'rgb('+Math.round(r*f)+','+Math.round(g*f)+','+Math.round(b*f)+')';
  }
  /* El relieve y la base se forman apilando capas en 3D */
  function base3d(o,p,z,fc){
    var d=mk('div','sl'),c=shade(o.cb,fc);
    d.style.inset='auto';d.style.padding='0';d.style.transform='translateZ('+z+'px)';d.style.background=c;
    if(o.forma==='copo'){
      var b=p.sb,u='url("'+p.url+'")';
      d.style.left=b.x0+'px';d.style.top=(-b.y1)+'px';d.style.width=(b.x1-b.x0)+'px';d.style.height=(b.y1-b.y0)+'px';d.style.borderRadius='0';
      if(heights){for(var i=0;i<heights.length;i++)layerImage.data[4*i+3]=heights[i]>=th*j/n&&heights[i]>0?255:0;ctx.putImageData(layerImage,0,0);u='url("'+layer.toDataURL()+'")'}
          ['-webkit-mask-image','mask-image'].forEach(function(k){d.style.setProperty(k,u)});
      ['-webkit-mask-size','mask-size'].forEach(function(k){d.style.setProperty(k,'100% 100%')});
      ['-webkit-mask-repeat','mask-repeat'].forEach(function(k){d.style.setProperty(k,'no-repeat')});
    }else{
      d.style.left=(-p.D/2)+'px';d.style.top=(-p.D/2)+'px';d.style.width=p.D+'px';d.style.height=p.D+'px';d.style.borderRadius='50%';
    }
    return d;
  }
  function anillo3d(o,p,z,fc){
    var an=mk('div','ring');
    an.style.width=an.style.height=(2*RO)+'px';an.style.left=(-RO)+'px';an.style.top=(-(p.ry+RO))+'px';
    an.style.border=(RO-RI)+'px solid '+shade(o.cb,fc);an.style.transform='translateZ('+z+'px)';
    return an;
  }
  function texto3d(o,p,z,fg){
    var d=mk('div','sl'),s=mk('span');
    d.style.inset='auto';d.style.padding='0';d.style.left=(-p.D/2)+'px';d.style.top=(-p.D/2)+'px';d.style.width=p.D+'px';d.style.height=p.D+'px';
    d.style.fontSize=p.fs+'px';d.style.fontFamily="'"+o.font+"',sans-serif";
    d.style.display='flex';d.style.alignItems='center';d.style.justifyContent='center';
    d.style.transform='translateZ('+z+'px)';
    s.textContent=p.t;s.style.color=fg;s.style.webkitTextStroke=o.gr+'px '+fg;
    d.appendChild(s);return d;
  }
  function tam(e){e.style.width=BEDX+'px';e.style.height=BEDY+'px';e.style.margin=(-BEDY/2)+'px 0 0 '+(-BEDX/2)+'px';return e}
  function ajustarCapas(host){
    var st=host.querySelector('.stage');if(!st)return;
    var v=host._v,w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    var dim=host._fit||{w:BEDX,h:BEDY},size=Math.max(24,Math.hypot(dim.w,dim.h)),k=Math.min(w,h)*.82/size*(v.z||1);
    var bajo=Math.abs(v.rx)>90;st.querySelectorAll('.bed').forEach(function(b){b.style.opacity=bajo?'.12':'1'});
    st.style.transform='translate('+(v.tx||0)+'px,'+(v.ty||0)+'px) scale('+k+') rotateX('+v.rx+'deg) rotateZ('+v.rz+'deg)';
  }
  function escena(host,o,full){
    if(o.tipo)return escenaK(host,o,full);
    host.textContent='';
    var st=tam(mk('div','stage')),i,nb=full?10:3,sp=full?.3:2;
    var ps=piezas(o),lay=colocar(ps);
    var dens=full?Math.max(2,Math.ceil(2*(host.clientWidth||370)/370)):.5,n=full?Math.min(60,Math.ceil(BASE*dens*5)):3;
    for(i=0;i<nb;i++){
      var b=mk('div','bed'+(i===nb-1?' top':''));
      b.style.transform='translateZ('+(-(nb-1-i)*sp)+'px)';st.appendChild(b);
    }
    var m=o.rel<=0?1:(full?Math.min(90,Math.ceil(o.rel*dens)):Math.min(o.rel,6)),alto=o.rel<=0?.6:o.rel;
    ps.forEach(function(p){
      var pc=mk('div','pc'),j;
      pc.style.left=(BEDX/2+p.px)+'px';pc.style.top=(BEDY/2-p.py)+'px';
      for(j=0;j<n;j++){
        var fc=n>1?.65+.35*j/(n-1):1,z=BASE*(j+1)/n;
        pc.appendChild(base3d(o,p,z,fc));pc.appendChild(anillo3d(o,p,z,fc));
      }
      for(j=0;j<m;j++)pc.appendChild(texto3d(o,p,BASE+alto*(j+1)/m,shade(o.cl,m>1?.6+.4*j/(m-1):1)));
      st.appendChild(pc);
    });
    host.appendChild(st);
    host._v=host._v||{rx:52,rz:-32};
    host._fit=lay;ajustarCapas(host);
    return lay;
  }

  /* Lista de modelos (una tarjeta por modelo) */
  function escenaK(host,o,full){
    host.textContent='';
    var st=tam(mk('div','stage')),i,nb=full?10:3,sp=full?.3:2,ps=piezasK(o),lay=colocar(ps);
    for(i=0;i<nb;i++){var b=mk('div','bed'+(i===nb-1?' top':''));b.style.transform='translateZ('+(-(nb-1-i)*sp)+'px)';st.appendChild(b)}
    ps.forEach(function(p){
      var pc=mk('div','pc');pc.style.left=(BEDX/2+p.px)+'px';pc.style.top=(BEDY/2-p.py)+'px';
      p.parts.forEach(function(pt){
        var u='url("'+maskCanvas(p,pt).toDataURL()+'")',th=pt.z1-pt.z0,n=full?Math.min(60,Math.ceil(th*10)):Math.min(3,Math.ceil(th)),j;
        var heights,layer,ctx,layerImage;
        if(pt.rounded){
          var mask=bubbleMask(p,pt);heights=bubbleHeights(mask,th);n=full?Math.min(30,Math.max(10,Math.ceil(th*8))):7;
          layer=document.createElement('canvas');layer.width=mask.width;layer.height=mask.height;ctx=layer.getContext('2d');layerImage=ctx.createImageData(layer.width,layer.height);
        }
        for(j=0;j<n;j++){
          var d=mk('div','sl');d.style.inset='auto';d.style.padding='0';d.style.left=(-p.w/2)+'px';d.style.top=(-p.h/2)+'px';d.style.width=p.w+'px';d.style.height=p.h+'px';
          d.style.background=shade(pt.c,n>1?.65+.35*j/(n-1):1);d.style.transform='translateZ('+(pt.z0+th*(j+1)/n)+'px)';
          ['-webkit-mask-image','mask-image'].forEach(function(k){d.style.setProperty(k,u)});
          ['-webkit-mask-size','mask-size'].forEach(function(k){d.style.setProperty(k,'100% 100%')});
          pc.appendChild(d);
        }
      });
      st.appendChild(pc);
    });
    host.appendChild(st);host._v=host._v||{rx:52,rz:-32};host._fit=lay;ajustarCapas(host);return lay;
  }

  async function preview(o){if(o.forma==='standmando')return standGeometry(o,bed,await loadStand(),true);if(o.forma==='qrcode')return qrGeometry(o,bed);return new Promise((resolve,reject)=>{(o.tipo?generarK:generar3MF)(o,resolve).catch(reject)})}
  async function export3mf(o){if(o.forma==='standmando')return standExport(o,bed,await loadStand());if(o.forma==='qrcode')return qrExport(o,bed);return (o.tipo?generarK:generar3MF)(o)}
  async function fallback(host,o,full){if(o.forma==='standmando'){const lay=standFallback(host,standGeometry(o,bed,await loadStand(),true),bed);host._v=host._v||{rx:52,rz:-32};host._fit=lay;ajustarCapas(host);return lay;}await document.fonts?.load('40px "'+(o.tipo==='vicky'||o.tipo==='maria'?vickyFuente(o):o.tipo==='matricula'?matriculaFuente(o):o.font)+'"').catch(()=>{});if(o.tipo==='bolalazo')await marcoImg.decode().catch(()=>{});return escena(host,o,full)}
  return {preview,export3mf,fallback,adjustFallback:ajustarCapas,lineas,pieces:o=>o.tipo?piezasK(o):piezas(o)};
}
