/* PDF إلى Word (DOCX): يحافظ على الخطوط والفقرات والمحاذاة والصور، ويصحح أخطاء الحروف العربية المتشابكة */
const AR_RE=/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const PF_RE=/[\uFB50-\uFDFF\uFE70-\uFEFF]+/g;

/* ---- تصحيح العربية ----
   السبب الشائع: حرف "لا" (لام+ألف) يُحفظ في PDF كرمز واحد، وعند استخراج النص ينقلب ترتيبه فتظهر
   "ال" بدل "لا" و"اال" بدل "الا" و"خالل" بدل "خلال" و"اآلن" بدل "الآن". */
const FIX_STEMS={'خالل':'خلال','هالل':'هلال','مالحظة':'ملاحظة','مالحظات':'ملاحظات','مالحظ':'ملاحظ','عالقة':'علاقة','عالقات':'علاقات','عالج':'علاج','عالمة':'علامة','عالمات':'علامات','بالد':'بلاد','مالبس':'ملابس','استقالل':'استقلال','سالمة':'سلامة','إسالم':'إسلام','إسالمي':'إسلامي','إسالمية':'إسلامية','أخالق':'أخلاق','أوال':'أولا','كامال':'كاملا','محالت':'محلات','إشارة':'إشارة','اتصاالت':'اتصالات','االت':'الات','أشكال':'أشكال','تعامل':'تعامل','مثال':'مثال','إجمالي':'إجمالي','أهال':'أهلا','سهال':'سهلا','شكرا':'شكرا','تالميذ':'تلاميذ','تالي':'تالي','الحقا':'لاحقا','الحق':'الحق','حاال':'حالا','فعال':'فعلا','قبال':'قبلا','بدال':'بدلا','مجددا':'مجددا','نهائيا':'نهائيا','طبعا':'طبعا','سالح':'سلاح','أسالك':'أسلاك','ظالل':'ظلال','جالل':'جلال','كالسيكي':'كلاسيكي','كالسيك':'كلاسيك','فالتر':'فلاتر','فالتر':'فلاتر','بالستيك':'بلاستيك','بالغ':'بلاغ','بالغات':'بلاغات','طالب':'طلاب','طالبة':'طالبة','أطالق':'إطلاق','إطالق':'إطلاق','انطالق':'انطلاق','تواصال':'تواصلا'};
/* كلمات سليمة يجب تركها كما هي رغم أنها تحتوي "ال" */
const KEEP=new Set(['مثال','تالي','طالبة','إجمالي','أشكال','تعامل','إشارة','شكرا','مجددا','نهائيا','طبعا','الحق']);
const AL_ONLY={'سالم':'سلام','كالم':'كلام','نظام':'نظام','أمان':'أمان','سالمة':'سلامة','جالل':'جلال','كالسيكي':'كلاسيكي'};
const SUF=['','ه','ها','هم','هن','ك','كم','نا','ني','ات','ين','ون','ي','ة','ا'];
function fixWord(w){
  if(w.length<2)return w;
  const m=w.match(/^([وف]?[بكل]?)(.*)$/),p=m[1],c=m[2];
  /* كلمات منفردة */
  if(/^[وفك]?$/.test(p)&&c==='ال')return p+'لا';           // ال، وال، فال، كال
  if(/^[وف]?$/.test(p)&&/^[اأإ]ال$/.test(c))return p+(c[0]=='أ'?'ألا':'إلا');  // اال، أال، إال
  if(/^[وف]?$/.test(p)&&/^أل(?:ن(?:ه|ها|هم|هن|ك|ني|نا|ما)?)$/.test(c))return p+'لأ'+c.slice(2);   // ألن → لأن
  /* قاموس الأخطاء الشائعة، مع دعم "ال" التعريف واللواحق */
  for(const [pre,rest] of [['',w],['ال',w.startsWith('ال')?w.slice(2):null],['وال',w.startsWith('وال')?w.slice(3):null],['بال',w.startsWith('بال')?w.slice(3):null],['لل',w.startsWith('لل')?w.slice(2):null],['و',w.startsWith('و')?w.slice(1):null],['ب',w.startsWith('ب')?w.slice(1):null],['ل',w.startsWith('ل')?w.slice(1):null],['ف',w.startsWith('ف')?w.slice(1):null]]){
    if(rest==null)continue;
    for(const s of SUF){
      if(s&&!rest.endsWith(s))continue;
      const stem=s?rest.slice(0,-s.length):rest;
      if(KEEP.has(stem))continue;
      if(FIX_STEMS[stem]&&FIX_STEMS[stem]!==stem)return pre+FIX_STEMS[stem]+s;
      if(pre.endsWith('ال')&&AL_ONLY[stem]&&AL_ONLY[stem]!==stem)return pre+AL_ONLY[stem]+s;
    }
  }
  return w;
}
function fixArabic(s){
  if(!AR_RE.test(s))return s;
  s=s.replace(PF_RE,x=>x.normalize('NFKC'));
  s=s.replace(/ا([أإآ])ل/g,'ال$1');           // األمر → الأمر ، اإلنسان → الإنسان ، اآلن → الآن
  return s.replace(/[\u0621-\u064A]+/g,fixWord);
}
window.fixArabic=fixArabic;

