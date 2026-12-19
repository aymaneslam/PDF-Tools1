/* PDF إلى Excel: اكتشاف الجداول (بحدود أو بدون)، دمج الخلايا والصفحات، تمييز الأنواع، معاينة ثم تصدير XLSX/CSV */
const P2X={};
const AD='٠١٢٣٤٥٦٧٨٩',PD='۰۱۲۳۴۵۶۷۸۹';
const westDigits=s=>s.replace(/[٠-٩]/g,c=>AD.indexOf(c)).replace(/[۰-۹]/g,c=>PD.indexOf(c)).replace(/٫/g,'.').replace(/٬/g,',');
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;

/* ---------- عناصر النص ---------- */
async function pageItemsX(pg,vp){
  try{await pg.getOperatorList()}catch(e){}
  const tc=await pg.getTextContent({normalizeWhitespace:false}),fonts={};
  for(const k in tc.styles){try{const f=pg.commonObjs.get(k);fonts[k]=(f?.name||f?.fallbackName||'')+(f?.bold?' Bold':'')+(f?.italic?' Italic':'')}catch(e){fonts[k]=''}}
  const out=[];
  for(const i of tc.items){
    if(typeof i.str!=='string'||!i.str.trim()||!i.transform)continue;
    const fs=Math.hypot(i.transform[0],i.transform[1])||i.height||10,n=fonts[i.fontName]||'';
    out.push({s:i.str,x:i.transform[4],y:vp.height-i.transform[5],w:i.width||fs*.5*i.str.length,fs,b:/bold|black|heavy|semibold/i.test(n),i:/italic|oblique/i.test(n),c:100});
  }
  return out;
}
async function ocrItemsX(doc,idx,vp,w){
  const c=await pageImage(doc,idx,2200),k=vp.width/c.width,d=(await w.recognize(c)).data;c.width=c.height=0;
  const out=[];
  for(const wd of d.words||[]){
    if(!wd.text||!wd.text.trim())continue;const h=(wd.bbox.y1-wd.bbox.y0)*k;
    out.push({s:wd.text,x:wd.bbox.x0*k,y:wd.bbox.y1*k-h*.2,w:(wd.bbox.x1-wd.bbox.x0)*k,fs:Math.max(6,h*.8),b:false,i:false,c:Math.round(wd.confidence||0)});
  }
  return out;
}

