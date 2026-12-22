/* عارض ومحرر PDF: تكبير بإصبعين، بحث، علامات مرجعية، تحديد نص وتمييزه، تحرير النص والصور والأشكال */
const VW={doc:null,data:null,key:'',name:'',n:0,W1:0,z:1,mode:'v',night:false,edit:false,tool:'',anns:[],imgs:{},sel:null,hist:[],redo:[],tc:{},matches:[],mi:-1,q:'',tok:0,io:null,cur:1,last:null,full:false,objs:{}};
const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const COLORS=['#000000','#ffffff','#e11d2e','#ff8a00','#ffe45c','#22c55e','#1565ff','#7c3aed','#ec4899','#6b7280'];
const FONTS=[['Cairo','Cairo, sans-serif'],['Sans','Roboto, Arial, sans-serif'],['Serif','"Times New Roman", serif'],['Mono','"Courier New", monospace']];
const vbox=()=>$('#v_pages');
const uid=()=>Math.random().toString(36).slice(2,9);
const pgEl=n=>vbox().children[n-1];

/* ---------- فتح وإغلاق ---------- */
async function viewPdf(data,name){
  closeViewer();
  const copy=data instanceof ArrayBuffer?data.slice(0):new Uint8Array(data).slice().buffer;
  VW.data=copy;VW.name=name;VW.key=name+'|'+copy.byteLength;
  const doc=await pdfOpen(data);VW.doc=doc;VW.n=doc.numPages;VW.tc={};VW.objs={};VW.matches=[];VW.q='';
  VW.anns=LS.get('an:'+VW.key)||[];VW.imgs=LS.get('im:'+VW.key)||{};VW.hist=[];VW.redo=[];VW.sel=null;VW.edit=false;VW.tool='';VW.z=1;
  $('#v_name').textContent=name;$('#viewer').hidden=false;$('#viewer').className='';
  layout();
  VW.io=new IntersectionObserver(es=>es.forEach(e=>{
    const d=e.target;
    if(!e.isIntersecting){d.querySelector('.cv').replaceChildren();d.querySelector('.tl').replaceChildren();d.dataset.on='';return}
    if(d.dataset.on&&d.dataset.z==VW.z)return;paint(d);
  }),{root:vbox(),rootMargin:'700px'});
  for(let i=1;i<=VW.n;i++){const d=document.createElement('div');d.className='pg';d.dataset.n=i;d.innerHTML='<div class="cv"></div><div class="pl"><div class="tl"></div><div class="an"></div></div>';vbox().append(d);VW.io.observe(d)}
  const last=LS.get('lp:'+VW.key);if(last>1)setTimeout(()=>goPage(Math.min(last,VW.n),true),120);
  pageInd();
}
function layout(){
  const cw=vbox().clientWidth||innerWidth;VW.W1=Math.max(200,cw-16);
  vbox().style.setProperty('--w1',VW.W1+'px');vbox().style.setProperty('--z',VW.z);
  vbox().classList.toggle('h',VW.mode=='h');vbox().classList.toggle('night',VW.night);
}
function closeViewer(){
  if(VW.full)setFull(false);
  VW.io?.disconnect();VW.doc?.destroy?.();VW.doc=VW.io=null;VW.data=null;VW.edit=false;
  $('#v_pages').replaceChildren();$('#viewer').hidden=true;$('#v_search').hidden=true;$('#v_sel').hidden=true;hideCtx();
}
$('#v_close').onclick=()=>{if(VW.edit)return exitEdit();closeViewer()};

/* ---------- رسم الصفحة ---------- */
async function paint(d){
  const n=+d.dataset.n,tok=++VW.tok;d.dataset.tok=tok;d.dataset.on=1;d.dataset.z=VW.z;
  const doc=VW.doc;if(!doc)return;
  const pg=await doc.getPage(n),vp1=pg.getViewport({scale:1}),W1=VW.W1,sc=W1/vp1.width;
  d.style.aspectRatio=vp1.width+'/'+vp1.height;d.dataset.pw=vp1.width;d.dataset.ph=vp1.height;
  const pl=d.querySelector('.pl');pl.style.width=W1+'px';pl.style.height=vp1.height*sc+'px';
  const rw=Math.min(2600,Math.round(W1*Math.max(1,VW.z)*Math.min(devicePixelRatio,2.5))),vp=pg.getViewport({scale:rw/vp1.width});
  const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  try{await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}catch(e){return}
  if(d.dataset.tok!=tok||!VW.doc)return;
  d.querySelector('.cv').replaceChildren(c);
  try{
    const tc=VW.tc[n]||(VW.tc[n]=await pg.getTextContent()),tl=d.querySelector('.tl'),tvp=pg.getViewport({scale:sc});
    tl.replaceChildren();tl.style.setProperty('--scale-factor',sc);tl.style.setProperty('--total-scale-factor',sc);
    if(pdfjsLib.TextLayer)await new pdfjsLib.TextLayer({textContentSource:tc,container:tl,viewport:tvp}).render();
    else if(pdfjsLib.renderTextLayer)await pdfjsLib.renderTextLayer({textContentSource:tc,container:tl,viewport:tvp,textDivs:[]}).promise;
  }catch(e){}
  renderAnn(n);if(VW.edit&&VW.tool=='eimg')showObjs(n);
  pg.cleanup();
}
function repaintAll(){vbox().querySelectorAll('.pg').forEach(d=>{if(d.dataset.on){d.dataset.on='';const r=d.getBoundingClientRect(),b=vbox().getBoundingClientRect();if(r.bottom>b.top-700&&r.top<b.bottom+700)paint(d)}})}
let rzT;addEventListener('resize',()=>{if(!VW.doc)return;clearTimeout(rzT);rzT=setTimeout(()=>{layout();repaintAll();vbox().querySelectorAll('.pg').forEach(d=>renderAnn(+d.dataset.n))},300)});

