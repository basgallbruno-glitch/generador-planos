// Build reproducible: ensambla el motor (bundle.js) + la capa de dibujo (draw.js)
// y genera ../index.html (versión standalone, con descarga directa de PDF).
//   uso:  node src/build.cjs       (o desde src/: node build.cjs)
const fs = require('fs');
const path = require('path');
const D = __dirname;
const _full = fs.readFileSync(path.join(D, 'bundle.js'), 'utf8');
const _eng = _full.slice(0, _full.indexOf('function generarSVG'));   // descarta el SVG viejo sin uso
const _draw = fs.readFileSync(path.join(D, 'draw.js'), 'utf8').replace(/if \(typeof module[\s\S]*$/, '');
const bundle = _eng + '\n\n' + _draw;
const logoB64 = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(D, 'logo.jpg')).toString('base64');

const mkHtml = (DL) => `<title>Generador de planos - Carpintería metálica</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/svg2pdf.js/2.2.1/svg2pdf.umd.min.js"></script>
<style>
/* Layout: panel de control fijo a la izquierda (abajo en móvil) + hoja de dibujo. */
:root{
  --bg:#f3f5f8; --fg:#13213a; --panel:#ffffff; --border:#d6deea; --muted:#5b6b82; --accent:#0a3f85;
  /* paleta del dibujo (claro = papel) */
  --dw-paper:#ffffff; --dw-line:#13213a; --dw-text:#13213a; --dw-accent:#0a3f85; --dw-hatch:#eef4fb; --dw-muted:#5b6b82;
}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){
  --bg:#0a1726; --fg:#dbe9fb; --panel:#102138; --border:#24405f; --muted:#8aa6c4; --accent:#6fb7ec;
  --dw-paper:#0e2038; --dw-line:#a9cdf0; --dw-text:#dbe9fb; --dw-accent:#6fb7ec; --dw-hatch:#16314f; --dw-muted:#8aa6c4;
  color-scheme:dark;
}}
:root[data-theme="dark"]{
  --bg:#0a1726; --fg:#dbe9fb; --panel:#102138; --border:#24405f; --muted:#8aa6c4; --accent:#6fb7ec;
  --dw-paper:#0e2038; --dw-line:#a9cdf0; --dw-text:#dbe9fb; --dw-accent:#6fb7ec; --dw-hatch:#16314f; --dw-muted:#8aa6c4;
  color-scheme:dark;
}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--fg);font-family:'IBM Plex Sans',system-ui,sans-serif;margin:0}
.wrap{display:flex;gap:20px;align-items:flex-start;padding-block:20px;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.panel{flex:0 0 460px;position:sticky;top:env(safe-area-inset-top,0px);display:flex;flex-direction:column;gap:18px}
.phead{position:sticky;top:0;z-index:10;background:var(--bg);padding:8px 0 10px;display:flex;flex-direction:column;gap:10px}
.sheet{flex:1 1 auto;min-width:0}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;align-items:stretch}
.grid2 .wide{grid-column:1/-1}
.grid2 .field{margin-bottom:12px}
.grid2 .field>input,.grid2 .field>select,.grid2 .field>.seg{margin-top:auto}
.tramos{display:flex;flex-direction:column;gap:6px}
.tr-row{display:flex;align-items:center;gap:8px}
.tr-n{flex:none;width:20px;text-align:right;font:600 12px var(--mono,monospace);color:var(--muted)}
.tr-largo{flex:1 1 auto;min-width:0}
.tr-giro{flex:0 0 96px}
.tr-first{flex:0 0 96px;font-size:12px;color:var(--muted);text-align:center}
.tr-del{flex:none;width:30px;padding:0;background:transparent;border:1px solid var(--border);color:var(--muted);border-radius:8px;cursor:pointer;font-size:16px;line-height:1}
.tr-del:hover{color:#e5484d;border-color:#e5484d}
.tr-add{margin-top:8px;background:transparent;border:1px dashed var(--border);color:var(--fg);padding:8px;border-radius:8px;cursor:pointer;font-size:13px}
.tr-add:hover{border-color:var(--accent);color:var(--accent)}
.cvwrap{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.cvstick{position:sticky;top:var(--stick-top,100px);z-index:5;background:var(--bg);display:flex;flex-direction:column;gap:8px;padding-bottom:8px}
.cvbox{border:1px solid var(--border);border-radius:10px;background:var(--panel,var(--bg));color:var(--muted);overflow:hidden}
.cvbox svg{display:block;width:100%;height:240px}
.cvadd{display:flex;gap:8px}
.cvadd button{flex:1;background:transparent;border:1px dashed var(--border);color:var(--fg);padding:9px;border-radius:8px;cursor:pointer;font-size:13px}
.cvadd button:hover{border-color:var(--accent);color:var(--accent)}
.tr-ang{flex:0 0 58px}
.tr-dir{flex:0 0 92px;display:flex;gap:3px}
.tr-dir button{flex:1;padding:5px 0;font-size:11px;border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;border-radius:6px}
.tr-dir button[aria-pressed="true"]{border-color:var(--accent);color:var(--accent);background:rgba(10,63,133,.08)}
h1{font-size:20px;margin:0 0 2px;font-weight:700;letter-spacing:-.01em}
.sub{color:var(--muted);font-size:13px;margin:0}
.card{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:16px}
.field{display:flex;flex-direction:column;gap:5px;margin-bottom:12px}
.field:last-child{margin-bottom:0}
label{font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.hint{font-size:12px;font-weight:400;color:var(--muted);text-transform:none;letter-spacing:0;line-height:1.35;margin-top:-1px;opacity:.85}
input,select,textarea{font:inherit;font-size:15px;padding:9px 11px;border:1px solid var(--border);border-radius:8px;
  background:var(--bg);color:var(--fg)}
textarea{resize:vertical;min-height:72px;line-height:1.4}
input:focus,select:focus,textarea:focus{outline:2px solid var(--accent);outline-offset:1px}
.seg{display:flex;gap:6px}
.seg button{flex:1;font:inherit;font-size:14px;font-weight:600;padding:9px;border:1px solid var(--border);
  border-radius:8px;background:var(--bg);color:var(--fg);cursor:pointer}
.seg button[aria-pressed="true"]{background:var(--accent);color:#fff;border-color:var(--accent)}
.warn{font-size:13px;color:#b45309;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:10px;line-height:1.4}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .warn{color:#fcd34d;background:#3a2c08;border-color:#6b5210}}
:root[data-theme="dark"] .warn{color:#fcd34d;background:#3a2c08;border-color:#6b5210}
.draw{display:flex;flex-direction:column;gap:16px;padding:4px}
.page{background:#fff;border:1px solid var(--border);border-radius:6px;box-shadow:0 1px 6px rgba(0,0,0,.12);overflow:hidden}
.page svg{display:block;width:100%;height:auto}
table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--border)}
th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
td.n{text-align:right;font-family:'IBM Plex Mono',monospace}
.note{font-size:12px;color:var(--muted);line-height:1.5}
.note b{color:var(--fg);font-weight:600}
.pdfbtn{width:100%;margin-top:4px;font:inherit;font-size:14px;font-weight:600;padding:11px;border:none;border-radius:8px;background:var(--accent);color:#fff;cursor:pointer}
.pdfbtn:disabled{opacity:.5;cursor:default}
.themebtn{font:inherit;font-size:13px;padding:7px 11px;border:1px solid var(--border);border-radius:8px;
  background:var(--bg);color:var(--fg);cursor:pointer}
@media (max-width:760px){.wrap{flex-direction:column}.panel{position:static;flex-basis:auto;width:100%}}
@media (min-width:761px){
  html,body{height:100%;overflow:hidden}
  .wrap{height:100vh;align-items:stretch;overflow:hidden;padding-block:0;gap:16px}
  .panel{position:static;height:100%;overflow-y:auto;overscroll-behavior:contain;padding:0 6px 24px 0}
  .sheet{height:100%;overflow-y:auto;overscroll-behavior:contain;padding:20px 0 24px}
}
#printarea{display:none}
@media print{
  html,body{background:#fff;margin:0;padding:0}
  body>*{display:none !important}
  #printarea{display:block !important}
  #printarea svg{width:210mm;height:297mm;display:block}
  @page{size:A4 portrait;margin:0}
}
</style>

<div class="wrap">
  <div class="panel">
    <div class="phead">
      <div>
        <h1>Generador de planos</h1>
        <p class="sub">Roque Mocciola · fuera de escala, cotas en mm</p>
      </div>
      <button id="pdf" class="pdfbtn">Imprimir / Guardar PDF (A4)</button>
    </div>
    <div class="card">
      <div class="field"><label for="tipo">Tipo de plano</label><select id="tipo"></select></div>
      <div id="campos" class="grid2"></div>
    </div>
    <div class="card">
      <div style="font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:10px">Rótulo (editable)</div>
      <div class="grid2">
        <div class="field"><label for="rPlano">Plano</label><input id="rPlano" type="text" value=""></div>
        <div class="field"><label for="rObra">Obra</label><input id="rObra" type="text" value=""></div>
        <div class="field"><label for="rOt">OT</label><input id="rOt" type="text" value=""></div>
        <div class="field"><label for="rFecha">Fecha</label><input id="rFecha" type="text" value="" placeholder="dd-mm-aaaa"></div>
      </div>
    </div>
    <div class="card">
      <div style="font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:10px">Accesorios</div>
      <div class="field"><label for="herrajes">Uno por línea (ej.: <em>3 Bisagras reforzadas</em>)</label><textarea id="herrajes" rows="5" placeholder="1 Cerradura de seguridad&#10;3 Bisagras reforzadas&#10;1 Juego de manijas"></textarea></div>
    </div>
    <div id="warn" class="warn" hidden></div>
    <button id="theme" class="themebtn">Cambiar tema</button>
  </div>
  <div class="sheet"><div class="draw" id="draw"></div></div>
</div>
<div id="printarea"></div>

<script>
const LOGO=${JSON.stringify(logoB64)};
${bundle}

function palette(){
  // el plano va siempre sobre fondo blanco (no sigue el modo oscuro); letras en navy, un poco más azules
  return {paper:'#ffffff',line:'#13213a',thin:'#13213a',text:'#16305e',accent:'#0a3f85',
    hatch:'#eef4fb',muted:'#5b6b82',dim:'#5b6b82',card:'none',head:'#eef4fb'};
}
const val=id=>document.getElementById(id).value;
const escH=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const TIPOMAP={}; TIPOS.forEach(t=>TIPOMAP[t.id]=t);
let tipoId=TIPOS[0].id;
const segState={};
const tramosState={};
const GIRO_LBL={'izq':'↶ izq','der':'der ↷'};

// Dibuja el perfil en vivo dentro del canvas SVG (reusa turtlePts del motor incluido).
function drawCanvas(id){
  const box=document.getElementById('cv_'+id); if(!box) return;
  const arr=tramosState[id]||[];
  const W=Math.max(220,box.clientWidth||320), H=240, M=44;
  const real=arr.filter(t=>+t.largo>0);
  if(real.length===0){ box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'"><text x="'+(W/2)+'" y="'+(H/2)+'" text-anchor="middle" fill="currentColor" opacity=".6" font-size="13">Agregá el primer tramo abajo ↓</text></svg>'; return; }
  const segs=arr.map(t=>Math.max(0,+t.largo||0));
  const turns=[],angs=[];
  for(let i=1;i<arr.length;i++){ turns.push(arr[i].giro==='der'?'R':'L'); angs.push(+arr[i].angulo||90); }
  const pts=turtlePts(segs,turns,[1,0],angs);
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const bw=(maxX-minX)||1,bh=(maxY-minY)||1;
  const k=Math.min((W-2*M)/bw,(H-2*M)/bh);
  const bx=(W-bw*k)/2-minX*k, by=(H-bh*k)/2-minY*k;
  const S=pts.map(p=>({x:p.x*k+bx,y:p.y*k+by}));
  let g='<svg viewBox="0 0 '+W+' '+H+'">';
  g+='<path d="'+S.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ')+'" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
  S.forEach((p,i)=>{ g+='<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="'+(i===0?4:2.6)+'" fill="var(--accent)"/>'; });
  for(let i=0;i<segs.length;i++){ if(!(segs[i]>0))continue; const a=S[i],b=S[i+1];
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dx=b.x-a.x,dy=b.y-a.y,dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl;
    g+='<text x="'+(mx+nx*13).toFixed(1)+'" y="'+(my+ny*13+4).toFixed(1)+'" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">'+segs[i]+'</text>';
    if(i>=1 && (+angs[i-1])!==90){ g+='<text x="'+a.x.toFixed(1)+'" y="'+(a.y-7).toFixed(1)+'" text-anchor="middle" font-size="10" fill="var(--accent)">'+angs[i-1]+'°</text>'; }
  }
  // flechas en la punta para agregar el próximo tramo (izq/der)
  const tip=S[S.length-1]; let hx=1,hy=0;
  if(S.length>=2){ const q=S[S.length-2]; hx=tip.x-q.x; hy=tip.y-q.y; const hl=Math.hypot(hx,hy)||1; hx/=hl; hy/=hl; }
  [['izq',-1],['der',1]].forEach(([dir,sgn])=>{
    let ax,ay; if(sgn>0){ ax=-hy; ay=hx; } else { ax=hy; ay=-hx; }   // der=+90, izq=-90 (como el turtle)
    const L=32,ex=tip.x+ax*L,ey=tip.y+ay*L;
    g+='<g class="cvarrow" data-id="'+id+'" data-dir="'+dir+'" style="cursor:pointer">';
    g+='<line x1="'+tip.x.toFixed(1)+'" y1="'+tip.y.toFixed(1)+'" x2="'+ex.toFixed(1)+'" y2="'+ey.toFixed(1)+'" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" opacity=".8"/>';
    g+='<circle cx="'+ex.toFixed(1)+'" cy="'+ey.toFixed(1)+'" r="12" fill="var(--accent)"/>';
    g+='<text x="'+ex.toFixed(1)+'" y="'+(ey+4.5).toFixed(1)+'" text-anchor="middle" font-size="14" fill="#fff" font-weight="700">'+(dir==='izq'?'↰':'↱')+'</text>';
    g+='</g>';
  });
  g+='</svg>'; box.innerHTML=g;
}

function tramosRows(id){
  return tramosState[id].map((r,i)=>
    '<div class="tr-row" data-i="'+i+'"><span class="tr-n">'+(i+1)+'</span>'+
    '<input type="number" class="tr-largo" data-id="'+id+'" data-i="'+i+'" value="'+(r.largo||'')+'" step="1" min="0" placeholder="mm">'+
    (i===0 ? '<span class="tr-first">inicio</span>'
      : '<span class="tr-dir" data-id="'+id+'" data-i="'+i+'">'+['izq','der'].map(gg=>'<button type="button" data-g="'+gg+'" aria-pressed="'+(gg===r.giro)+'">'+GIRO_LBL[gg]+'</button>').join('')+'</span>'+
        '<input type="number" class="tr-ang" data-id="'+id+'" data-i="'+i+'" value="'+(r.angulo||90)+'" step="5" min="1" max="179" title="ángulo del pliegue (°)">')+
    '<button type="button" class="tr-del" data-id="'+id+'" data-i="'+i+'" title="quitar">×</button></div>'
  ).join('');
}
function tipoActual(){ return TIPOMAP[tipoId]; }

function renderCampos(){
  const t=tipoActual();
  Object.keys(segState).forEach(k=>delete segState[k]);
  let h='';
  t.campos.forEach(c=>{
    const hint=c.help?'<small class="hint">'+escH(c.help)+'</small>':'';
    if(c.type==='number'){
      h+='<div class="field" id="fld_'+c.id+'"><label for="f_'+c.id+'">'+escH(c.label)+'</label>'+hint+'<input id="f_'+c.id+'" type="number" value="'+c.value+'" step="'+(c.step||1)+'"'+(c.min!=null?' min="'+c.min+'"':'')+(c.max!=null?' max="'+c.max+'"':'')+'></div>';
    } else if(c.type==='select'){
      h+='<div class="field" id="fld_'+c.id+'"><label for="f_'+c.id+'">'+escH(c.label)+'</label>'+hint+'<select id="f_'+c.id+'">'+c.options.map(o=>'<option value="'+o[0]+'"'+(o[0]===c.value?' selected':'')+'>'+escH(o[1])+'</option>').join('')+'</select></div>';
    } else if(c.type==='seg'){
      segState[c.id]=c.value;
      h+='<div class="field wide" id="fld_'+c.id+'"><label>'+escH(c.label)+'</label>'+hint+'<div class="seg" data-seg="'+c.id+'">'+c.options.map(o=>'<button type="button" data-val="'+o[0]+'" aria-pressed="'+(o[0]===c.value)+'">'+escH(o[1])+'</button>').join('')+'</div></div>';
    } else if(c.type==='check'){
      h+='<div class="field wide" id="fld_'+c.id+'"><div style="display:flex;align-items:center;gap:8px"><input id="f_'+c.id+'" type="checkbox"'+(c.value?' checked':'')+' style="width:auto;flex:none"><label for="f_'+c.id+'" style="text-transform:none;font-size:13px;color:var(--fg)">'+escH(c.label)+'</label></div>'+hint+'</div>';
    } else if(c.type==='text'){
      h+='<div class="field wide" id="fld_'+c.id+'"><label for="f_'+c.id+'">'+escH(c.label)+'</label>'+hint+'<input id="f_'+c.id+'" type="text" value="'+escH(c.value||'')+'"></div>';
    } else if(c.type==='tramos'){
      tramosState[c.id]=(c.value||[]).map(r=>({largo:r[0],giro:r[1]||'izq',angulo:r[2]||90}));
      h+='<div class="field wide" id="fld_'+c.id+'"><label>'+escH(c.label)+'</label>'+hint+
         '<div class="cvwrap"><div class="cvstick"><div class="cvbox" id="cv_'+c.id+'"></div>'+
         '<div class="cvadd"><button type="button" class="tr-add2" data-id="'+c.id+'" data-g="izq">↰ Doblar izq.</button><button type="button" class="tr-add2" data-id="'+c.id+'" data-g="der">Doblar der. ↱</button><button type="button" class="tr-flip" data-id="'+c.id+'" title="Espeja el dibujo: cambia todos los dobleces izq ↔ der. Las medidas y el desarrollo no cambian.">⇆ Dar vuelta</button></div></div>'+
         '<div class="tramos" id="tramos_'+c.id+'">'+tramosRows(c.id)+'</div></div></div>';
    }
  });
  document.getElementById('campos').innerHTML=h;
  const ph=document.querySelector('.phead'); if(ph) document.documentElement.style.setProperty('--stick-top',(ph.offsetHeight-8)+'px');
  t.campos.forEach(c=>{
    if(c.type==='seg'){
      const btns=document.querySelectorAll('[data-seg="'+c.id+'"] button');
      btns.forEach(b=>b.addEventListener('click',()=>{
        segState[c.id]=b.getAttribute('data-val');
        btns.forEach(x=>x.setAttribute('aria-pressed', x===b));
        dibujar();
      }));
    } else if(c.type==='tramos'){
      const cont=document.getElementById('tramos_'+c.id);
      const addTramo=(g)=>{ const a=tramosState[c.id]; a.push({largo:(a.length?30:40),giro:g||'izq',angulo:90});
        cont.innerHTML=tramosRows(c.id); drawCanvas(c.id); dibujar();
        const inp=cont.querySelector('.tr-largo[data-i="'+(a.length-1)+'"]'); if(inp){inp.focus();inp.select();} };
      cont.addEventListener('input',e=>{ const el=e.target,i=+el.dataset.i;
        if(el.classList.contains('tr-largo')){ tramosState[c.id][i].largo=+el.value; drawCanvas(c.id); dibujar(); }
        else if(el.classList.contains('tr-ang')){ tramosState[c.id][i].angulo=+el.value; drawCanvas(c.id); dibujar(); } });
      cont.addEventListener('click',e=>{
        const del=e.target.closest('.tr-del'); if(del){ tramosState[c.id].splice(+del.dataset.i,1); cont.innerHTML=tramosRows(c.id); drawCanvas(c.id); dibujar(); return; }
        const db=e.target.closest('.tr-dir button'); if(db){ tramosState[c.id][+db.parentNode.dataset.i].giro=db.dataset.g; cont.innerHTML=tramosRows(c.id); drawCanvas(c.id); dibujar(); } });
      document.querySelectorAll('.tr-add2[data-id="'+c.id+'"]').forEach(b=>b.addEventListener('click',()=>addTramo(b.dataset.g)));
      // Dar vuelta (espejo): invierte todos los dobleces izq <-> der. Mismas medidas y mismo desarrollo.
      document.querySelectorAll('.tr-flip[data-id="'+c.id+'"]').forEach(b=>b.addEventListener('click',()=>{
        tramosState[c.id].forEach((t,i)=>{ if(i>0) t.giro=(t.giro==='der'?'izq':'der'); });
        cont.innerHTML=tramosRows(c.id); drawCanvas(c.id); dibujar(); }));
      document.getElementById('cv_'+c.id).addEventListener('click',e=>{ const ar=e.target.closest('.cvarrow'); if(ar) addTramo(ar.dataset.dir); });
      drawCanvas(c.id);
    } else {
      document.getElementById('f_'+c.id).addEventListener((c.type==='select'||c.type==='check')?'change':'input', dibujar);
    }
  });
}

function getParams(){
  const t=tipoActual(), p={};
  t.campos.forEach(c=>{
    let v;
    if(c.type==='seg') v=segState[c.id];
    else if(c.type==='check') v=document.getElementById('f_'+c.id).checked;
    else if(c.type==='tramos') v=(tramosState[c.id]||[]).map(r=>({largo:+r.largo,giro:r.giro,angulo:+r.angulo||90}));
    else v=document.getElementById('f_'+c.id).value;
    if(c.type==='number') v=+v;
    p[c.id]=v;
  });
  if('muro' in p) p.espesorMuro=p.muro;
  if('mano' in p) p.drawMano=p.mano;
  if('piso' in p) p.pisoTerminado=(p.piso==='term');
  if('chapa' in p && /^\\d+$/.test(p.chapa)) p.chapa=+p.chapa;   // solo calibres numéricos; materiales (antidesl/inox) quedan string
  p.rotulo={ plano:val('rPlano'), obra:val('rObra'), ot:val('rOt'), fecha:val('rFecha') };
  p.herrajes=(val('herrajes')||'').split('\\n').map(s=>s.trim()).filter(Boolean);
  return p;
}
function validarGen(p){
  if(p.tramos) return (p.tramos.filter(t=>t.largo>0).length>=2)?'':'Agregá al menos 2 tramos.';
  if(p.tramosAncho) return (p.tramosAncho.filter(t=>t.largo>0).length>=2 && (p.tramosLargo||[]).filter(t=>t.largo>0).length>=2)?'':'Cargá al menos 2 tramos en cada sección (ancho y largo).';
  if(!(p.W>0)||!(p.H>0)) return 'Completá ancho y alto.';
  // chequeos específicos de puertas/marco (tienen espesor de muro); el gabinete los omite
  if(p.espesorMuro!=null){
    if(p.W-60<=0) return 'El ancho es menor que el marco: no hay luz de paso.';
    const t3=p.tipoHoja==='madera'?31:35, t7=p.espesorMuro-t3-15;
    if(t7<=0) return 'El muro es muy chico para este marco (tramo 7 ≤ 0).';
    const msgs=[];
    if(p.W<700||p.W>1200) msgs.push('ancho fuera del rango piloto (700–1200)');
    if(p.H<1900||p.H>2400) msgs.push('alto fuera del rango piloto (1900–2400)');
    return msgs.length? 'Verificar: '+msgs.join('; ')+'. Se genera igual.' : '';
  }
  return '';
}
function dibujar(){
  const t=tipoActual(), p=getParams();
  t.campos.forEach(c=>{ if(c.cond){ const el=document.getElementById('fld_'+c.id); if(el) el.style.display=c.cond(p)?'':'none'; } });
  const w=document.getElementById('warn'), msg=validarGen(p);
  w.hidden=!msg; w.textContent=msg;
  if(t.listo){ if(!t.listo(p)) return; }
  else if(!(p.W>0)||!(p.H>0)||p.W-60<=0) return;
  let pags;
  try{ pags=t.generar(p,palette(),LOGO); }
  catch(e){ console.error(e); return; }
  document.getElementById('draw').innerHTML=pags.map(s=>'<div class="page">'+s+'</div>').join('');
}
// PDF: frente/lateral a 1:ESCALA. Paleta clara fija (papel). Funciona en deployment real;
// dentro del sandbox del artifact la descarga puede quedar bloqueada.
const PDFPAL={paper:'#ffffff',line:'#13213a',thin:'#13213a',text:'#13213a',accent:'#0a3f85',hatch:'#eef4fb',muted:'#5b6b82',dim:'#5b6b82',card:'none',head:'#eef4fb'};
var FONTLINK='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">';
function planoHTML(p,nombre){
  var svg=tipoActual().generar(p,PDFPAL,LOGO).map(function(s){return '<div class="pg">'+s+'</div>';}).join('');
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">'+FONTLINK+
    '<title>'+nombre+'</title><style>@page{size:A4 portrait;margin:0}'+
    'html,body{margin:0;padding:0;background:#525659}'+
    '.pg{break-after:page;page-break-after:always}.pg:last-child{break-after:auto;page-break-after:auto}'+
    'svg{width:210mm;height:297mm;display:block;margin:0 auto;background:#fff;box-shadow:0 2px 16px rgba(0,0,0,.4)}'+
    '.bar{position:fixed;top:10px;right:12px}'+
    '.bar button{font:600 14px system-ui,sans-serif;padding:10px 16px;background:#0a3f85;color:#fff;border:none;border-radius:8px;cursor:pointer}'+
    '@media print{.bar{display:none}html,body{background:#fff}svg{box-shadow:none;margin:0}}</style></head>'+
    '<body><div class="bar"><button onclick="window.print()">Imprimir / Guardar PDF</button></div>'+svg+'</body></html>';
}
async function construirPDF(p){
  var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
  var pags=tipoActual().generar(p,PDFPAL,LOGO);
  for(var i=0;i<pags.length;i++){
    if(i>0) doc.addPage('a4','portrait');
    var el=new DOMParser().parseFromString(pags[i],'image/svg+xml').documentElement;
    document.body.appendChild(el); el.style.position='fixed'; el.style.left='-99999px';
    await doc.svg(el,{x:0,y:0,width:210,height:297}); el.remove();
  }
  return doc;
}
${DL}
document.getElementById('pdf').addEventListener('click',descargarPDF);
// selector de tipo
(function(){ const s=document.getElementById('tipo');
  s.innerHTML=TIPOS.map(t=>'<option value="'+t.id+'">'+escH(t.nombre)+'</option>').join('');
  s.value=tipoId;
  s.addEventListener('change',()=>{ tipoId=s.value; renderCampos(); dibujar(); });
})();
['rPlano','rObra','rOt','rFecha','herrajes'].forEach(id=>document.getElementById(id).addEventListener('input',dibujar));
document.getElementById('theme').addEventListener('click',()=>{
  const cur=document.documentElement.getAttribute('data-theme');
  const next=cur==='dark'?'light':(cur==='light'?'dark':(matchMedia('(prefers-color-scheme:dark)').matches?'light':'dark'));
  document.documentElement.setAttribute('data-theme',next);dibujar();
});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',dibujar);
renderCampos();
dibujar();
</script>`;

