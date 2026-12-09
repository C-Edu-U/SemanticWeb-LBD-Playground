"use strict";

// Orthographic projection of the same schematic room bounds used by the plan.
function createCutaway(canvas, layouts, onSelect, makeMarker, showCaption) {
  const ctx = canvas.getContext("2d");
  const stage = canvas.parentElement;
  const layer = stage.querySelector("#cutaway-walls");
  const markers = new Map();
  let markerFloor, hovered;
  let yaw, pitch, zoom, drag, frame;
  let selection = "site";
  let highlightedRooms = [];
  let showObservation = false;
  let floor = "level1";
  let sofa = [34, 42];
  let painted = [];
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

  function reset() {
    yaw = -0.45;
    pitch = 0.75;
    zoom = 1;
    schedule();
  }

  function draw() {
    frame = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scale = Math.min(width / 138, height / 110) * zoom;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const up = Math.sin(pitch), forward = Math.cos(pitch);
    function project(x, z, elevation) {
      const dx = x - 50, dz = (z - 50) * .62;
      const near = dx * sin + dz * cos;
      return [width / 2 + (dx * cos - dz * sin) * scale,
        height / 2 + (near * up - elevation * forward) * scale,
        near * forward + elevation * up];
    }

    const surfaces = [];
    function box(key, x, z, w, d, base, tall, colors, layer) {
      const corners = [[x,z], [x+w,z], [x+w,z+d], [x,z+d]];
      const top = corners.map(([a,b]) => project(a,b,base+tall));
      const bottom = corners.map(([a,b]) => project(a,b,base));
      function face(points, fill) {
        const path = new Path2D();
        points.forEach(([a,b], i) => i ? path.lineTo(a,b) : path.moveTo(a,b));
        path.closePath();
        const depth = points.reduce((sum,p) => sum+p[2],0) / points.length;
        surfaces.push({key, path, fill, layer, depth});
      }
      for (let i=0; i<4; i++) {
        const j = (i+1)%4;
        if (bottom[i][2]+bottom[j][2] >= bottom[(i+2)%4][2]+bottom[(i+3)%4][2])
          face([bottom[i],bottom[j],top[j],top[i]], colors[1]);
      }
      face(top, colors[0]);
    }

    box("site",-5,-7,110,114,-3,1,selection==="site"?["#c2d7ac","#95aa85"]:["#d2ddc7","#a2b398"],0);
    box("building",-1,-1,102,102,-2,2,selection==="building"?["#a6c390","#638569"]:["#cad3c0","#728371"],1);
    const layout = layouts[floor];
    if (markerFloor !== floor) {
      markerFloor = floor;
      hovered = null;
      markers.clear();
      layer.replaceChildren();
      const keys = layout.walls.map(([key]) => key);
      if (layout.camera) keys.push(layout.camera.key);
      for (const key of keys) {
        const button = makeMarker(key);
        button.onfocus = () => { showCaption(key); schedule(); };
        button.onblur = () => { showCaption(hovered); schedule(); };
        button.onclick = event => { if (event.detail === 0) onSelect(key); };
        layer.append(button);
        markers.set(key, {button});
      }
    }
    for (const [key,[x,z,w,d],fixtures] of layout.rooms) {
      const selected = key === selection || selection === floor;
      const floorColor = highlightedRooms.includes(key) ? "#ebc49d" : selected ? "#b2d39d" : "#f2efe2";
      box(key,x,z,w,d,0,.25,[floorColor,"#829482"],2);
      for (const [kind,fx,fz,fw,fd] of fixtures) {
        const a=x+w*fx/100, b=z+d*fz/100, c=w*fw/100, e=d*fd/100;
        if (kind === "steps") {
          for (let i=0;i<7;i++) box(key,a+c*i/7,b,c/7,e,.25,1+i*.55,["#d6ddcb","#99a991"],3);
        } else if (kind === "bed") {
          box(key,a,b,c,e,.25,2.8,["#dce4d3","#9da995"],3);
          box(key,a+c*.12,b+e*.06,c*.76,e*.20,3.05,.6,["#f5f2e5","#c9cbbc"],3);
        } else if (["counter","fixture","rug"].includes(kind)) {
          box(key,a,b,c,e,.25,kind==="rug"?.12:3.4,["#e1e3d3","#afbaa5"],kind==="rug"?2.5:3);
        }
      }
    }
    function positionMarker(key, worldPosition) {
      const marker = markers.get(key);
      const pointed = !drag?.moved && (hovered === key || marker.button.matches(":focus-visible"));
      const linked = highlightedRooms.includes(key);
      const [px,py] = project(...worldPosition);
      marker.x = px;
      marker.y = py;
      marker.button.style.left = px + "px";
      marker.button.style.top = py + "px";
      marker.button.hidden = px < 0 || py < 0 || px > width || py > height;
      marker.button.classList.toggle("pointed", pointed);
      marker.button.classList.toggle("preview-source", linked);
      marker.button.setAttribute("aria-pressed", String(selection === key));
      return pointed;
    }
    if (layout.camera) positionMarker(layout.camera.key, layout.camera.position);
    for (const [key,x,z,endX,endZ] of layout.walls) {
      const pointed = positionMarker(key, [(x+endX)/2,(z+endZ)/2,3.25]);
      const colors = highlightedRooms.includes(key) ? ["#ebad76","#995c35"] : pointed || selection === key
        ? ["#9bca87","#456949"] : ["#a5b39e","#7b907d"];
      box(key,x-.5,z-.5,endX-x+1,endZ-z+1,.25,3,colors,3);
    }
    if (floor === "level1") {
      const [sx,sz] = sofa;
      const fabric = selection==="sofa"?["#e5a66d","#af754c"]:["#e8be94","#bd8963"];
      box("sofa",sx-5,sz-4,10,8,.4,2.5,fabric,3);
      box("sofa",sx-5,sz-4,10,1.8,2.9,2,fabric,3);
      for (const edge of [-5,3.8]) box("sofa",sx+edge,sz-2.2,1.2,6.2,2.9,1,fabric,3);
    }
    painted = surfaces.sort((a,b) => a.layer-b.layer || a.depth-b.depth);
    ctx.lineWidth = .7;
    for (const surface of painted) {
      ctx.fillStyle = surface.fill;
      ctx.fill(surface.path);
      ctx.strokeStyle = "#506951";
      ctx.stroke(surface.path);
    }
    if (layout.camera && showObservation) {
      const camera = markers.get(layout.camera.key);
      const wall = markers.get(layout.camera.feature);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#246580";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(camera.x, camera.y);
      ctx.lineTo(wall.x, wall.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  function magnify(factor) { zoom = clamp(zoom*factor,.65,2); schedule(); }
  function orbit(dx,dy) {
    yaw += dx*.01;
    pitch = clamp(pitch+dy*.008,.28,1.35);
    schedule();
  }
  function nearestMarker(x,y) {
    let nearest, distance = 13;
    for (const [key, marker] of markers) {
      const d = Math.hypot(marker.x-x, marker.y-y);
      if (!marker.button.hidden && d < distance) { nearest = key; distance = d; }
    }
    return nearest;
  }
  function pointAt(key) {
    if (hovered === key) return;
    hovered = key;
    showCaption(key);
    schedule();
  }
  stage.addEventListener("pointerleave", () => pointAt(null));
  stage.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", e => {
    if (!drag) {
      const r = canvas.getBoundingClientRect();
      pointAt(nearestMarker(e.clientX-r.left, e.clientY-r.top));
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<4) return;
    drag.moved=true;
    pointAt(null);
    orbit(dx,dy);
    drag.x=e.clientX; drag.y=e.clientY;
  });
  stage.addEventListener("pointerup", e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved) {
      const r=canvas.getBoundingClientRect();
      // Hit test in CSS pixels, frontmost visible surface first.
      ctx.save();
      ctx.resetTransform();
      const hit=painted.findLast(s => ctx.isPointInPath(s.path,e.clientX-r.left,e.clientY-r.top));
      ctx.restore();
      const key = nearestMarker(e.clientX-r.left,e.clientY-r.top) || hit?.key;
      if (key) onSelect(key);
    }
    drag=null;
  });
  stage.addEventListener("lostpointercapture", () => { drag=null; });
  stage.addEventListener("wheel", e => {
    e.preventDefault();
    pointAt(null);
    magnify(e.deltaY<0?1.1:1/1.1);
  }, {passive:false});
  stage.addEventListener("keydown", e => {
    const arrows={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
    if (Object.hasOwn(arrows,e.key)) orbit(...arrows[e.key]);
    else if (["+", "="].includes(e.key)) magnify(1.15);
    else if (e.key==="-") magnify(1/1.15);
    else if (e.key==="Home") reset();
    else return;
    e.preventDefault();
  });
  new ResizeObserver(schedule).observe(canvas);
  reset();
  return {
    reset, magnify,
    update(state, highlights) {
      floor = state.floor;
      selection = state.selected;
      highlightedRooms = highlights;
      showObservation = Boolean(state.observation);
      sofa = state.sofaPosition;
      schedule();
    }
  };
}