/* ---------- خطوط الجدول والخلفيات من أوامر الرسم ---------- */
async function pageGraphicsX(pg,vp){
  const O=pdfjsLib.OPS,U=pdfjsLib.Util,H=[],Vv=[],fills=[];
  let ops;try{ops=await pg.getOperatorList()}catch(e){return {H,V:Vv,fills}}
  const base=vp.transform||[1,0,0,-1,0,vp.height];
  let ctm=[1,0,0,1,0,0],fill=null,st=[],pend=[];
  const P=(x,y)=>{const t=U.transform(base,ctm);return [t[0]*x+t[2]*y+t[4],t[1]*x+t[3]*y+t[5]]};
  const hex=n=>('0'+Math.max(0,Math.min(255,Math.round(n))).toString(16)).slice(-2);
  const addSeg=(a,b,isFill)=>{
    const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);
    if(dy<1.2&&dx>3)H.push({y:(a[1]+b[1])/2,x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0])});
    else if(dx<1.2&&dy>3)Vv.push({x:(a[0]+b[0])/2,y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1])});
  };
  const flush=(stroke,filled)=>{
    for(const sub of pend){
      const pts=sub;
      const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      const isRect=pts.length>=4&&pts.length<=5&&pts.every(p=>(Math.abs(p[0]-x0)<.8||Math.abs(p[0]-x1)<.8)&&(Math.abs(p[1]-y0)<.8||Math.abs(p[1]-y1)<.8));
      if(filled&&isRect){
        if(Math.min(x1-x0,y1-y0)<=2.6){ if(x1-x0>=y1-y0)H.push({y:(y0+y1)/2,x0,x1});else Vv.push({x:(x0+x1)/2,y0,y1}) }
        else{ if(fill&&fill!=='#ffffff')fills.push({x0,y0,x1,y1,c:fill}); if(stroke){addSeg([x0,y0],[x1,y0]);addSeg([x0,y1],[x1,y1]);addSeg([x0,y0],[x0,y1]);addSeg([x1,y0],[x1,y1])} }
      }else if(stroke){for(let i=1;i<pts.length;i++)addSeg(pts[i-1],pts[i]);if(isRect){addSeg(pts[pts.length-1],pts[0])}}
    }
    pend=[];
  };
  const parseColor=(f,a)=>{
    if(f===O.setFillRGBColor){ if(typeof a[0]=='string')return a[0]; return '#'+hex(a[0])+hex(a[1])+hex(a[2]) }
    if(f===O.setFillGray){const g=a[0]<=1?a[0]*255:a[0];return '#'+hex(g)+hex(g)+hex(g)}
    if(f===O.setFillCMYKColor){const [c,m,y,k]=a.map(v=>v>1?v/100:v);return '#'+hex(255*(1-c)*(1-k))+hex(255*(1-m)*(1-k))+hex(255*(1-y)*(1-k))}
    return undefined;
  };
  const strokeOps=new Set([O.stroke,O.closeStroke]),fillOps=new Set([O.fill,O.eoFill]),bothOps=new Set([O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke]);
  for(let k=0;k<ops.fnArray.length;k++){
    const f=ops.fnArray[k],a=ops.argsArray[k];
    if(f===O.save)st.push([ctm.slice(),fill]);
    else if(f===O.restore){const s=st.pop();if(s){ctm=s[0];fill=s[1]}}
    else if(f===O.transform)ctm=U.transform(ctm,a);
    else if(f===O.setFillRGBColor||f===O.setFillGray||f===O.setFillCMYKColor){const c=parseColor(f,a);if(c)fill=c}
    else if(f===O.constructPath){
      if(Array.isArray(a[0])){ // 3.x
        const o=a[0],co=a[1];let ci=0,cur=[];const subs=[];
        for(const op of o){
          if(op===O.moveTo){cur=[P(co[ci],co[ci+1])];subs.push(cur);ci+=2}
          else if(op===O.lineTo){cur.push(P(co[ci],co[ci+1]));ci+=2}
          else if(op===O.rectangle){const x=co[ci],y=co[ci+1],w=co[ci+2],h=co[ci+3];ci+=4;subs.push([P(x,y),P(x+w,y),P(x+w,y+h),P(x,y+h),P(x,y)])}
          else if(op===O.curveTo){ci+=6}else if(op===O.curveTo2||op===O.curveTo3){ci+=4}
          else if(op===O.closePath){if(cur.length)cur.push(cur[0])}
        }
        pend.push(...subs.filter(s=>s.length>=2));
      }else{ // 5+/6.x: args = [paintOp, [pathData], minMax]
        const d=a[1]?.[0]||a[1],paint=a[0];let ci=0,cur=[];const subs=[];
        while(d&&ci<d.length){
          const c=d[ci++];
          if(c===0){cur=[P(d[ci],d[ci+1])];subs.push(cur);ci+=2}
          else if(c===1){cur.push(P(d[ci],d[ci+1]));ci+=2}
          else if(c===2){ci+=6}else if(c===3){ci+=4}
          else if(c===4){if(cur.length)cur.push(cur[0])}
          else break;
        }
        pend=subs.filter(s=>s.length>=2);
        if(strokeOps.has(paint))flush(true,false);else if(fillOps.has(paint))flush(false,true);else if(bothOps.has(paint))flush(true,true);else pend=[];
      }
    }
    else if(strokeOps.has(f))flush(true,false);
    else if(fillOps.has(f))flush(false,true);
    else if(bothOps.has(f))flush(true,true);
    else if(f===O.endPath)pend=[];
  }
  return {H,V:Vv,fills};
}

/* ---------- تجميع الخطوط ---------- */
const cluster=(vals,tol)=>{vals=[...vals].sort((a,b)=>a-b);const out=[];for(const v of vals){const l=out.at(-1);if(l&&v-l.at(-1)<=tol)l.push(v);else out.push([v])}return out.map(g=>avg(g))};

