// The scene uses the same plan units on all three axes (40 units per metre).
function buildScene(items, cutaway, angle) {
  const boxes = [];
  const boundaries = new Map();
  const openings = items.filter(a => ['Door', 'Window'].includes(a.type));
  const mounted = new Set();
  const palette = {
    Bedroom: '#e9dcca', Living: '#e4d4b8', Kitchen: '#c7ded7',
    Bathroom: '#c5dfe8', Study: '#dcd6e5', Corridor: '#e9e6da'
  };
  function box(id, x, y, z, w, d, h, color) {
    if (w > 0 && d > 0 && h > 0) boxes.push({id, x, y, z, w, d, h, color});
  }
  function boundary(room, horizontal, line, start, end, front) {
    const key = [horizontal, line].join('/');
    if (!boundaries.has(key)) boundaries.set(key, []);
    boundaries.get(key).push({room, horizontal, line, start, end, front});
  }
  for (const a of items) {
    const {id, x, y, w, h, type} = a;
    if (rooms.includes(type)) {
      box(id, x, y, -5, w, h, 5, palette[type]);
      boundary(a, true, y, x, x+w, Math.cos(angle) < 0);
      boundary(a, true, y+h, x, x+w, Math.cos(angle) >= 0);
      boundary(a, false, x, y, y+h, Math.sin(angle) < 0);
      boundary(a, false, x+w, y, y+h, Math.sin(angle) >= 0);
    } else if (type === 'Wall' || type === 'Column') {
      box(id,x,y,0,w,h,type === 'Wall' && cutaway ? 30 : 108,'#c9c9ba');
    } else if (type === 'Bed') {
      box(id,x,y,0,w,h,12,'#90785f');
      box(id,x,y,12,w,h,8,'#ede7db');
      box(id,x+w*.06,y+h*.05,20,w*.88,h*.19,4,'#fff8ef');
      box(id,x,y+h*.32,20,w,h*.68,3,'#94b9b3');
    } else if (type === 'Sofa') {
      box(id,x,y,0,w,h,17,'#618980');
      box(id,x,y,17,w,h*.2,16,'#749e94');
      for (const side of [x,x+w*.89]) box(id,side,y,17,w*.11,h,9,'#749e94');
    } else if (type === 'Table') {
      box(id,x,y,28,w,h,3,'#b49270');
      for (const dx of [0,.88]) for (const dy of [0,.88]) {
        box(id,x+w*dx,y+h*dy,0,w*.12,h*.12,28,'#786855');
      }
    }
  }
  // Split collinear walls at room endpoints and openings so shared walls render once.
  for (const edges of boundaries.values()) {
    const {horizontal, line} = edges[0];
    const cuts = edges.flatMap(e => [e.start, e.end]);
    const slots = [];
    for (const a of openings) {
      if ((a.w >= a.h) !== horizontal) continue;
      const center = horizontal ? a.y+a.h/2 : a.x+a.w/2;
      const start = horizontal ? a.x : a.y, end = start + (horizontal ? a.w : a.h);
      if (Math.abs(center-line) > 8 || !edges.some(e => start < e.end && end > e.start)) continue;
      cuts.push(start, end);
      slots.push({a,start,end});
      mounted.add(a.id);
    }
    const stops = [...new Set(cuts)].sort((a,b) => a-b);
    for (let i=1; i<stops.length; i++) {
      const start=stops[i-1], end=stops[i], mid=(start+end)/2;
      const active=edges.filter(e => mid>=e.start && mid<e.end);
      if (!active.length) continue;
      const owner=active[0].room.id;
      const top=cutaway && (active.length>1 || active[0].front) ? 22 : 108;
      const slot=slots.find(s => mid>=s.start && mid<s.end);
      function segment(id, bottom, ceiling, color, thick=4) {
        box(id, horizontal ? start : line-thick/2, horizontal ? line-thick/2 : start,
          bottom,horizontal ? end-start : thick,horizontal ? thick : end-start,ceiling-bottom,color);
      }
      if (!slot) segment(owner,0,top,'#deddd0');
      else if (slot.a.type==='Window') {
        segment(owner,0,Math.min(top,34),'#deddd0');
        segment(slot.a.id,Math.min(top,34),Math.min(top,34)+3,'#678f97',6);
        segment(slot.a.id,37,Math.min(top,83),'#a6d6da',2);
        segment(owner,83,top,'#deddd0');
      } else {
        segment(slot.a.id,0,2,'#a38363');
        segment(owner,83,top,'#deddd0');
      }
    }
  }
  for (const a of openings.filter(a => !mounted.has(a.id))) {
    box(a.id,a.x,a.y,0,a.w,a.h,a.type==='Window'?48:82,a.type==='Window'?'#a6d6da':'#ac8868');
  }
  return boxes;
}