/* ---- الخطوط ---- */
const wordFont=(name,ar)=>{
  const n=(name||'').replace(/^[A-Z]{6}\+/,'').toLowerCase();
  if(/times/.test(n))return 'Times New Roman';
  if(/arial|helvet/.test(n))return 'Arial';
  if(/calibri/.test(n))return 'Calibri';
  if(/tahoma/.test(n))return 'Tahoma';
  if(/courier|mono/.test(n))return 'Courier New';
  if(/cambria/.test(n))return 'Cambria';
  if(/segoe/.test(n))return 'Segoe UI';
  if(/verdana/.test(n))return 'Verdana';
  if(/traditional|naskh|simplified|majalla|sakkal/.test(n))return 'Traditional Arabic';
  return ar?'Arial':'Calibri';
};
const xml=s=>String(s).replace(/[&<>"\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,c=>c=='&'?'&amp;':c=='<'?'&lt;':c=='>'?'&gt;':c=='"'?'&quot;':'');

/* ---- استخراج الكتل من صفحة PDF (نص حقيقي) ---- */
async function textBlocks(pg,vp,fix){
  const [tc]=await Promise.all([pg.getTextContent({normalizeWhitespace:false}),pg.getOperatorList().catch(()=>null)]);
  const fonts={};
  for(const k in tc.styles){try{const f=pg.commonObjs.get(k);fonts[k]=(f?.name||f?.fallbackName||'')+(f?.bold?' Bold':'')+(f?.italic?' Italic':'')}catch(e){fonts[k]=''}}
  const its=[];
  for(const i of tc.items){
    if(typeof i.str!=='string'||!i.str.length||!i.transform)continue;
    const fs=Math.hypot(i.transform[0],i.transform[1])||i.height||10,name=fonts[i.fontName]||tc.styles[i.fontName]?.fontFamily||'';
    its.push({s:i.str,x:i.transform[4],y:vp.height-i.transform[5],fs,w:i.width||0,font:name,
      b:/bold|black|heavy|semibold|demi/i.test(name),i:/italic|oblique/i.test(name)});
  }
  its.sort((a,b)=>a.y-b.y||a.x-b.x);
  /* الأسطر */
  const lines=[];
  for(const it of its){
    const L=lines.find(l=>Math.abs(l.y-it.y)<=Math.max(l.fs,it.fs)*.45);
    if(L){L.its.push(it);L.fs=Math.max(L.fs,it.fs)}else lines.push({y:it.y,fs:it.fs,its:[it]});
  }
  for(const L of lines){
    const txt=L.its.map(i=>i.s).join('');
    const ar=(txt.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g)||[]).length,la=(txt.match(/[A-Za-z]/g)||[]).length;
    L.rtl=ar>la;
    L.its.sort((a,b)=>L.rtl?b.x-a.x:a.x-b.x);
    L.x0=Math.min(...L.its.map(i=>i.x));L.x1=Math.max(...L.its.map(i=>i.x+i.w));
    const runs=[];let prev=null;
    for(const it of L.its){
      let t=it.s;
      if(prev){
        const gap=L.rtl?prev.x-(it.x+it.w):it.x-(prev.x+prev.w);
        if(gap>it.fs*.18&&!/\s$/.test(runs.at(-1).t)&&!/^\s/.test(t))runs.at(-1).t+=' ';
      }
      const last=runs.at(-1),sz=Math.round(it.fs*2)/2;
      if(last&&last.b==it.b&&last.i==it.i&&Math.abs(last.sz-sz)<.6&&last.font==it.font)last.t+=t;
      else runs.push({t,b:it.b,i:it.i,sz,font:it.font});
      prev=it;
    }
    L.runs=runs;
  }
  const content=lines.length?{x0:Math.min(...lines.map(l=>l.x0)),x1:Math.max(...lines.map(l=>l.x1))}:{x0:0,x1:vp.width};
  const cw=Math.max(1,content.x1-content.x0);
  /* الفقرات */
  const paras=[];let cur=null;
  for(const L of lines){
    const empty=!L.runs.some(r=>r.t.trim());if(empty)continue;
    const center=(L.x0+L.x1)/2,centered=Math.abs(center-vp.width/2)<vp.width*.03&&(L.x1-L.x0)<cw*.85&&(L.x0-content.x0)>vp.width*.05;
    if(cur&&!cur.centered&&!centered){
      const gap=L.y-cur.last.y,edge=L.rtl?Math.abs(L.x1-cur.last.x1):Math.abs(L.x0-cur.last.x0),prevFull=(cur.last.x1-cur.last.x0)>=cw*.72;
      if(gap>0&&gap<L.fs*1.75&&L.rtl==cur.last.rtl&&Math.abs(L.fs-cur.last.fs)<1.3&&prevFull&&edge<L.fs*3.2){
        const lr=cur.runs.at(-1);if(lr&&!/[\s-]$/.test(lr.t))lr.t+=' ';
        cur.runs.push(...L.runs.map(r=>({...r})));cur.last=L;continue;
      }
    }
    cur={type:'p',rtl:L.rtl,centered,first:L,last:L,y:L.y,runs:L.runs.map(r=>({...r}))};paras.push(cur);
  }
  const blocks=[];
  let prevEnd=null;
  for(const p of paras){
    const f=p.first,l=p.last;
    let jc='';
    if(p.centered)jc='center';
    else if(!p.rtl&&f.x0>content.x0+cw*.4&&l.x1>=content.x1-vp.width*.04)jc='right';
    else if(p.rtl&&f.x1<content.x1-cw*.4&&l.x0<=content.x0+vp.width*.04)jc='left';
    const ind=!p.rtl&&!jc&&f.x0-content.x0>f.fs*1.5?Math.round((f.x0-content.x0)*20):0;
    const before=prevEnd==null?Math.max(0,f.y-f.fs-30):Math.max(0,f.y-prevEnd-f.fs*1.15);
    for(const r of p.runs){r.t=fix?fixArabic(r.t):r.t;r.font=wordFont(r.font,AR_RE.test(r.t))}
    blocks.push({type:'p',y:f.y,rtl:p.rtl,jc,ind,before:Math.min(Math.round(before*20),1200),runs:p.runs});
    prevEnd=l.y;
  }
  return {blocks,content,chars:its.reduce((n,i)=>n+i.s.trim().length,0)};
}

/* ---- الصور المضمّنة في الصفحة ---- */
async function imageBlocks(pg,vp,textChars){
  const out=[];
  let ops;try{ops=await pg.getOperatorList()}catch(e){return out}
  const O=pdfjsLib.OPS,U=pdfjsLib.Util;
  let m=[1,0,0,1,0,0];const st=[];
  for(let k=0;k<ops.fnArray.length&&out.length<30;k++){
    const f=ops.fnArray[k],a=ops.argsArray[k];
    if(f===O.save)st.push(m.slice());
    else if(f===O.restore)m=st.pop()||[1,0,0,1,0,0];
    else if(f===O.transform)m=U.transform(m,a);
    else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintImageXObjectRepeat){
      const t=U.transform(vp.transform||[1,0,0,-1,0,vp.height],m),tl=[t[2]+t[4],t[3]+t[5]],w=Math.hypot(t[0],t[1]),h=Math.hypot(t[2],t[3]);
      if(w<24||h<24)continue;
      if(w*h>vp.width*vp.height*.8&&textChars>20)continue;   // خلفية ممسوحة تحتها نص، لا نكررها
      let img=f===O.paintInlineImageXObject?a[0]:await new Promise(r=>{const t=setTimeout(()=>r(null),1500);try{(String(a[0]).startsWith("g_")?pg.commonObjs:pg.objs).get(a[0],v=>{clearTimeout(t);r(v)})}catch(e){clearTimeout(t);r(null)}});
      if(!img)continue;
      const png=await imgToBytes(img);if(!png)continue;
      out.push({type:'img',y:tl[1],x:tl[0],w,h,...png});
    }
  }
  return out;
}
async function imgToBytes(img){
  try{
    const c=document.createElement('canvas');let W=img.width,H=img.height;if(!W||!H)return null;
    const sc=Math.min(1,1400/W);c.width=Math.round(W*sc);c.height=Math.round(H*sc);const x=c.getContext('2d');
    if(img.bitmap){x.drawImage(img.bitmap,0,0,c.width,c.height)}
    else if(img.data){
      const t=document.createElement('canvas');t.width=W;t.height=H;const d=new ImageData(W,H),s=img.data;
      if(img.kind==3||s.length>=W*H*4){d.data.set(s.subarray?s.subarray(0,W*H*4):s)}
      else if(img.kind==2||s.length>=W*H*3){for(let i=0,j=0;i<W*H;i++){d.data[j++]=s[i*3];d.data[j++]=s[i*3+1];d.data[j++]=s[i*3+2];d.data[j++]=255}}
      else{const rb=Math.ceil(W/8);for(let r=0;r<H;r++)for(let q=0;q<W;q++){const v=(s[r*rb+(q>>3)]>>(7-(q&7)))&1?255:0,j=(r*W+q)*4;d.data[j]=d.data[j+1]=d.data[j+2]=v;d.data[j+3]=255}}
      t.getContext('2d').putImageData(d,0,0);x.drawImage(t,0,0,c.width,c.height);t.width=t.height=0;
    }else return null;
    const b=await blob(c,'image/jpeg',.88);const r={bytes:new Uint8Array(await b.arrayBuffer()),ext:'jpeg'};c.width=c.height=0;return r;
  }catch(e){return null}
}