/* ---------- جداول بحدود ---------- */
function gridTables(items,G,vp){
  const tables=[];
  // نجمع الخطوط الأفقية المتقاطعة مع الرأسية في مجموعات
  const hs=G.H.filter(h=>h.x1-h.x0>12),vs=G.V.filter(v=>v.y1-v.y0>8);
  if(hs.length<2||vs.length<2)return tables;
  const used=new Set();
  const comps=[];
  const nodes=[...hs.map(h=>({t:'h',o:h})),...vs.map(v=>({t:'v',o:v}))];
  const touch=(h,v)=>v.x>=h.x0-2&&v.x<=h.x1+2&&h.y>=v.y0-2&&h.y<=v.y1+2;
  nodes.forEach((n,i)=>{
    if(used.has(i))return;const comp=[],q=[i];used.add(i);
    while(q.length){const c=q.pop();comp.push(nodes[c]);nodes.forEach((m,j)=>{if(used.has(j)||m.t==nodes[c].t)return;const h=nodes[c].t=='h'?nodes[c].o:m.o,v=nodes[c].t=='h'?m.o:nodes[c].o;if(touch(h,v)){used.add(j);q.push(j)}})}
    comps.push(comp);
  });
  for(const comp of comps){
    const H=comp.filter(n=>n.t=='h').map(n=>n.o),V=comp.filter(n=>n.t=='v').map(n=>n.o);
    if(H.length<2||V.length<2)continue;
    const ys=cluster(H.map(h=>h.y),2.5),xs=cluster(V.map(v=>v.x),2.5);
    if(ys.length<2||xs.length<2)continue;
    const R=ys.length-1,C=xs.length-1;if(R*C<2)continue;
    const hasV=(c,r0,r1)=>V.some(v=>Math.abs(v.x-xs[c])<3&&v.y0<=(ys[r0]+ys[r0+1])/2+2&&v.y1>=(ys[r1]+ys[r1+1])/2-2&&v.y0<=ys[r0]+(ys[r0+1]-ys[r0])*.7&&v.y1>=ys[r1]+(ys[r1+1]-ys[r1])*.3);
    const hasH=(r,c0,c1)=>H.some(h=>Math.abs(h.y-ys[r])<3&&h.x0<=xs[c0]+(xs[c0+1]-xs[c0])*.7&&h.x1>=xs[c1]+(xs[c1+1]-xs[c1])*.3);
    const own=Array.from({length:R},()=>Array(C).fill(null)),cells=[];
    for(let r=0;r<R;r++)for(let c=0;c<C;c++){
      if(own[r][c])continue;
      let r1=r,c1=c;
      while(c1+1<C&&!hasV(c1+1,r,r))c1++;
      while(r1+1<R&&!hasH(r1+1,c,c1))r1++;
      const cell={r0:r,c0:c,r1,c1,its:[]};cells.push(cell);
      for(let a=r;a<=r1;a++)for(let b=c;b<=c1;b++)own[a][b]=cell;
    }
    const x0=xs[0],x1=xs.at(-1),y0=ys[0],y1=ys.at(-1);
    for(const it of items){
      const cx=it.x+it.w/2,cy=it.y-it.fs*.3;
      if(cx<x0||cx>x1||cy<y0||cy>y1)continue;
      let c=xs.findIndex((x,i)=>i<C&&cx>=x&&cx<xs[i+1]),r=ys.findIndex((y,i)=>i<R&&cy>=y&&cy<ys[i+1]);
      if(c<0||r<0)continue;own[r][c].its.push(it);it.used=1;
    }
    tables.push({bordered:true,bbox:{x0,y0,x1,y1},xs,ys,R,C,cells});
  }
  return tables;
}

/* ---------- جداول بدون حدود ---------- */
function looseTables(items,vp,skipBoxes){
  const its=items.filter(i=>!i.used&&!skipBoxes.some(b=>i.x>=b.x0-2&&i.x<=b.x1+2&&i.y>=b.y0-2&&i.y<=b.y1+10));
  its.sort((a,b)=>a.y-b.y||a.x-b.x);
  const lines=[];
  for(const it of its){const L=lines.find(l=>Math.abs(l.y-it.y)<=Math.max(l.fs,it.fs)*.5);if(L){L.its.push(it);L.fs=Math.max(L.fs,it.fs)}else lines.push({y:it.y,fs:it.fs,its:[it]})}
  for(const L of lines){
    L.its.sort((a,b)=>a.x-b.x);L.ch=[];
    for(const it of L.its){const p=L.ch.at(-1);if(p&&it.x-(p.x+p.w)<Math.max(L.fs*.9,5)){p.s+=(it.x-(p.x+p.w)>L.fs*.15?' ':'')+it.s;p.w=it.x+it.w-p.x;p.its.push(it)}else L.ch.push({s:it.s,x:it.x,w:it.w,its:[it]})}
  }
  const rowy=lines.filter(l=>l.ch.length>=2);
  const blocks=[];let cur=null;
  for(const L of lines){
    if(L.ch.length>=2){
      if(cur&&L.y-cur.last.y<L.fs*2.6)cur.rows.push(L);else{cur={rows:[L]};blocks.push(cur)}
      cur.last=L;
    }else if(cur&&cur.last&&L.y-cur.last.y<L.fs*1.8&&L.ch.length==1&&cur.rows.length>=2&&L.ch[0].x>cur.rows[0].ch[1]?.x-4){cur.rows.push(L);cur.last=L}   // سطر تكملة لخلية ملتفة
  }
  const tables=[];
  for(const b of blocks){
    if(b.rows.length<2)continue;
    // أعمدة من إسقاط الفراغات
    const sp=[];for(const L of b.rows)for(const c of L.ch)sp.push([c.x,c.x+c.w]);
    sp.sort((a,b)=>a[0]-b[0]);const cols=[];
    for(const s of sp){const l=cols.at(-1);if(l&&s[0]<=l[1]+3)l[1]=Math.max(l[1],s[1]);else cols.push([s[0],s[1]])}
    if(cols.length<2)continue;
    const colOf=c=>{const cx=c.x+c.w/2;let i=cols.findIndex(k=>cx>=k[0]-2&&cx<=k[1]+2);return i<0?cols.reduce((bi,k,j)=>Math.abs((k[0]+k[1])/2-cx)<Math.abs((cols[bi][0]+cols[bi][1])/2-cx)?j:bi,0):i};
    const R=b.rows.length,C=cols.length,cells=[];
    // تحقق من انتظام الأعمدة: لازم عدد معقول من الصفوف يملأ ≥ نصف الأعمدة
    const full=b.rows.filter(L=>L.ch.length>=Math.max(2,C*.5)).length;if(full<2)continue;
    b.rows.forEach((L,r)=>{
      for(const c of L.ch){
        const c0=colOf(c);let c1=c0;
        while(c1+1<C&&c.x+c.w>cols[c1+1][0]+2)c1++;     // خلية ممتدة على أعمدة
        cells.push({r0:r,c0,r1:r,c1,its:c.its});
      }
    });
    const xs=cols.flatMap(k=>k),x0=cols[0][0],x1=cols.at(-1)[1],y0=b.rows[0].y-b.rows[0].fs,y1=b.rows.at(-1).y+4;
    tables.push({bordered:false,bbox:{x0,y0,x1,y1},R,C,cells,cols});
  }
  return tables;
}