const modelCanvas = $('model');
let pickIds = [], pickBuffer;
function drawModel() {
  const ctx=modelCanvas.getContext('2d');
  if (!ctx) { $('modelError').hidden=false; return; }
  const width=Math.max(1,Math.min(1400,Math.round(modelCanvas.clientWidth * (window.devicePixelRatio || 1))));
  const height=Math.round(width*.75);
  modelCanvas.width=width;
  modelCanvas.height=Math.max(1,height);
  const angle=Number($('angle').value)*Math.PI/180;
  const sin=Math.sin(angle), cos=Math.cos(angle);
  const elevation=.6, rise=Math.sin(elevation), slope=Math.cos(elevation);
  const boxes=buildScene(plan,$('cutaway').checked,angle);
  pickBuffer=new Int32Array(width*height);
  pickIds=[null,...plan.map(a=>a.id)];
  if (!boxes.length) {
    ctx.fillStyle=getComputedStyle(modelCanvas).color;
    ctx.textAlign='center'; ctx.font=Math.max(13,width*.025)+'px system-ui';
    ctx.fillText('Add a room or an element to see it in 3D.', width/2,height/2);
    return;
  }
  const indices=new Map(pickIds.map((id,i)=>[id,i]));
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  function project(x,y,z) {
    const forward=x*sin+y*cos;
    const u=x*cos-y*sin, v=forward*rise-z*slope;
    minX=Math.min(minX,u);maxX=Math.max(maxX,u);
    minY=Math.min(minY,v);maxY=Math.max(maxY,v);
    return [u,v,forward*slope+z*rise];
  }
  const shapes=boxes.map(b=>{
    const vertices=[];
    for(const dz of [0,b.h]) for(const dy of [0,b.d]) for(const dx of [0,b.w])
      vertices.push(project(b.x+dx,b.y+dy,b.z+dz));
    return {b,vertices};
  });
  const zoom=.89*Math.min(width/Math.max(1,maxX-minX),height/Math.max(1,maxY-minY));
  const ox=(width-(maxX+minX)*zoom)/2, oy=(height-(maxY+minY)*zoom)/2;
  const frame=ctx.createImageData(width,height);
  const pixels=new Uint32Array(frame.data.buffer);
  const depth=new Float32Array(width*height).fill(-Infinity);
  // Orthographic projection gives each face a linear depth across the screen.
  function triangle(a,b,c,color,id) {
    const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if (Math.abs(den)<.001) return;
    const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
    const right=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
    const bottom=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
      const dx=x+.5-c[0],dy=y+.5-c[1];
      const u=((b[1]-c[1])*dx+(c[0]-b[0])*dy)/den;
      const v=((c[1]-a[1])*dx+(a[0]-c[0])*dy)/den;
      if(u<0 || v<0 || u+v>1) continue;
      const z=c[2]+u*(a[2]-c[2])+v*(b[2]-c[2]), index=y*width+x;
      if(z<depth[index]) continue;
      depth[index]=z; pixels[index]=color; pickBuffer[index]=id;
    }
  }
  for(const {b,vertices} of shapes) {
    for(const p of vertices) {p[0]=p[0]*zoom+ox;p[1]=p[1]*zoom+oy;}
    const tint=parseInt((b.id===selected?'#ab99ce':b.color).slice(1),16);
    function face(order,shade) {
      const red=Math.round((tint>>16)*shade),green=Math.round(((tint>>8)&255)*shade),blue=Math.round((tint&255)*shade);
      const color=(255<<24)|(blue<<16)|(green<<8)|red;
      const [a,c,d,e]=order.map(i=>vertices[i]), id=indices.get(b.id);
      triangle(a,c,d,color,id); triangle(a,d,e,color,id);
    }
    face(sin>=0?[1,3,7,5]:[0,2,6,4],.76);
    face(cos>=0?[2,3,7,6]:[0,1,5,4],.88);
    face([4,5,7,6],1);
  }
  ctx.putImageData(frame,0,0);
}
modelCanvas.onclick=event=>{
  const rect=modelCanvas.getBoundingClientRect();
  const x=Math.floor((event.clientX-rect.left)*modelCanvas.width/rect.width);
  const y=Math.floor((event.clientY-rect.top)*modelCanvas.height/rect.height);
  selected=pickIds[pickBuffer[y*modelCanvas.width+x]] || null;
  render();
};
window.addEventListener('resize',()=>{if(view==='model' && !$('edit').classList.contains('hidden')) drawModel();});