/* ---- OCR: صفحة ممسوحة ---- */
async function ocrBlocks(doc,i,vp,w){
  const c=await pageImage(doc,i,1800),k=vp.width/c.width;
  const d=(await w.recognize(c)).data;c.width=c.height=0;
  let ps=(d.paragraphs||[]).filter(p=>p.text&&p.text.trim());
  if(!ps.length)ps=(d.text||'').split(/\n{2,}/).filter(t=>t.trim()).map(t=>({text:t,bbox:{y0:0,y1:0},lines:[]}));
  const blocks=[];let chars=0;
  for(const p of ps){
    const text=p.text.replace(/\s*\n\s*/g,' ').trim();chars+=text.length;
    const ar=(text.match(/[\u0600-\u06FF]/g)||[]).length,la=(text.match(/[A-Za-z]/g)||[]).length,rtl=ar>la;
    const L=p.lines&&p.lines[0],lh=L?(L.bbox.y1-L.bbox.y0)*k:14;
    blocks.push({type:'p',y:p.bbox.y0*k,rtl,jc:'',ind:0,before:160,runs:[{t:fixArabic(text),b:false,i:false,sz:Math.max(9,Math.min(26,Math.round(lh/1.3))),font:wordFont('',rtl)}]});
  }
  return {blocks,content:{x0:40,x1:vp.width-40},chars};
}