/* ---------- تحويل الجدول إلى مصفوفة خلايا ---------- */
function rtlish(its){const t=its.map(i=>i.s).join(''),ar=(t.match(/[\u0600-\u06FF]/g)||[]).length,la=(t.match(/[A-Za-z]/g)||[]).length;return ar>la}
function buildCells(T,fills,vp,fix){
  const allIts=T.cells.flatMap(c=>c.its),rtl=rtlish(allIts);
  const out=[];
  for(const c of T.cells){
    const its=[...c.its].sort((a,b)=>Math.abs(a.y-b.y)>Math.max(a.fs,b.fs)*.5?a.y-b.y:(rtl?b.x-a.x:a.x-b.x));
    let text='',prevY=null,prev=null;
    for(const it of its){
      if(prev){if(Math.abs(it.y-prevY)>it.fs*.6)text+='\n';else{const gap=rtl?prev.x-(it.x+it.w):it.x-(prev.x+prev.w);if(gap>it.fs*.15&&!/\s$/.test(text))text+=' '}}
      text+=it.s;prev=it;prevY=it.y;
    }
    text=text.replace(/[ \t]+\n/g,'\n').trim();
    if(fix)text=fixArabic(text);
    let x0,x1,y0,y1;
    if(T.bordered){x0=T.xs[c.c0];x1=T.xs[c.c1+1];y0=T.ys[c.r0];y1=T.ys[c.r1+1]}
    else{x0=Math.min(...its.map(i=>i.x),1e9);x1=Math.max(...its.map(i=>i.x+i.w),-1e9);y0=Math.min(...its.map(i=>i.y-i.fs),1e9);y1=Math.max(...its.map(i=>i.y),-1e9)}
    let align='';
    if(its.length&&T.bordered){const tx0=Math.min(...its.map(i=>i.x)),tx1=Math.max(...its.map(i=>i.x+i.w)),l=tx0-x0,r=x1-tx1;if(Math.abs(l-r)<Math.max(3,(x1-x0)*.08))align='center';else if(l>r*1.8+3)align='right';else if(r>l*1.8+3)align='left'}
    let bg='';
    if(fills&&its.length||T.bordered){const cx=(x0+x1)/2,cy=(y0+y1)/2;let best=null;for(const f of fills)if(cx>=f.x0&&cx<=f.x1&&cy>=f.y0&&cy<=f.y1&&(!best||(f.x1-f.x0)*(f.y1-f.y0)<(best.x1-best.x0)*(best.y1-best.y0)))best=f;if(best)bg=best.c}
    out.push({r:c.r0,c:c.c0,r1:c.r1,c1:c.c1,text,b:its.length&&its.every(i=>i.b),i:its.length&&its.every(i=>i.i),fs:its.length?Math.round(avg(its.map(i=>i.fs))*2)/2:0,align,bg,conf:its.length?Math.round(avg(its.map(i=>i.c))):100,
      ar:rtl,xx:[x0,x1]});
  }
  return out;
}

