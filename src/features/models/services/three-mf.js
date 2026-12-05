  function crc32(b){
    var t=crc32.t;
    if(!t){t=crc32.t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}}
    var c2=0xFFFFFFFF;for(var i=0;i<b.length;i++)c2=t[(c2^b[i])&255]^(c2>>>8);
    return (c2^0xFFFFFFFF)>>>0;
  }
  function zipMulti(files){
    var enc=new TextEncoder(),lhs=[],cds=[],off=0;
    files.forEach(function(f){
      var nb=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data),n=data.length;
      var lh=new Uint8Array(30+nb.length),a=new DataView(lh.buffer);
      a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true);a.setUint16(6,0x0800,true);a.setUint16(12,0x21,true);
      a.setUint32(14,crc,true);a.setUint32(18,n,true);a.setUint32(22,n,true);a.setUint16(26,nb.length,true);lh.set(nb,30);
      var cd=new Uint8Array(46+nb.length),c=new DataView(cd.buffer);
      c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);
      c.setUint32(16,crc,true);c.setUint32(20,n,true);c.setUint32(24,n,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);cd.set(nb,46);
      lhs.push(lh,data);cds.push(cd);off+=lh.length+n;
    });
    var cdSize=cds.reduce(function(s,b){return s+b.length},0);
    var end=new Uint8Array(22),e=new DataView(end.buffer);
    e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);
    var out=new Uint8Array(off+cdSize+22),p=0;
    lhs.concat(cds,[end]).forEach(function(b){out.set(b,p);p+=b.length});
    return out;
  }
  function meshXML(tris,pid,pindex){
    var vMap=Object.create(null),verts=[],tXml=[],idx=0;
    function getV(v){
      var x=Math.round(v[0]*1000)/1000,y=Math.round(v[1]*1000)/1000,z=Math.round(v[2]*1000)/1000;
      var k=x+','+y+','+z;
      if(vMap[k]===undefined){vMap[k]=idx++;verts.push('<vertex x="'+x+'" y="'+y+'" z="'+z+'"/>')}
      return vMap[k];
    }
    for(var i=0;i<tris.length;i+=3){
      var v1=getV(tris[i]),v2=getV(tris[i+1]),v3=getV(tris[i+2]);
      tXml.push('<triangle v1="'+v1+'" v2="'+v2+'" v3="'+v3+'" pid="'+pid+'" p1="'+pindex+'"/>');
    }
    return '<mesh><vertices>'+verts.join('')+'</vertices><triangles>'+tXml.join('')+'</triangles></mesh>';
  }

export {zipMulti,meshXML};