/* ---- بناء ملف DOCX ---- */
function docxBuild(pages,opt){
  const files=[];let rid=10,imgId=1;
  const pw=Math.round(pages[0].w*20),ph=Math.round(pages[0].h*20);
  const mL=Math.round(Math.max(36,Math.min(90,Math.min(...pages.map(p=>p.content?.x0??36))))*20);
  const body=[];
  const par=(inner,o={})=>`<w:p><w:pPr>${o.brk?'<w:pageBreakBefore/>':''}${o.rtl?'<w:bidi/>':''}<w:spacing w:before="${o.before||0}" w:after="0" w:line="240" w:lineRule="auto"/>${o.ind?`<w:ind w:left="${o.ind}"/>`:''}${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${inner}</w:p>`;
  const run=r=>{const hp=Math.max(12,Math.round(r.sz*2)),f=xml(r.font),rtl=AR_RE.test(r.t);
    return `<w:r><w:rPr><w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>${r.b?'<w:b/><w:bCs/>':''}${r.i?'<w:i/><w:iCs/>':''}<w:sz w:val="${hp}"/><w:szCs w:val="${hp}"/>${rtl?'<w:rtl/>':''}</w:rPr><w:t xml:space="preserve">${xml(r.t)}</w:t></w:r>`};
  const pic=(im,maxW)=>{
    const id=rid++,n=imgId++;files.push({name:`word/media/image${n}.${im.ext}`,data:im.bytes});rels.push(`<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${n}.${im.ext}"/>`);
    let w=im.w,h=im.h;if(w>maxW){h=h*maxW/w;w=maxW}
    const cx=Math.round(w*12700),cy=Math.round(h*12700);
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.${im.ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`};
  const rels=[`<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`];
  pages.forEach((P,pi)=>{
    let first=true;const brk=()=>{const b=pi>0&&first;first=false;return b};
    if(P.full){body.push(par(pic(P.full,P.w-0),{brk:brk()}));return}
    const maxW=Math.max(100,P.w-mL/10);
    const bl=[...P.blocks].sort((a,b)=>a.y-b.y);
    for(const b of bl){
      if(b.type=='img'){
        const jc=Math.abs(b.x+b.w/2-P.w/2)<P.w*.08?'center':'';
        body.push(par(pic({bytes:b.bytes,ext:b.ext,w:b.w,h:b.h},maxW),{brk:brk(),jc,before:80}));
      }else body.push(par(b.runs.map(run).join(''),{brk:brk(),rtl:b.rtl,jc:b.jc,ind:b.ind,before:b.before}));
    }
    if(first)body.push(par('',{brk:pi>0}));
  });
  const full=pages.some(p=>p.full);
  const sect=`<w:sectPr><w:pgSz w:w="${pw}" w:h="${ph}"/><w:pgMar w:top="${full?0:1000}" w:right="${full?0:mL}" w:bottom="${full?0:900}" w:left="${full?0:mL}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body.join('')}${sect}</w:body></w:document>`;
  const z=new JSZip();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels.join('')+'</Relationships>');
  z.file('word/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>');
  z.file('word/document.xml',doc);
  files.forEach(f=>z.file(f.name,f.data));
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
}
window.docxBuild=docxBuild;

T.p2w={g:'تحويل',n:'PDF إلى Word',d:'حوّل ملف PDF إلى مستند Word قابل للتعديل مع الحفاظ على الخطوط والفقرات والمحاذاة والصور. يدعم العربية والإنجليزية وأي لغة أخرى.',acc:'application/pdf',
 o:[{k:'m',l:'طريقة التحويل',t:'select',c:[['auto','تلقائي: نص قابل للتعديل، وOCR للصفحات الممسوحة'],['text','نص قابل للتعديل فقط'],['ocr','OCR لكل الصفحات (للملفات الممسوحة أو عند ظهور أخطاء في الحروف)'],['img','مطابق للأصل تمامًا: صور الصفحات (غير قابل للتعديل)']]},
  {k:'l',l:'لغة القراءة (OCR)',t:'select',c:[['ara+eng','عربي + إنجليزي'],['ara','عربي'],['eng','إنجليزي']]},
  {k:'f',l:'تصحيح الحروف العربية المتشابكة (لا / الا / الآن)',t:'select',c:[['1','نعم'],['0','لا']]}],
 async run(fs,o,say){
  const out=[];
  for(const f of fs){
    const doc=await pdfOpen(await ab(f));let w=null;
    try{
      const pages=[];
      for(let i=1;i<=doc.numPages;i++){
        say(`${f.name}: صفحة ${i} من ${doc.numPages}`);
        const pg=await doc.getPage(i),vp=pg.getViewport({scale:1}),P={w:vp.width,h:vp.height};
        if(o.m=='img'){
          const c=await pageImage(doc,i,1600),b=await blob(c,'image/jpeg',.9);
          P.full={bytes:new Uint8Array(await b.arrayBuffer()),ext:'jpeg',w:vp.width,h:vp.height-2};c.width=c.height=0;
        }else{
          let r={blocks:[],content:{x0:36,x1:vp.width-36},chars:0};
          if(o.m!='ocr')r=await textBlocks(pg,vp,o.f=='1');
          if(o.m=='ocr'||(o.m=='auto'&&r.chars<8)){
            say(`صفحة ${i}: قراءة النص بالـ OCR`);
            w=w||await ocrWorker(o.l);
            r=await ocrBlocks(doc,i,vp,w);
          }else if(o.m!='ocr'){try{r.blocks.push(...await imageBlocks(pg,vp,r.chars))}catch(e){}}
          P.blocks=r.blocks;P.content=r.content;
          if(!r.blocks.length)say(`صفحة ${i}: لا يوجد نص قابل للاستخراج، جرّب طريقة OCR`,'er');
        }
        pg.cleanup();pages.push(P);
      }
      say('جاري إنشاء ملف Word...');
      out.push({name:nm(f)+'.docx',data:await docxBuild(pages,o)});
    }finally{await doc.destroy?.();if(w)await w.terminate()}
  }
  return out;
 }};