/* ---------- تمييز الأنواع ---------- */
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const serial=(y,m,d)=>Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5);
function typed(raw){
  let s=westDigits(String(raw)).trim();if(!s)return {t:'e'};
  const lines=s.split('\n');
  if(lines.length==1){
    let m;
    if(/^(true|false)$/i.test(s))return {t:'b',v:/^true$/i.test(s)};
    if(/^(https?:\/\/|www\.)\S+$/i.test(s))return {t:'l',v:s,url:/^www\./i.test(s)?'http://'+s:s};
    if(/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(s))return {t:'l',v:s,url:'mailto:'+s};
    if(m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)){if(+m[2]<=12&&+m[3]<=31)return {t:'d',v:serial(+m[1],+m[2],+m[3])}}
    if(m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)){const a=+m[1],b=+m[2];if(b<=12&&a<=31)return {t:'d',v:serial(+m[3],b,a)};if(a<=12&&b<=31)return {t:'d',v:serial(+m[3],a,b)}}
    if(m=s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[a-z]*[-\s,]*(\d{4})$/)){const mo=MON[m[2].toLowerCase()];if(mo)return {t:'d',v:serial(+m[3],mo,+m[1])}}
    if(m=s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?$/)){let h=+m[1];const mi=+m[2],se=+(m[3]||0);if(m[4]){const p=/p/i.test(m[4]);if(p&&h<12)h+=12;if(!p&&h==12)h=0}if(h<24&&mi<60&&se<60)return {t:'t',v:(h*3600+mi*60+se)/86400}}
    if(m=s.match(/^\(?-?\s*([\d,]*\.?\d+)\s*%\)?$/)){const v=parseFloat(m[1].replace(/,/g,''))/100;return {t:'p',v:/^\(|^-/.test(s)?-v:v,dec:(m[1].split('.')[1]||'').length}}
    const cur=/^(\(?)(-?)\s*([$€£¥]|USD|EUR|GBP|EGP|SAR|AED|ج\.م|ر\.س|د\.إ|جنيه|ريال)?\s*(-?)\s*([\d,]*\.?\d+)\s*([$€£¥]|USD|EUR|GBP|EGP|SAR|AED|ج\.م|ر\.س|د\.إ|جنيه|ريال)?(\)?)$/;
    if(m=s.match(cur)){
      const sym=m[3]||m[6],digits=m[5];
      if(/^0\d/.test(digits)&&!digits.includes('.')&&!sym)return {t:'s',v:s};     // أصفار بادئة = نص (كود/هاتف)
      if(digits.replace(/[,.]/g,'').length>15)return {t:'s',v:s};
      if(/,/.test(digits)&&!/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(digits)&&!/^\d+,\d{1,2}$/.test(digits))return {t:'s',v:s};
      let v=parseFloat(digits.replace(/,/g,''));if(isNaN(v))return {t:'s',v:s};
      if(m[2]||m[4]||(m[1]&&m[7]))v=-v;
      return sym?{t:'c',v,sym,dec:(digits.split('.')[1]||'').length}:{t:'n',v,dec:(digits.split('.')[1]||'').length,grp:/,/.test(digits)};
    }
    if(/^\+?[\d\s()-]{7,}$/.test(s))return {t:'s',v:s};
  }
  return {t:'s',v:s};
}

/* ---------- دمج الجداول متعددة الصفحات ---------- */
function mergeAcross(tables){
  const out=[];
  for(const T of tables){
    const p=out.at(-1);
    if(p&&T.page==p.pageEnd+1&&T.cols==p.cols&&p.endsLow&&T.startsHigh){
      const hdr=p.rows[0]?.map(c=>c.text).join('|'),first=T.rows[0]?.map(c=>c.text).join('|');
      const rows=hdr&&hdr===first?T.rows.slice(1):T.rows;
      p.rows.push(...rows);p.pageEnd=T.page;p.endsLow=T.endsLow;p.merges.push(...T.merges.map(m=>({...m,r:m.r+p.rows.length-rows.length,r1:m.r1+p.rows.length-rows.length})));
      continue;
    }
    out.push(T);
  }
  return out;
}

