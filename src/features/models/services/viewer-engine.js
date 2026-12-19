import * as THREE from 'three';
import {smoothWallNormals,renderPixelRatio} from './mesh-quality';
export function hasWebGL(){try{const c=document.createElement('canvas');const gl=c.getContext('webgl')||c.getContext('experimental-webgl');if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();return true}return false}catch{return false}}
export function createViewerEngine(bed,geometry,webgl=true){
  const [BEDX,BEDY,BEDZ]=bed;
  function bedMesh(){
    var g=new THREE.Group(),mat=new THREE.ShadowMaterial({opacity:.19});
    var pg=new THREE.PlaneGeometry(BEDX,BEDY),pl=new THREE.Mesh(pg,mat);
    pl.rotation.x=-Math.PI/2;pl.position.y=-.12;pl.receiveShadow=true;g.add(pl);
    var pts=[],x,z;
    for(x=-Math.floor(BEDX/20)*10;x<=BEDX/2+.01;x+=10)pts.push(x,0,-BEDY/2,x,0,BEDY/2);
    for(z=-Math.floor(BEDY/20)*10;z<=BEDY/2+.01;z+=10)pts.push(-BEDX/2,0,z,BEDX/2,0,z);
    var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    var lm=new THREE.LineBasicMaterial({color:0x8491a4,transparent:true,opacity:.27,depthWrite:false}),lines=new THREE.LineSegments(lg,lm);lines.position.y=-.065;g.add(lines);
    var bx=BEDX/2,bz=BEDY/2,edge=new THREE.BufferGeometry();
    edge.setAttribute('position',new THREE.Float32BufferAttribute([-bx,0,-bz,bx,0,-bz,bx,0,bz,-bx,0,bz],3));
    var em=new THREE.LineBasicMaterial({color:0x8491a4,transparent:true,opacity:.42});var outline=new THREE.LineLoop(edge,em);outline.position.y=-.065;g.add(outline);
    return {g:g,mat:mat,lm:lm,em:em,key:BEDX+'x'+BEDY,dispose:function(){pg.dispose();lg.dispose();edge.dispose();mat.dispose();lm.dispose();em.dispose()}};
  }
  function meshGroup(parts,thumbnail){
    var g=new THREE.Group(),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],geos=[],mats=[];
    parts.forEach(function(pt){
      var tr=pt.tris||[],indexed=pt.indexed;if(!tr.length&&!indexed)return;
      if(indexed){
        var positions=indexed.positions, arr=new Float32Array(positions.length);
        for(var k=0;k<positions.length;k+=3){
          arr[k]=positions[k];arr[k+1]=positions[k+2];arr[k+2]=-positions[k+1];
          for(var axis=0;axis<3;axis++){var value=positions[k+axis];mn[axis]=Math.min(mn[axis],value);mx[axis]=Math.max(mx[axis],value)}
        }
        var bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(arr,3));
        bg.setIndex(new THREE.BufferAttribute(indexed.indices,1));bg.computeVertexNormals();
      }else{
      var a=new Float32Array(tr.length*3),i,j,p;
      for(i=0;i<tr.length;i++){
        p=tr[i];
        a[i*3]=p[0];a[i*3+1]=p[2];a[i*3+2]=-p[1];          /* 3MF (x,y,z) -> three (x,z,-y): z es la altura */
        for(j=0;j<3;j++){if(p[j]<mn[j])mn[j]=p[j];if(p[j]>mx[j])mx[j]=p[j]}
      }
      var bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(a,3));bg.computeVertexNormals();smoothWallNormals(a,bg.getAttribute('normal').array);
      }
      // Three r128 interprets hex channels as linear unless explicitly converted.
      // Keep the selected sRGB filament color and use a fully matte finish.
      var color=new THREE.Color(pt.c).convertSRGBToLinear();
      var mt=thumbnail?new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({color:color,roughness:1,metalness:0,side:THREE.DoubleSide});
      var mesh=new THREE.Mesh(bg,mt);mesh.castShadow=true;mesh.receiveShadow=false;g.add(mesh);geos.push(bg);mats.push(mt);
    });
    var any=g.children.length>0;
    return {g:g,w:any?mx[0]-mn[0]:0,h:any?mx[1]-mn[1]:0,alto:any?mx[2]:0,center:any?new THREE.Vector3((mn[0]+mx[0])/2,(mn[2]+mx[2])/2,-(mn[1]+mx[1])/2):new THREE.Vector3(),radius:any?Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2:25,
      dispose:function(){geos.forEach(function(x){x.dispose()});mats.forEach(function(x){x.dispose()})}};
  }
  function vwLights(sc,r,thumbnail){
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
    r.outputEncoding=THREE.sRGBEncoding;
    r.toneMapping=THREE.NoToneMapping;
    r.toneMappingExposure=1;
    // Neutral diffuse lighting: no doubled brightness or tinted highlights.
    sc.add(new THREE.HemisphereLight(0xffffff,0xb5b5b5,.65));
    var key=new THREE.DirectionalLight(0xffffff,thumbnail?.43:.55);key.position.set(-90,180,120);key.castShadow=true;
    key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00015;key.shadow.normalBias=.08;key.shadow.radius=3;
    sc.add(key);sc.add(key.target);
    var fill=new THREE.DirectionalLight(0xffffff,thumbnail?.14:.20);fill.position.set(100,-90,-70);sc.add(fill);
    return key;
  }
  function vwEnsure(host){
    if(host._vw)return host._vw;
    var r=new THREE.WebGLRenderer({antialias:true,alpha:true});
    r.setPixelRatio(2);
    var c=r.domElement;c.style.cssText='display:block;width:100%;height:100%;touch-action:none';
    host.appendChild(c);
    var sc=new THREE.Scene(),sun=vwLights(sc,r),bed=bedMesh();sc.add(bed.g);
    var vw=host._vw={r:r,sc:sc,sun:sun,cam:new THREE.PerspectiveCamera(35,1,.1,5000),bed:bed,mesh:null,tgt:new THREE.Vector3(),ray:new THREE.Raycaster(),base:520,width:0,height:0};
    if(window.ResizeObserver){vw.observer=new ResizeObserver(function(){if(host.isConnected&&host.clientWidth&&host.clientHeight)ajustar(host)});vw.observer.observe(host)}
    return vw;
  }
  function vwFit(host){
    var vw=host._vw;if(!vw||!vw.mesh)return;
    var aspect=Math.max(.15,host.clientWidth/Math.max(1,host.clientHeight)),half=Math.atan(Math.tan(35*Math.PI/360)*Math.min(1,aspect));
    vw.base=Math.max(15,vw.mesh.radius/Math.sin(half)*1.13);
  }
  function vwDist(v,vw){return (vw&&vw.base||520)/Math.max(.22,Math.min(7,v.z||1))}
  function vwDraw(host){
    var vw=host._vw,v=host._v;if(!vw||!v)return;
    var w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    if(vw.bed.key!==BEDX+'x'+BEDY){vw.sc.remove(vw.bed.g);vw.bed.dispose();vw.bed=bedMesh();vw.sc.add(vw.bed.g)}
    var ratio=renderPixelRatio(w,h,window.devicePixelRatio||1,Math.min(4096,vw.r.capabilities.maxTextureSize));
    if(vw.width!==w||vw.height!==h||vw.r.getPixelRatio()!==ratio){vw.width=w;vw.height=h;vw.r.setPixelRatio(ratio);vw.r.setSize(w,h,false);vw.cam.aspect=w/h;vw.cam.updateProjectionMatrix();vwFit(host)}
    // Keep a single continuous polar range, avoiding the camera flip at the poles.
    var e=THREE.MathUtils.clamp(v.rx,.5,179.5);
    var a=(v.rz||0)*Math.PI/180,b=e*Math.PI/180,d=vwDist(v,vw);
    var dir=new THREE.Vector3(Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a));
    var center=vw.mesh?vw.mesh.center:new THREE.Vector3();
    var t=vw.tgt.copy(center).add(new THREE.Vector3(v.tx||0,v.th||0,v.ty||0));
    vw.cam.position.copy(t).addScaledVector(dir,d);vw.cam.lookAt(t);
    vw.bed.mat.opacity=Math.abs(e)>90?0:.19;vw.bed.lm.opacity=Math.abs(e)>90?.14:.27;
    vw.r.render(vw.sc,vw.cam);
  }
  function vwRender(host){
    vwEnsure(host);
    if(host._vw.frame)return;
    host._vw.frame=requestAnimationFrame(function(){host._vw.frame=0;vwDraw(host)});
  }
  function vwMesh(host,parts){
    var vw=vwEnsure(host);
    if(vw.mesh){vw.sc.remove(vw.mesh.g);vw.mesh.dispose()}
    vw.mesh=meshGroup(parts);vw.sc.add(vw.mesh.g);vwFit(host);
    var span=Math.max(70,vw.mesh.radius*1.35),cam=vw.sun.shadow.camera;
    cam.left=cam.bottom=-span;cam.right=cam.top=span;cam.near=.1;cam.far=800;cam.updateProjectionMatrix();
    vw.sun.target.position.copy(vw.mesh.center);vw.sun.position.copy(vw.mesh.center).add(new THREE.Vector3(-90,180,120));
    return vw.mesh;
  }
  function vwPan(host,dx,dy){
    var v=host._v,vw=host._vw;if(!v)return;
    if(!vw){v.tx=(v.tx||0)+dx;v.ty=(v.ty||0)+dy;ajustar(host);return}
    // Compute the screen basis from the current orbit, not a stale rendered frame.
    var a=(v.rz||0)*Math.PI/180,b=Math.max(.5,Math.min(179.5,v.rx))*Math.PI/180;
    var k=2*vwDist(v,vw)*Math.tan(35*Math.PI/360)/Math.max(1,host.clientHeight);
    v.tx=(v.tx||0)+(-Math.cos(a)*dx-Math.cos(b)*Math.sin(a)*dy)*k;
    v.th=(v.th||0)+Math.sin(b)*dy*k;
    v.ty=(v.ty||0)+(Math.sin(a)*dx-Math.cos(b)*Math.cos(a)*dy)*k;
    ajustar(host);
  }
  function thumbURL(parts){
    var r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    r.setPixelRatio(2);r.setSize(320,220,false);
    var sc=new THREE.Scene(),sun=vwLights(sc,r,true);
    var bed=bedMesh();sc.add(bed.g);
    bed.mat.opacity=.14;
    var m=meshGroup(parts,true);sc.add(m.g);
    var span=Math.max(40,m.radius*1.35),shadow=sun.shadow.camera;
    shadow.left=shadow.bottom=-span;shadow.right=shadow.top=span;
    shadow.near=.1;shadow.far=800;shadow.updateProjectionMatrix();
    sun.target.position.copy(m.center);sun.position.copy(m.center).add(new THREE.Vector3(-90,180,120));
    var cam=new THREE.PerspectiveCamera(35,320/220,.1,5000),A=-22*Math.PI/180,E=42*Math.PI/180,d=Math.max(20,m.radius/Math.sin(35*Math.PI/360)*1.24);
    cam.position.copy(m.center).add(new THREE.Vector3(Math.sin(E)*Math.sin(A)*d,Math.cos(E)*d,Math.sin(E)*Math.cos(A)*d));cam.lookAt(m.center);
    r.render(sc,cam);
    var url=r.domElement.toDataURL('image/png');
    m.dispose();bed.dispose();r.dispose();r.forceContextLoss();
    return url;
  }

  function ajustar(host){webgl?vwRender(host):geometry.adjustFallback(host)}
  function reset(host,rx=42,rz=-18){host._v={rx:Math.max(.5,Math.min(179.5,rx)),rz,z:1,tx:0,ty:0,th:0};if(host._vw)vwFit(host);ajustar(host)}
  function zoom(host,f){const v=host._v;if(!v)return;v.z=Math.max(webgl?.22:.4,Math.min(webgl?7:2.5,(v.z||1)*f));ajustar(host)}
  function rotate(host,dx,dy){const v=host._v;if(!v)return;v.rz=(v.rz+dx*.6)%360;v.rx=Math.max(.5,Math.min(179.5,v.rx-dy*.4));ajustar(host)}
  function show(host,parts){const m=vwMesh(host,parts);ajustar(host);return {w:m.w,h:m.h,alto:m.alto,cabe:m.w<=BEDX&&m.h<=BEDY&&m.alto<=BEDZ}}
  function dispose(host){const vw=host._vw;if(vw){vw.observer?.disconnect();if(vw.frame)cancelAnimationFrame(vw.frame);vw.mesh?.dispose();vw.bed.dispose();vw.sun.shadow.map?.dispose();vw.r.dispose();vw.r.forceContextLoss();delete host._vw}host.replaceChildren()}
  return {reset,zoom,rotate,pan:vwPan,show,draw:ajustar,thumbnail:thumbURL,dispose};
}