/* ---------- مؤشر الصفحة، التنقل، آخر صفحة ---------- */
function curPage(){
  const b=vbox().getBoundingClientRect();let best=1,bv=-1;
  for(const d of vbox().children){const r=d.getBoundingClientRect(),v=VW.mode=='h'?Math.min(r.right,b.right)-Math.max(r.left,b.left):Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top);if(v>bv){bv=v;best=+d.dataset.n}}
  return best;
}
function pageInd(){VW.cur=curPage();$('#v_pg').textContent=VW.cur+'/'+VW.n}
let vLpT;vbox().addEventListener('scroll',()=>{pageInd();clearTimeout(vLpT);vLpT=setTimeout(()=>{if(VW.doc)LS.set('lp:'+VW.key,VW.cur)},600);moveCtx()},{passive:true});
function goPage(n,instant){const d=pgEl(n);if(!d)return;const b=vbox();
  if(VW.mode=='h')b.scrollTo({left:d.offsetLeft-8,behavior:instant?'auto':'smooth'});else b.scrollTo({top:d.offsetTop-8,behavior:instant?'auto':'smooth'})}
$('#v_pg').onclick=async()=>{const r=await ask({title:'الانتقال إلى صفحة',sub:'من 1 إلى '+VW.n,value:String(VW.cur),type:'number',label:'رقم الصفحة',buttons:[['go','انتقال',1],['x','إلغاء']]});if(r.k=='go'){const n=Math.max(1,Math.min(VW.n,parseInt(r.v)||1));goPage(n)}};