/* ---------- من كتلة جدول إلى شبكة صفوف ---------- */
function toGrid(T,cells,pageNo,vp){
  const R=T.R,C=T.C,rows=Array.from({length:R},()=>Array.from({length:C},()=>({text:'',b:false,i:false,fs:0,align:'',bg:'',conf:100})));
  const merges=[];
  for(const c of cells){
    if(c.r>=R||c.c>=C)continue;
    rows[c.r][c.c]={text:c.text,b:!!c.b,i:!!c.i,fs:c.fs,align:c.align,bg:c.bg,conf:c.conf,ar:c.ar};
    if(c.r1>c.r||c.c1>c.c)merges.push({r:c.r,c:c.c,r1:c.r1,c1:c.c1});
  }
  const widths=T.bordered?T.xs.slice(1).map((x,i)=>x-T.xs[i]):T.cols.map((k,i)=>(i+1<T.cols.length?T.cols[i+1][0]:k[1])-k[0]);
  const heights=T.bordered?T.ys.slice(1).map((y,i)=>y-T.ys[i]):[];
  const allText=cells.map(c=>c.text).join('');
  return {page:pageNo,pageEnd:pageNo,cols:C,rows,merges,widths,heights,bordered:T.bordered,
    rtl:cells.length?avg(cells.map(c=>c.ar?1:0))>.5:false,
    startsHigh:T.bbox.y0<vp.height*.22,endsLow:T.bbox.y1>vp.height*.72,
    conf:cells.length?Math.round(avg(cells.map(c=>c.conf))):100,bbox:T.bbox};
}