// --- Variante de descarga para el ARTEFACTO (capability "downloads") ---
const DL_ARTIFACT = `
async function descargarPDF(){
  var btn=document.getElementById('pdf'); var prev=btn.textContent;
  var p=getParams(); var nombre='plano-'+((p.rotulo.ot||'puerta').replace(/[^\\w-]+/g,'_'));
  var dl=null; try{ if(window.claude&&window.claude.use) dl=await window.claude.use('downloads'); }catch(e){}
  if(dl && window.jspdf && window.jspdf.jsPDF){
    btn.disabled=true; btn.textContent='Generando…';
    try{ var doc=await construirPDF(p);
      await dl.save({filename:nombre+'.pdf', data:doc.output('arraybuffer')});
      btn.textContent=prev; btn.disabled=false; return;
    }catch(e){ btn.disabled=false; btn.textContent=prev; if(e&&e.code==='declined') return; console.error(e); }
  }
  if(dl){ try{ await dl.save({filename:nombre+'.html', data:planoHTML(p,nombre)}); return; }
    catch(e){ if(e&&e.code==='declined') return; console.error(e); } }
  var w=window.open('','_blank');
  if(w&&w.document){ w.document.open(); w.document.write(planoHTML(p,nombre)); w.document.close(); return; }
  btn.textContent='No se pudo generar (permití ventanas)';
}`;

// --- Variante de descarga STANDALONE (página normal: descarga directa) ---
const DL_STANDALONE = `
async function descargarPDF(){
  var btn=document.getElementById('pdf'); var prev=btn.textContent;
  var p=getParams(); var nombre='plano-'+((p.rotulo.ot||'puerta').replace(/[^\\w-]+/g,'_'));
  if(window.jspdf && window.jspdf.jsPDF){
    btn.disabled=true; btn.textContent='Generando…';
    try{ var doc=await construirPDF(p); doc.save(nombre+'.pdf');
      btn.textContent=prev; btn.disabled=false; return;
    }catch(e){ btn.disabled=false; btn.textContent=prev; console.error(e); }
  }
  var w=window.open('','_blank');  // respaldo: imprimir desde pestaña
  if(w&&w.document){ w.document.open(); w.document.write(planoHTML(p,nombre)); w.document.close(); return; }
  btn.textContent='No se pudo generar (permití ventanas)';
}`;

const standalone = mkHtml(DL_STANDALONE);
const out = path.join(D, '..', 'index.html');
fs.writeFileSync(out, standalone);
console.log('index.html', (standalone.length / 1024).toFixed(0) + 'KB', '->', out);