/* ---------- التكبير: إصبعان + نقر مزدوج ---------- */
let pz=null,lastTap=0,lastTapXY=[0,0];
const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
function setZoom(z,fx,fy,commit){
  const b=vbox(),old=VW.z;z=Math.max(.8,Math.min(5,z));if(z==old)return;
  const r=b.getBoundingClientRect(),px=fx-r.left,py=fy-r.top,k=z/old,sl=b.scrollLeft,st=b.scrollTop;
  VW.z=z;b.style.setProperty('--z',z);
  b.scrollLeft=(sl+px)*k-px;b.scrollTop=(st+py)*k-py;
  if(commit)zoomDone();
}
let zT;function zoomDone(){clearTimeout(zT);zT=setTimeout(repaintAll,250)}
vbox().addEventListener('touchstart',e=>{
  if(e.touches.length==2){pz={d:dist(e.touches),z:VW.z};}
  else if(e.touches.length==1&&!VW.edit){
    const t=e.touches[0],now=Date.now();
    if(now-lastTap<300&&Math.hypot(t.clientX-lastTapXY[0],t.clientY-lastTapXY[1])<30&&!e.target.closest('.an>*')){setZoom(VW.z>1.2?1:2.5,t.clientX,t.clientY,true);lastTap=0}else{lastTap=now;lastTapXY=[t.clientX,t.clientY]}
  }
},{passive:true});
vbox().addEventListener('touchmove',e=>{
  if(e.touches.length==2&&pz){e.preventDefault();const m=[(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2];setZoom(pz.z*dist(e.touches)/pz.d,m[0],m[1],false)}
},{passive:false});
vbox().addEventListener('touchend',e=>{if(pz&&e.touches.length<2){pz=null;zoomDone()}},{passive:true});

/* ---------- قائمة المزيد ---------- */
const bkList=()=>LS.get('bk:'+VW.key)||[];
$('#v_more').onclick=async()=>{
  const bk=bkList(),has=bk.includes(VW.cur);
  const r=await ask({title:VW.name,buttons:[
    ['edit','تحرير الملف (نص، صور، أشكال)',1],
    ['bm',has?'إزالة علامة الصفحة '+VW.cur:'إضافة علامة للصفحة '+VW.cur],
    ['bl','العلامات المرجعية ('+bk.length+')'],
    ['mode',VW.mode=='v'?'القراءة الأفقية (صفحة بصفحة)':'القراءة العمودية المتصلة'],
    ['night',VW.night?'إيقاف الوضع الليلي':'الوضع الليلي'],
    ['full',VW.full?'إنهاء ملء الشاشة':'ملء الشاشة'],
    ['save','حفظ نسخة مع التمييزات والتعديلات'],
    ['x','إغلاق']],list:true});
  if(r.k=='edit')enterEdit();
  else if(r.k=='bm'){LS.set('bk:'+VW.key,has?bk.filter(p=>p!=VW.cur):[...bk,VW.cur].sort((a,b)=>a-b));toast(has?'تمت إزالة العلامة':'تمت إضافة علامة للصفحة '+VW.cur)}
  else if(r.k=='bl'){
    if(!bk.length)return toast('لا توجد علامات مرجعية بعد');
    const g=await ask({title:'العلامات المرجعية',buttons:[...bk.map(p=>['p'+p,'صفحة '+p]),['x','إغلاق']],list:true});
    if(g.k[0]=='p')goPage(+g.k.slice(1));
  }
  else if(r.k=='mode'){VW.mode=VW.mode=='v'?'h':'v';layout();const c=VW.cur;repaintAll();setTimeout(()=>goPage(c,true),50)}
  else if(r.k=='night'){VW.night=!VW.night;layout()}
  else if(r.k=='full')setFull(!VW.full);
  else if(r.k=='save')saveCopy();
};
function setFull(on){VW.full=on;$('#viewer').classList.toggle('full',on);try{A?.fullscreen?.(on)}catch(e){};setTimeout(()=>{layout();repaintAll()},350)}
$('#v_exit_full').onclick=()=>setFull(false);

/* ---------- البحث داخل الملف ---------- */
$('#v_find').onclick=()=>{const s=$('#v_search');s.hidden=!s.hidden;if(!s.hidden)$('#v_q').focus();else clearSearch()};
function clearSearch(){VW.matches=[];VW.mi=-1;VW.q='';$('#v_cnt').textContent='';vbox().querySelectorAll('.pg').forEach(d=>renderAnn(+d.dataset.n))}
let qT;$('#v_q').oninput=()=>{clearTimeout(qT);qT=setTimeout(()=>doSearch($('#v_q').value.trim()),350)};
async function doSearch(q){
  if(!q){clearSearch();return}
  VW.q=q;VW.matches=[];const ql=q.toLowerCase(),my=++VW.tok;$('#v_cnt').textContent='...';
  for(let p=1;p<=VW.n;p++){
    if(!VW.doc||VW.q!==q)return;
    const pg=await VW.doc.getPage(p),vp=pg.getViewport({scale:1}),tc=VW.tc[p]||(VW.tc[p]=await pg.getTextContent());
    for(const it of tc.items){
      if(!it.str)continue;const s=it.str.toLowerCase();let i=s.indexOf(ql);
      while(i>=0){
        const len=it.str.length,fs=Math.hypot(it.transform[0],it.transform[1])||10,w=it.width||fs*len*.5;
        VW.matches.push({p,x:(it.transform[4]+w*i/len)/vp.width,y:(vp.height-it.transform[5]-fs*.85)/vp.height,w:Math.max(w*q.length/len,fs*.4)/vp.width,h:fs*1.15/vp.height});
        i=s.indexOf(ql,i+ql.length);
      }
    }
    pg.cleanup();
  }
  VW.mi=VW.matches.length?0:-1;$('#v_cnt').textContent=VW.matches.length?`1/${VW.matches.length}`:'0';
  vbox().querySelectorAll('.pg').forEach(d=>renderAnn(+d.dataset.n));if(VW.mi>=0)gotoMatch(0);
}
function gotoMatch(i){
  const m=VW.matches[i];if(!m)return;VW.mi=i;$('#v_cnt').textContent=`${i+1}/${VW.matches.length}`;
  const d=pgEl(m.p),b=vbox();
  if(VW.mode=='h')b.scrollTo({left:d.offsetLeft-8,behavior:'smooth'});
  else b.scrollTo({top:d.offsetTop+m.y*d.offsetHeight-b.clientHeight/3,behavior:'smooth'});
  vbox().querySelectorAll('.sh').forEach(e=>e.classList.toggle('cur',+e.dataset.i==i));
}
$('#v_next').onclick=()=>{if(VW.matches.length)gotoMatch((VW.mi+1)%VW.matches.length)};
$('#v_prev').onclick=()=>{if(VW.matches.length)gotoMatch((VW.mi-1+VW.matches.length)%VW.matches.length)};

/* ---------- التحديد: نسخ، تمييز، تسطير، شطب، ملاحظة، ترجمة ---------- */
document.addEventListener('selectionchange',()=>{
  if(!VW.doc||VW.edit&&VW.tool!='')return;
  const s=getSelection();
  if(!s||s.isCollapsed||!s.anchorNode){setTimeout(()=>{if(getSelection().isCollapsed)$('#v_sel').hidden=true},250);return}
  const tl=(s.anchorNode.nodeType==3?s.anchorNode.parentElement:s.anchorNode)?.closest?.('.tl');if(!tl)return;
  const pg=tl.closest('.pg'),pr=pg.getBoundingClientRect(),rects=[];
  for(const r of s.getRangeAt(0).getClientRects()){if(r.width<1||r.height<1)continue;rects.push({x:(r.left-pr.left)/pr.width,y:(r.top-pr.top)/pr.height,w:r.width/pr.width,h:r.height/pr.height})}
  VW.last={text:s.toString(),p:+pg.dataset.n,rects:mergeRects(rects)};$('#v_sel').hidden=false;
});
function mergeRects(rs){
  rs.sort((a,b)=>a.y-b.y||a.x-b.x);const out=[];
  for(const r of rs){const l=out.at(-1);if(l&&Math.abs(l.y-r.y)<l.h*.5&&r.x<=l.x+l.w+.01){const x1=Math.max(l.x+l.w,r.x+r.w);l.x=Math.min(l.x,r.x);l.w=x1-l.x;l.h=Math.max(l.h,r.h)}else out.push({...r})}
  return out;
}
const clearSel=()=>{getSelection().removeAllRanges();$('#v_sel').hidden=true};
$('#v_sel').addEventListener('click',async e=>{
  const k=e.target.closest('button')?.dataset.s;if(!k)return;const L=VW.last;
  if(k=='x'){clearSel();return}
  if(!L)return;
  if(k=='copy'){try{await navigator.clipboard.writeText(L.text)}catch(x){const t=document.createElement('textarea');t.value=L.text;document.body.append(t);t.select();document.execCommand('copy');t.remove()}toast('تم النسخ');return}
  if(k=='share'){A?.shareText?A.shareText(L.text):toast('المشاركة متاحة داخل التطبيق فقط');return}
  if(k=='tr'){A?.openUrl?.('https://translate.google.com/?sl=auto&tl='+(LANG=='en'?'en':'ar')+'&op=translate&text='+encodeURIComponent(L.text.slice(0,1500)));return}
  if(k=='web'){A?.openUrl?.('https://www.google.com/search?q='+encodeURIComponent(L.text.slice(0,200)));return}
  if(k=='find'){$('#v_search').hidden=false;$('#v_q').value=L.text.slice(0,80);doSearch(L.text.slice(0,80));return}
  if(k=='all'){const tl=pgEl(L.p).querySelector('.tl'),r=document.createRange();r.selectNodeContents(tl);const s=getSelection();s.removeAllRanges();s.addRange(r);return}
  if(k=='word'||k=='sent'||k=='para'){const s=getSelection();if(!s.rangeCount)return;
    try{s.collapseToStart();if(k=='word'){s.modify('move','backward','word');s.modify('extend','forward','word')}else if(k=='sent'){s.modify('move','backward','sentenceboundary');s.modify('extend','forward','sentenceboundary')}else{s.modify('move','backward','paragraphboundary');s.modify('extend','forward','paragraphboundary')}}catch(x){}
    return}
  if(k=='hl'||k=='ul'||k=='st'){
    push();VW.anns.push({id:uid(),t:k,p:L.p,rects:L.rects,c:k=='hl'?'#ffe45c':k=='ul'?'#e11d2e':'#e11d2e'});persist();renderAnn(L.p);clearSel();return}
  if(k=='note'){
    const r=await ask({title:'إضافة ملاحظة',value:'',label:'نص الملاحظة',buttons:[['ok','حفظ',1],['x','إلغاء']]});
    if(r.k=='ok'&&r.v.trim()){const f=L.rects[0]||{x:.05,y:.05};push();VW.anns.push({id:uid(),t:'note',p:L.p,x:Math.min(.95,f.x+f.w),y:f.y,text:r.v.trim(),rects:L.rects,c:'#ffe45c'});persist();renderAnn(L.p)}
    clearSel();
  }
});
document.querySelector('#v_sel').addEventListener('mousedown',e=>e.preventDefault());

/* ---------- حفظ وتحميل التعليقات ---------- */
function persist(){
  const s=JSON.stringify(VW.anns);
  if(s.length+JSON.stringify(VW.imgs).length<2.5e6){LS.set('an:'+VW.key,VW.anns);LS.set('im:'+VW.key,VW.imgs)}
  else LS.set('an:'+VW.key,VW.anns.filter(a=>['hl','ul','st','note'].includes(a.t)));
}
function push(){VW.hist.push(JSON.stringify(VW.anns));if(VW.hist.length>60)VW.hist.shift();VW.redo=[];updUndo()}
function undo(){if(!VW.hist.length)return;VW.redo.push(JSON.stringify(VW.anns));VW.anns=JSON.parse(VW.hist.pop());VW.sel=null;hideCtx();allAnn();persist();updUndo()}
function redo(){if(!VW.redo.length)return;VW.hist.push(JSON.stringify(VW.anns));VW.anns=JSON.parse(VW.redo.pop());VW.sel=null;hideCtx();allAnn();persist();updUndo()}
const allAnn=()=>vbox().querySelectorAll('.pg').forEach(d=>renderAnn(+d.dataset.n));
const updUndo=()=>{$('#e_undo').disabled=!VW.hist.length;$('#e_redo').disabled=!VW.redo.length};

/* ---------- رسم التعليقات على الصفحة ---------- */
function renderAnn(n){
  const d=pgEl(n);if(!d)return;const an=d.querySelector('.an');if(!an)return;an.replaceChildren();
  const W1=VW.W1,H1=parseFloat(d.querySelector('.pl').style.height)||W1*1.41,pct=v=>(v*100)+'%';
  for(const m of VW.matches){if(m.p!=n)continue;const e=document.createElement('div');e.className='sh'+(VW.matches.indexOf(m)==VW.mi?' cur':'');e.dataset.i=VW.matches.indexOf(m);e.style.cssText=`left:${pct(m.x)};top:${pct(m.y)};width:${pct(m.w)};height:${pct(m.h)}`;an.append(e)}
  for(const a of VW.anns){
    if(a.p!=n)continue;let e=document.createElement('div');e.className='a a-'+a.t;e.dataset.id=a.id;
    if(a.t=='hl'||a.t=='ul'||a.t=='st'){
      e.className+=' marks';
      for(const r of a.rects){const m=document.createElement('i');m.style.cssText=`left:${pct(r.x)};top:${pct(r.y)};width:${pct(r.w)};height:${pct(r.h)};${a.t=='hl'?`background:${a.c}`:a.t=='ul'?`border-bottom:2px solid ${a.c}`:`background:linear-gradient(${a.c},${a.c}) center/100% 2px no-repeat`}`;e.append(m)}
    }else if(a.t=='note'){e.style.cssText=`left:${pct(a.x)};top:${pct(a.y)}`;e.textContent='📝';e.title=a.text}
    else{
      e.style.cssText=`left:${pct(a.x)};top:${pct(a.y)};width:${pct(a.w)};${a.t=='tx'?'':`height:${pct(a.h)};`}transform:rotate(${a.rot||0}deg)`;
      if(a.t=='tx'){
        e.style.cssText+=`;font-size:${a.fs*W1}px;color:${a.c};font-family:${a.ff||FONTS[0][1]};font-weight:${a.b?800:400};font-style:${a.i?'italic':'normal'};text-decoration:${a.u?'underline':'none'};text-align:${a.al||'start'};letter-spacing:${(a.ls||0)}em;line-height:1.3`;
        e.textContent=a.text;
      }else if(a.t=='im'){const im=document.createElement('img');im.src=VW.imgs[a.img]||'';const c=a.crop||[0,0,0,0];im.style.clipPath=`inset(${c[0]*100}% ${c[1]*100}% ${c[2]*100}% ${c[3]*100}%)`;im.draggable=false;e.append(im)}
      else if(a.t=='rc'){e.style.background=a.fill||'transparent';e.style.border=a.sw?`${a.sw}px solid ${a.stroke}`:'0'}
      else if(a.t=='el'){e.style.background=a.fill||'transparent';e.style.border=a.sw?`${a.sw}px solid ${a.stroke}`:'0';e.style.borderRadius='50%'}
      else if(a.t=='ln'){e.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="${a.flip?100:0}" x2="100" y2="${a.flip?0:100}" stroke="${a.stroke}" stroke-width="${a.sw||2}" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`}
      if(VW.edit)e.classList.add('ed');
      if(VW.sel==a.id){e.classList.add('sel');const h=document.createElement('b');h.className='rh';e.append(h)}
    }
    an.append(e);
  }
}

/* ---------- التفاعل مع العناصر: اختيار، سحب، تغيير الحجم ---------- */
const annOf=id=>VW.anns.find(a=>a.id==id);
vbox().addEventListener('pointerdown',e=>{
  const el=e.target.closest('.a'),isRh=e.target.classList.contains('rh');
  if(!el){if(VW.sel&&VW.tool==''&&!e.target.closest('#v_ctx')){VW.sel=null;hideCtx();allAnn()}return}
  const a=annOf(el.dataset.id);if(!a)return;
  if(['hl','ul','st','note'].includes(a.t)){e.preventDefault();selectAnn(a);return}
  if(!VW.edit)return;
  e.preventDefault();e.stopPropagation();
  if(VW.sel!=a.id){selectAnn(a)}
  const d=el.closest('.pg'),r=d.getBoundingClientRect(),x0=e.clientX,y0=e.clientY,s={x:a.x,y:a.y,w:a.w,h:a.h};let moved=false;
  el.setPointerCapture?.(e.pointerId);hideCtx();
  const mv=ev=>{
    const dx=(ev.clientX-x0)/r.width,dy=(ev.clientY-y0)/r.height;if(Math.abs(dx)+Math.abs(dy)>.004&&!moved){moved=true;push()}
    if(!moved)return;
    if(isRh){a.w=Math.max(.03,s.w+dx);if(a.t=='im'||a.t=='el'&&a.lock)a.h=a.w*s.h/s.w*(r.width/r.height)*(r.height/r.width);else if(a.t!='tx')a.h=Math.max(.02,s.h+dy)}
    else{a.x=Math.max(-.2,Math.min(1.1,s.x+dx));a.y=Math.max(-.2,Math.min(1.1,s.y+dy))}
    el.style.left=a.x*100+'%';el.style.top=a.y*100+'%';el.style.width=a.w*100+'%';if(a.t!='tx')el.style.height=a.h*100+'%';
  };
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(moved){syncH(a);persist()}showCtx()};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);
});
function syncH(a){if(a.t!='tx')return;const el=vbox().querySelector(`.a[data-id="${a.id}"]`);if(el){const d=el.closest('.pg');a.h=el.offsetHeight/d.querySelector('.pl').offsetHeight}}
function selectAnn(a){VW.sel=a.id;allAnn();showCtx()}
document.addEventListener('keydown',e=>{if((e.key=='Delete'||e.key=='Backspace')&&VW.sel&&VW.edit&&!/INPUT|TEXTAREA/.test(e.target.tagName))delSel()});

/* ---------- شريط الأدوات العائم للعنصر المحدد ---------- */
const ctx=$('#v_ctx');
function hideCtx(){ctx.hidden=true}
function moveCtx(){if(!ctx.hidden)showCtx()}
const btn=(k,t,title)=>`<button data-c="${k}"${title?` title="${title}"`:''}>${t}</button>`;
function showCtx(){
  const a=annOf(VW.sel);if(!a){hideCtx();return}
  const el=vbox().querySelector(`.a[data-id="${a.id}"]`);if(!el){hideCtx();return}
  let h='';
  if(a.t=='tx')h=btn('edit','✎ تعديل')+btn('fs+','A+')+btn('fs-','A−')+btn('col','لون')+btn('b','<b>B</b>')+btn('i','<i>I</i>')+btn('u','<u>U</u>')+btn('al','محاذاة')+btn('ls+','تباعد +')+btn('ls-','تباعد −')+btn('ff','الخط')+btn('dup','نسخ')+btn('del','🗑');
  else if(a.t=='im')h=btn('rep','استبدال')+btn('rot','تدوير')+btn('crop','قص')+btn('dup','نسخ')+btn('del','🗑');
  else if(a.t=='rc'||a.t=='el')h=btn('fill','تعبئة')+btn('strk','حدود')+btn('sw+','سمك +')+btn('sw-','سمك −')+btn('rot','تدوير')+btn('dup','نسخ')+btn('del','🗑');
  else if(a.t=='ln')h=btn('strk','لون')+btn('sw+','سمك +')+btn('sw-','سمك −')+btn('rot','تدوير')+btn('flip','قلب')+btn('dup','نسخ')+btn('del','🗑');
  else if(a.t=='note')h=btn('edit','✎ تعديل')+btn('del','🗑');
  else h=btn('col','لون')+btn('del','🗑');
  ctx.innerHTML=h;ctx.hidden=false;
  const r=(el.classList.contains('marks')?el.firstElementChild:el).getBoundingClientRect(),vb=$('#viewer').getBoundingClientRect(),w=ctx.offsetWidth,hh=ctx.offsetHeight;
  let top=r.top-hh-8;if(top<vb.top+60)top=Math.min(r.bottom+8,vb.bottom-hh-90);
  ctx.style.top=top+'px';ctx.style.left=Math.max(6,Math.min(vb.right-w-6,r.left+r.width/2-w/2))+'px';
}
async function pickColor(title,none){
  const r=await ask({title,buttons:[...COLORS.map(c=>[c,`<span class="sw" style="background:${c}"></span>`]),...(none?[['none','بدون']]:[]),['x','إلغاء']]});
  return r.k=='x'?null:r.k;
}
ctx.addEventListener('pointerdown',e=>e.preventDefault());
ctx.addEventListener('click',async e=>{
  const k=e.target.closest('button')?.dataset.c;if(!k)return;const a=annOf(VW.sel);if(!a)return;
  const refresh=()=>{persist();renderAnn(a.p);syncH(a);setTimeout(showCtx,30)};
  const up=f=>{push();f();refresh()};
  if(k=='del')return delSel();
  if(k=='dup')return up(()=>{const b=JSON.parse(JSON.stringify(a));b.id=uid();b.x+=.03;b.y+=.03;VW.anns.push(b);VW.sel=b.id});
  if(k=='edit'){const r=await ask({title:a.t=='note'?'الملاحظة':'تعديل النص',value:a.text,label:'النص',buttons:[['ok','حفظ',1],['x','إلغاء']]});if(r.k=='ok'&&r.v.trim()){up(()=>a.text=r.v)}return}
  if(k=='fs+')return up(()=>a.fs=Math.min(.2,a.fs*1.12));
  if(k=='fs-')return up(()=>a.fs=Math.max(.008,a.fs/1.12));
  if(k=='b')return up(()=>a.b=!a.b);if(k=='i')return up(()=>a.i=!a.i);if(k=='u')return up(()=>a.u=!a.u);
  if(k=='al')return up(()=>a.al=({start:'center',center:'end',end:'start'})[a.al||'start']);
  if(k=='ls+')return up(()=>a.ls=Math.min(.5,(a.ls||0)+.03));if(k=='ls-')return up(()=>a.ls=Math.max(-.05,(a.ls||0)-.03));
  if(k=='ff'){const r=await ask({title:'الخط',buttons:[...FONTS.map(f=>[f[0],`<span style="font-family:${f[1]}">${f[0]} — أبجد Abc</span>`]),['x','إلغاء']],list:true});if(r.k!='x')up(()=>a.ff=FONTS.find(f=>f[0]==r.k)[1]);return}
  if(k=='col'){const c=await pickColor('اللون');if(c)up(()=>a.c=c);return}
  if(k=='fill'){const c=await pickColor('لون التعبئة',true);if(c)up(()=>a.fill=c=='none'?'':c);return}
  if(k=='strk'){const c=await pickColor('لون الحدود');if(c)up(()=>a.stroke=c);return}
  if(k=='sw+')return up(()=>a.sw=Math.min(20,(a.sw||0)+1));if(k=='sw-')return up(()=>a.sw=Math.max(0,(a.sw||0)-1));
  if(k=='rot')return up(()=>a.rot=((a.rot||0)+(a.t=='im'?90:15))%360);
  if(k=='flip')return up(()=>a.flip=!a.flip);
  if(k=='rep'){const f=await pickImage();if(f)up(()=>{VW.imgs[a.img]=f.src});return}
  if(k=='crop'){
    const c=a.crop||[0,0,0,0];
    const r=await ask({title:'قص الصورة (نسبة % من كل جانب)',value:c.map(v=>Math.round(v*100)).join(','),label:'أعلى,يمين,أسفل,يسار (مثال 10,0,10,0)',buttons:[['ok','قص',1],['reset','إعادة'],['x','إلغاء']]});
    if(r.k=='ok'){const v=r.v.split(',').map(x=>Math.max(0,Math.min(45,parseFloat(x)||0))/100);if(v.length==4)up(()=>a.crop=v)}else if(r.k=='reset')up(()=>a.crop=[0,0,0,0]);return}
});
function delSel(){const a=annOf(VW.sel);if(!a)return;push();VW.anns=VW.anns.filter(x=>x.id!=a.id);VW.sel=null;hideCtx();persist();renderAnn(a.p);toast('تم الحذف',{act:'تراجع',fn:undo})}

/* ---------- وضع التحرير ---------- */
function enterEdit(){VW.edit=true;VW.tool='';$('#viewer').classList.add('editing');$('#v_edit').hidden=false;$('#v_sel').hidden=true;$('#v_search').hidden=true;clearSel();updUndo();setTool('');allAnn();toast('اضغط على أي عنصر لتحديده، أو استخدم الأدوات بالأسفل')}
function exitEdit(){VW.edit=false;VW.tool='';VW.sel=null;hideCtx();$('#viewer').classList.remove('editing');$('#v_edit').hidden=true;vbox().querySelectorAll('.ob').forEach(e=>e.remove());allAnn()}
function setTool(t){
  VW.tool=t;$('#viewer').dataset.tool=t;
  $('#v_edit').querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t==t&&t!=''));
  vbox().querySelectorAll('.ob').forEach(e=>e.remove());
  if(t=='eimg')vbox().querySelectorAll('.pg[data-on="1"]').forEach(d=>showObjs(+d.dataset.n));
  if(t=='etext')toast('اضغط على أي سطر نصي لتعديله');
  if(t=='eimg')toast('اضغط على أي صورة داخل الملف لتحريكها أو تغييرها');
}
$('#e_undo').onclick=undo;$('#e_redo').onclick=redo;
$('#v_edit').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const k=b.dataset.t||b.dataset.k;if(!k)return;
  const d=visiblePage(),n=+d.dataset.n;
  if(k=='tx'){push();const a={id:uid(),t:'tx',p:n,x:.2,y:.3,w:.5,h:.05,text:'اكتب هنا',fs:.04,c:'#000000',ff:FONTS[0][1],b:false,i:false,u:false,al:'start',ls:0,rot:0};VW.anns.push(a);VW.sel=a.id;persist();renderAnn(n);setTimeout(()=>{syncH(a);showCtx()},40);setTool('')}
  else if(k=='im'){const f=await pickImage();if(f){push();const id=uid();VW.imgs[id]=f.src;const w=.4,h=w*f.h/f.w*(d.offsetWidth/d.offsetHeight);const a={id:uid(),t:'im',p:n,x:.3,y:.3,w,h,img:id,rot:0,crop:[0,0,0,0]};VW.anns.push(a);VW.sel=a.id;persist();renderAnn(n);setTimeout(showCtx,40)}}
  else if(k=='sh'){
    const r=await ask({title:'إضافة شكل',buttons:[['rc','▭ مستطيل'],['el','◯ دائرة / بيضاوي'],['ln','／ خط'],['wo','⬜ تبييض (إخفاء جزء من الصفحة)'],['x','إلغاء']],list:true});
    if(r.k=='x')return;push();
    const base={id:uid(),p:n,x:.25,y:.3,w:.35,h:.12,rot:0};
    const a=r.k=='rc'?{...base,t:'rc',fill:'',stroke:'#e11d2e',sw:3}:r.k=='el'?{...base,t:'el',fill:'',stroke:'#1565ff',sw:3}:r.k=='ln'?{...base,t:'ln',h:.0001+.1,stroke:'#e11d2e',sw:3}:{...base,t:'rc',fill:'#ffffff',stroke:'#ffffff',sw:0,wo:1};
    VW.anns.push(a);VW.sel=a.id;persist();renderAnn(n);setTimeout(showCtx,40);setTool('');
  }
  else if(k=='etext'||k=='eimg')setTool(VW.tool==k?'':k);
  else if(k=='done')exitEdit();
  else if(k=='savec')saveCopy();
});
function visiblePage(){return pgEl(curPage())||vbox().children[0]}
function pickImage(){
  return new Promise(res=>{
    const i=document.createElement('input');i.type='file';i.accept='image/*';
    i.onchange=async()=>{
      const f=i.files[0];if(!f)return res(null);
      const url=URL.createObjectURL(f),im=new Image();
      im.onload=()=>{const sc=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const png=f.type=='image/png'||f.type=='image/webp'||f.type=='image/gif';res({src:c.toDataURL(png?'image/png':'image/jpeg',.9),w:c.width,h:c.height});URL.revokeObjectURL(url)};
      im.onerror=()=>res(null);im.src=url;
    };
    i.click();
  });
}

/* تحرير نص موجود: نغطي النص الأصلي بمستطيل بلون الخلفية ونضع نصًا جديدًا مكانه */
vbox().addEventListener('click',async e=>{
  if(!VW.edit||VW.tool!='etext')return;
  const sp=e.target.closest('.tl span');if(!sp||!sp.textContent.trim())return;
  const d=sp.closest('.pg'),pr=d.getBoundingClientRect(),r=sp.getBoundingClientRect(),n=+d.dataset.n,cv=d.querySelector('canvas');
  let bg='#ffffff';
  try{const sx=cv.width/pr.width,sy=cv.height/pr.height,px=cv.getContext('2d').getImageData(Math.max(0,Math.round((r.left-pr.left-3)*sx)),Math.max(0,Math.round((r.top-pr.top-2)*sy)),1,1).data;bg='#'+[px[0],px[1],px[2]].map(v=>v.toString(16).padStart(2,'0')).join('')}catch(x){}
  const x=(r.left-pr.left)/pr.width,y=(r.top-pr.top)/pr.height,w=r.width/pr.width,h=r.height/pr.height;
  const R=await ask({title:'تعديل النص',value:sp.textContent,label:'النص الجديد',buttons:[['ok','تطبيق',1],['del','حذف النص'],['x','إلغاء']]});
  if(R.k=='x')return;
  push();
  VW.anns.push({id:uid(),t:'rc',p:n,x:x-.004,y:y-.002,w:w+.008,h:h+.004,fill:bg,stroke:bg,sw:0,rot:0,wo:1});
  if(R.k=='ok'&&R.v.trim()){const a={id:uid(),t:'tx',p:n,x,y:y-h*.05,w:Math.max(w*1.15,.06),h,text:R.v,fs:Math.max(.008,h*.78*(pr.height/pr.width)),c:'#000000',ff:FONTS[0][1],b:false,i:false,u:false,al:'start',ls:0,rot:0};VW.anns.push(a);VW.sel=a.id;persist();renderAnn(n);setTimeout(()=>{syncH(a);showCtx()},40)}
  else{persist();renderAnn(n)}
  setTool('');
});

/* تحرير صورة موجودة */
async function showObjs(n){
  const d=pgEl(n);if(!d)return;d.querySelectorAll('.ob').forEach(e=>e.remove());
  let list=VW.objs[n];
  if(!list){
    try{const pg=await VW.doc.getPage(n),vp=pg.getViewport({scale:1});list=VW.objs[n]=(await imageBlocks(pg,vp,0)).map(o=>({...o,pw:vp.width,ph:vp.height}));pg.cleanup()}catch(e){list=VW.objs[n]=[]}
  }
  if(VW.tool!='eimg')return;
  for(const o of list){
    const e=document.createElement('div');e.className='ob';e.style.cssText=`left:${o.x/o.pw*100}%;top:${o.y/o.ph*100}%;width:${o.w/o.pw*100}%;height:${o.h/o.ph*100}%`;
    e.onclick=ev=>{ev.stopPropagation();
      let bin='';for(let i=0;i<o.bytes.length;i+=8192)bin+=String.fromCharCode(...o.bytes.subarray(i,i+8192));
      push();const id=uid();VW.imgs[id]='data:image/jpeg;base64,'+btoa(bin);
      VW.anns.push({id:uid(),t:'rc',p:n,x:o.x/o.pw,y:o.y/o.ph,w:o.w/o.pw,h:o.h/o.ph,fill:'#ffffff',stroke:'#ffffff',sw:0,rot:0,wo:1});
      const a={id:uid(),t:'im',p:n,x:o.x/o.pw,y:o.y/o.ph,w:o.w/o.pw,h:o.h/o.ph,img:id,rot:0,crop:[0,0,0,0]};VW.anns.push(a);VW.sel=a.id;
      list.splice(list.indexOf(o),1);persist();renderAnn(n);showObjs(n);setTimeout(showCtx,40);setTool('');
    };
    d.querySelector('.an').append(e);
  }
}

/* ---------- حفظ نسخة مع التعديلات (الدمج داخل الـ PDF) ---------- */
function hexRgb(h){const {rgb}=PDFLib;h=(h||'#000000').replace('#','');return rgb(parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255)}
function rasterAnn(a,pw,ph){
  const S=3,w=Math.max(4,Math.round(a.w*pw*S)),h=Math.max(4,Math.round((a.h||.05)*ph*S)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  if(a.t=='tx'){
    const px=a.fs*pw*S;x.font=`${a.i?'italic ':''}${a.b?'800 ':''}${px}px ${a.ff||FONTS[0][1]}`;x.fillStyle=a.c;x.textBaseline='top';
    const rtl=/[\u0600-\u06FF\u0590-\u05FF]/.test(a.text);x.direction=rtl?'rtl':'ltr';if(a.ls)x.letterSpacing=(a.ls*px)+'px';
    const lines=[];for(const para of a.text.split('\n')){let cur='';for(const wd of para.split(/\s+/)){const t=cur?cur+' '+wd:wd;if(x.measureText(t).width>w&&cur){lines.push(cur);cur=wd}else cur=t}lines.push(cur)}
    const lh=px*1.3,al=a.al||'start',eff=al=='start'?(rtl?'right':'left'):al=='end'?(rtl?'left':'right'):'center';
    c.height=Math.max(h,Math.ceil(lines.length*lh));const y2=c.getContext('2d');
    y2.font=x.font;y2.fillStyle=a.c;y2.textBaseline='top';y2.direction=x.direction;if(a.ls)y2.letterSpacing=(a.ls*px)+'px';
    lines.forEach((l,i)=>{const tw=y2.measureText(l).width,xx=eff=='left'?0:eff=='right'?w-tw:(w-tw)/2;y2.fillText(l,xx,i*lh);if(a.u)y2.fillRect(xx,i*lh+px*1.12,tw,Math.max(1,px*.06))});
    return c;
  }
  if(a.t=='rc'||a.t=='el'){const sw=(a.sw||0)*S;x.lineWidth=sw;x.strokeStyle=a.stroke;x.fillStyle=a.fill||'rgba(0,0,0,0)';
    if(a.t=='rc'){if(a.fill)x.fillRect(0,0,w,h);if(sw)x.strokeRect(sw/2,sw/2,w-sw,h-sw)}else{x.beginPath();x.ellipse(w/2,h/2,(w-sw)/2,(h-sw)/2,0,0,7);if(a.fill)x.fill();if(sw)x.stroke()}return c}
  if(a.t=='ln'){x.strokeStyle=a.stroke;x.lineWidth=(a.sw||2)*S;x.lineCap='round';x.beginPath();x.moveTo(0,a.flip?h:0);x.lineTo(w,a.flip?0:h);x.stroke();return c}
  return c;
}
async function loadImg(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})}
async function burn(){
  const {PDFDocument,degrees,rgb}=PDFLib;
  const doc=await PDFDocument.load(VW.data.slice(0),{ignoreEncryption:true}),pages=doc.getPages();
  const place=async(pg,a,canvas,pw,ph)=>{
    const png=await doc.embedPng(await new Promise(r=>canvas.toBlob(async b=>r(new Uint8Array(await b.arrayBuffer())),'image/png')));
    const w=a.w*pw,h=canvas.height/canvas.width*w,th=-(a.rot||0)*Math.PI/180,cx=(a.x+a.w/2)*pw,cy=ph-((a.y)*ph+h/2);
    const x=cx-((w/2)*Math.cos(th)-(h/2)*Math.sin(th)),y=cy-((w/2)*Math.sin(th)+(h/2)*Math.cos(th));
    pg.drawImage(png,{x,y,width:w,height:h,rotate:degrees(-(a.rot||0))});
  };
  for(const a of VW.anns){
    const pg=pages[a.p-1];if(!pg)continue;const {width:pw,height:ph}=pg.getSize();
    if(a.t=='hl'||a.t=='ul'||a.t=='st'){
      for(const r of a.rects){const x=r.x*pw,w=r.w*pw,h=r.h*ph,y=ph-(r.y*ph)-h;
        if(a.t=='hl')pg.drawRectangle({x,y,width:w,height:h,color:hexRgb(a.c),opacity:.4});
        else pg.drawRectangle({x,y:a.t=='ul'?y+h*.05:y+h*.5,width:w,height:Math.max(.8,h*.07),color:hexRgb(a.c)})}
    }else if(a.t=='note'){
      const c=document.createElement('canvas');c.width=360;c.height=140;const x=c.getContext('2d');x.fillStyle='#fff3a3';x.fillRect(0,0,360,140);x.strokeStyle='#d6b800';x.lineWidth=4;x.strokeRect(2,2,356,136);x.fillStyle='#000';x.font='28px Cairo, sans-serif';x.textBaseline='top';x.direction=/[\u0600-\u06FF]/.test(a.text)?'rtl':'ltr';x.textAlign=x.direction=='rtl'?'right':'left';
      let yy=10;for(const l of a.text.slice(0,120).match(/.{1,22}/g)||[]){x.fillText(l,x.direction=='rtl'?345:15,yy);yy+=34;if(yy>120)break}
      await place(pg,{x:a.x,y:a.y,w:.22,rot:0},c,pw,ph);
    }else if(a.t=='rc'&&a.wo&&!(a.rot%360)){pg.drawRectangle({x:a.x*pw,y:ph-(a.y+a.h)*ph,width:a.w*pw,height:a.h*ph,color:hexRgb(a.fill)})}
    else if(a.t=='im'){
      const im=await loadImg(VW.imgs[a.img]),c=a.crop||[0,0,0,0],sx=im.width*c[3],sy=im.height*c[0],sw=im.width*(1-c[1]-c[3]),sh=im.height*(1-c[0]-c[2]),cv=document.createElement('canvas');
      cv.width=Math.max(1,Math.round(sw));cv.height=Math.max(1,Math.round(sh));cv.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,cv.width,cv.height);
      const full={...a,x:a.x+a.w*c[3],w:a.w*(1-c[1]-c[3]),y:a.y+a.h*c[0]};
      await place(pg,full,cv,pw,ph);
    }else if(['tx','rc','el','ln'].includes(a.t)){
      const cv=rasterAnn(a,pw,ph);await place(pg,{...a,h:cv.height/cv.width*a.w*pw/ph},cv,pw,ph);
    }
  }
  return doc.save();
}
async function saveCopy(){
  if(!VW.anns.length&&!VW.dirty)return toast('لا توجد تعديلات أو تمييزات لحفظها');
  toast('جاري تجهيز الملف...',{ms:8000});
  try{const bytes=await burn(),base=VW.name.replace(/\.pdf$/i,'');await DL.save({filename:base+'_edited.pdf',data:new File([bytes],base+'_edited.pdf',{type:'application/pdf'})});toast('تم حفظ نسخة: '+base+'_edited.pdf')}
  catch(e){toast(humanError(e))}
}
window.viewPdf=viewPdf;window.closeViewer=closeViewer;