/* ---------- كتابة XLSX ---------- */
const colName=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
async function buildXlsx(tables){
  const fonts=['<font><sz val="11"/><name val="Calibri"/></font>'],fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],borders=['<border><left/><right/><top/><bottom/><diagonal/></border>','<border><left style="thin"><color rgb="FF9AA4B2"/></left><right style="thin"><color rgb="FF9AA4B2"/></right><top style="thin"><color rgb="FF9AA4B2"/></top><bottom style="thin"><color rgb="FF9AA4B2"/></bottom><diagonal/></border>'];
  const numFmts=[],xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'],map=new Map();
  const nf=code=>{let i=numFmts.indexOf(code);if(i<0){numFmts.push(code);i=numFmts.length-1}return 164+i};
  const idx=(arr,x)=>{let i=arr.indexOf(x);if(i<0){arr.push(x);i=arr.length-1}return i};
  const style=(o)=>{
    const key=JSON.stringify(o);if(map.has(key))return map.get(key);
    const fid=idx(fonts,`<font>${o.b?'<b/>':''}${o.i?'<i/>':''}<sz val="${o.fs||11}"/><name val="Calibri"/></font>`);
    const flid=o.bg?idx(fills,`<fill><patternFill patternType="solid"><fgColor rgb="FF${o.bg.slice(1).toUpperCase()}"/><bgColor indexed="64"/></patternFill></fill>`):0;
    const nfid=o.nf?nf(o.nf):0;
    const al=`<alignment${o.h?` horizontal="${o.h}"`:''} vertical="center" wrapText="1"/>`;
    xfs.push(`<xf numFmtId="${nfid}" fontId="${fid}" fillId="${flid}" borderId="${o.bd?1:0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al}</xf>`);
    map.set(key,xfs.length-1);return xfs.length-1;
  };
  const sheets=[];
  tables.forEach((T,ti)=>{
    const R=T.rows.length,C=T.cols,mergedAway=new Set();
    for(const m of T.merges)for(let r=m.r;r<=m.r1;r++)for(let c=m.c;c<=m.c1;c++)if(r!=m.r||c!=m.c)mergedAway.add(r+','+c);
    let sd='';
    for(let r=0;r<R;r++){
      let cs='';
      for(let c=0;c<C;c++){
        const cell=T.rows[r][c]||{text:''},ref=colName(c)+(r+1);
        const tp=typed(cell.text),base={b:cell.b||undefined,i:cell.i||undefined,fs:cell.fs?Math.max(6,Math.min(28,Math.round(cell.fs))):undefined,bg:cell.bg||undefined,bd:T.bordered||undefined};
        const h=cell.align||(tp.t=='n'||tp.t=='c'||tp.t=='p'?'right':undefined);
        if(mergedAway.has(r+','+c)){cs+=`<c r="${ref}" s="${style({...base,h})}"/>`;continue}
        if(tp.t=='e'){cs+=(base.bg||base.bd)?`<c r="${ref}" s="${style({...base,h})}"/>`:'';continue}
        if(tp.t=='n'){const dec=Math.min(tp.dec,6);cs+=`<c r="${ref}" s="${style({...base,h,nf:(tp.grp?'#,##0':'0')+(dec?'.'+'0'.repeat(dec):'')})}"><v>${tp.v}</v></c>`}
        else if(tp.t=='c'){const sym=tp.sym.length==1?tp.sym:'"'+tp.sym+' "',dec=Math.min(tp.dec,6),z='#,##0'+(dec?'.'+'0'.repeat(dec):'');cs+=`<c r="${ref}" s="${style({...base,h,nf:sym.startsWith('"')?`${sym}${z}`:`${sym}${z}`})}"><v>${tp.v}</v></c>`}
        else if(tp.t=='p'){const dec=Math.min(tp.dec,4);cs+=`<c r="${ref}" s="${style({...base,h,nf:'0'+(dec?'.'+'0'.repeat(dec):'')+'%'})}"><v>${tp.v}</v></c>`}
        else if(tp.t=='d')cs+=`<c r="${ref}" s="${style({...base,h:h||'right',nf:'yyyy-mm-dd'})}"><v>${tp.v}</v></c>`;
        else if(tp.t=='t')cs+=`<c r="${ref}" s="${style({...base,h:h||'right',nf:'hh:mm:ss'})}"><v>${tp.v}</v></c>`;
        else if(tp.t=='b')cs+=`<c r="${ref}" s="${style({...base,h:h||'center'})}" t="b"><v>${tp.v?1:0}</v></c>`;
        else if(tp.t=='l')cs+=`<c r="${ref}" s="${style({...base,h,fs:base.fs})}" t="str"><f>HYPERLINK("${xml(tp.url).replace(/"/g,'""')}","${xml(tp.v).replace(/"/g,'""')}")</f><v>${xml(tp.v)}</v></c>`;
        else cs+=`<c r="${ref}" s="${style({...base,h})}" t="inlineStr"><is><t xml:space="preserve">${xml(tp.v)}</t></is></c>`;
      }
      const ht=T.heights[r]&&T.bordered?` ht="${Math.max(15,Math.round(T.heights[r]*.75*10)/10)}" customHeight="1"`:'';
      sd+=`<row r="${r+1}"${ht}>${cs}</row>`;
    }
    const cols=T.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${Math.max(6,Math.min(60,Math.round(w/5.2*10)/10))}" customWidth="1"/>`).join('');
    const mc=T.merges.length?`<mergeCells count="${T.merges.length}">${T.merges.map(m=>`<mergeCell ref="${colName(m.c)}${m.r+1}:${colName(m.c1)}${m.r1+1}"/>`).join('')}</mergeCells>`:'';
    const name=(`جدول ${ti+1} (ص ${T.page}${T.pageEnd>T.page?'-'+T.pageEnd:''})`).replace(/[\\/?*\[\]:]/g,'');
    sheets.push({name:LANG=='en'?`Table ${ti+1} (p${T.page}${T.pageEnd>T.page?'-'+T.pageEnd:''})`:name,xml:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${T.rtl?' rightToLeft="1"':''}${ti==0?' tabSelected="1"':''}/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${sd}</sheetData>${mc}</worksheet>`});
  });
  const z=new JSZip();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${xml(s.name).slice(0,31)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>');
  z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${numFmts.length?`<numFmts count="${numFmts.length}">${numFmts.map((c,i)=>`<numFmt numFmtId="${164+i}" formatCode="${xml(c)}"/>`).join('')}</numFmts>`:''}<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  sheets.forEach((s,i)=>z.file(`xl/worksheets/sheet${i+1}.xml`,s.xml));
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',compression:'DEFLATE'});
}
const csvOf=T=>'\ufeff'+T.rows.map(r=>r.map(c=>{const t=(c.text||'').replace(/\r?\n/g,'\n');return /[",\n;]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t}).join(',')).join('\r\n');

/* ---------- معاينة قبل التصدير ---------- */
function previewTables(tables,name){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='px';
    const rows=T=>T.rows.map(r=>'<tr>'+r.map((c,ci)=>`<td contenteditable="true" class="${c.conf<70?'lo':''}" title="${c.conf<100?c.conf+'%':''}">${xml(c.text).replace(/\n/g,'<br>')}</td>`).join('')+'</tr>').join('');
    d.innerHTML=`<div class="pxh"><b>معاينة الجداول</b><small>${tables.length} جدول · ${name}</small></div><div class="pxb">`+tables.map((T,i)=>`<section><label class="pxt"><input type="checkbox" data-i="${i}" checked><span>جدول ${i+1} · صفحة ${T.page}${T.pageEnd>T.page?'-'+T.pageEnd:''} · ${T.rows.length}×${T.cols} · ثقة ${T.conf}%</span></label><div class="pxs"><table>${rows(T)}</table></div></section>`).join('')+`</div><div class="pxf"><small>الخلايا الحمراء ثقتها منخفضة، اضغط عليها لتصحيحها.</small><div><button class="btn" data-k="x">إلغاء</button><button class="btn pri" data-k="ok">تصدير المحدد</button></div></div>`;
    document.body.append(d);d.showModal();
    d.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
      let out=null;
      if(k=='ok'){out=[];d.querySelectorAll('section').forEach((s,i)=>{if(!s.querySelector('input').checked)return;const T=tables[i];const trs=[...s.querySelectorAll('tr')];trs.forEach((tr,r)=>[...tr.children].forEach((td,c)=>{T.rows[r][c].text=td.innerText.replace(/\u00a0/g,' ').trim()}));out.push(T)})}
      d.close();d.remove();res(out);
    });
  });
}

/* ---------- الأداة ---------- */
async function extractTables(doc,o,say,fname){
  const all=[];let w=null;
  try{
    for(let p=1;p<=doc.numPages;p++){
      say(`${fname}: صفحة ${p} من ${doc.numPages}`);
      const pg=await doc.getPage(p),vp=pg.getViewport({scale:1});
      let items=o.m=='ocr'?[]:await pageItemsX(pg,vp);
      let ocr=false;
      if(o.m=='ocr'||(o.m=='auto'&&items.reduce((n,i)=>n+i.s.trim().length,0)<8)){say(`صفحة ${p}: قراءة بالـ OCR`);w=w||await ocrWorker(o.l);items=await ocrItemsX(doc,p,vp,w);ocr=true}
      let G={H:[],V:[],fills:[]};if(!ocr)try{G=await pageGraphicsX(pg,vp)}catch(e){}
      const grids=gridTables(items,G,vp),loose=looseTables(items,vp,grids.map(g=>g.bbox));
      for(const T of [...grids,...loose].sort((a,b)=>a.bbox.y0-b.bbox.y0)){
        if(T.bbox.y1<vp.height*.05||T.bbox.y0>vp.height*.95)if(T.R<3)continue;   // رأس/تذييل
        const cells=buildCells(T,G.fills,vp,o.f=='1');
        if(!cells.some(c=>c.text))continue;
        all.push(toGrid(T,cells,p,vp));
      }
      pg.cleanup();
    }
  }finally{if(w)await w.terminate()}
  return mergeAcross(all);
}
window.extractTables=extractTables;

T.p2x={g:'تحويل',n:'PDF إلى Excel',d:'استخرج الجداول من ملف PDF كجداول Excel حقيقية: خلايا مدمجة، أرقام وتواريخ ونسب وعملات حقيقية، ودمج الجداول الممتدة على عدة صفحات. يدعم الملفات الممسوحة بالـ OCR.',acc:'application/pdf',
 o:[{k:'e',l:'صيغة التصدير',t:'select',c:[['xlsx','XLSX (Excel)'],['csv','CSV']]},
  {k:'m',l:'طريقة القراءة',t:'select',c:[['auto','تلقائي (OCR للصفحات الممسوحة)'],['text','نص الملف فقط'],['ocr','OCR لكل الصفحات']]},
  {k:'l',l:'لغة OCR',t:'select',c:[['ara+eng','عربي + إنجليزي'],['ara','عربي'],['eng','إنجليزي']]},
  {k:'v',l:'معاينة الجداول قبل التصدير',t:'select',c:[['1','نعم'],['0','لا، صدّر الكل مباشرة']]},
  {k:'f',l:'تصحيح الحروف العربية المتشابكة',t:'select',c:[['1','نعم'],['0','لا']]}],
 async run(fs,o,say){
  const out=[];
  for(const f of fs){
    const doc=await pdfOpen(await ab(f));let tables;
    try{tables=await extractTables(doc,o,say,f.name)}finally{await doc.destroy?.()}
    if(!tables.length){say(`${f.name}: لم يتم العثور على جداول، جرّب طريقة OCR`,'er');continue}
    if(o.v=='1'){tables=await previewTables(tables,f.name);if(!tables||!tables.length){say('تم الإلغاء');continue}}
    if(o.e=='csv'){
      if(tables.length==1)out.push({name:nm(f)+'.csv',data:new Blob([csvOf(tables[0])],{type:'text/csv'})});
      else{const z=new JSZip();tables.forEach((T,i)=>z.file(`${nm(f)}_table${i+1}.csv`,csvOf(T)));out.push({name:nm(f)+'_tables.zip',data:await z.generateAsync({type:'blob'})})}
    }else out.push({name:nm(f)+'.xlsx',data:await buildXlsx(tables)});
  }
  return out;
 }};
