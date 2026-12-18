/* أدوات إضافية: عارض، ترتيب الصفحات، علامة مائية، توقيع، OCR، حماية */
const pdfOpen=async data=>{
  const t=pdfjsLib.getDocument({data,fontExtraProperties:true,cMapUrl:'lib/cmaps/',cMapPacked:true,standardFontDataUrl:'lib/standard_fonts/'});
  t.onPassword=async(set,why)=>{const r=await ask({title:'الملف محمي',sub:why==2?'كلمة السر غير صحيحة، حاول مرة أخرى':'اكتب كلمة السر لفتحه',value:'',type:'password',label:'كلمة السر',buttons:[['ok','فتح',1],['x','إلغاء']]});r.k=='ok'?set(r.v):t.destroy()};
  return t.promise;
};
async function pageImage(doc,i,width){
  const pg=await doc.getPage(i),sc=width/pg.getViewport({scale:1}).width,vp=pg.getViewport({scale:sc}),c=document.createElement('canvas');
  c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;pg.cleanup();return c;
}

/* العارض: يرسم الصفحات الظاهرة فقط لتوفير الذاكرة */
const V={doc:null,io:null,zoom:1};
async function viewPdf(data,name){
  closeViewer();
  const doc=await pdfOpen(data);V.doc=doc;V.zoom=1;
  $('#v_name').textContent=name;$('#viewer').hidden=false;
  const box=$('#v_pages');box.style.setProperty('--z',1);
  V.io=new IntersectionObserver(es=>es.forEach(async e=>{
    const d=e.target;
    if(!e.isIntersecting){d.replaceChildren();d.dataset.on='';return}
    if(d.dataset.on)return;d.dataset.on=1;
    const c=await pageImage(doc,+d.dataset.n,Math.min(1600,innerWidth*devicePixelRatio*1.5));
    if(d.dataset.on){d.style.aspectRatio=c.width+'/'+c.height;d.replaceChildren(c)}
  }),{root:box,rootMargin:'600px'});
  for(let i=1;i<=doc.numPages;i++){const d=document.createElement('div');d.className='pg';d.dataset.n=i;box.append(d);V.io.observe(d)}
}
function closeViewer(){V.io?.disconnect();V.doc?.destroy();V.doc=V.io=null;$('#v_pages').replaceChildren();$('#viewer').hidden=true}
$('#v_close').onclick=closeViewer;
$('#v_in').onclick=()=>$('#v_pages').style.setProperty('--z',V.zoom=Math.min(3,V.zoom+.5));
$('#v_out').onclick=()=>$('#v_pages').style.setProperty('--z',V.zoom=Math.max(1,V.zoom-.5));

T.view={g:'PDF',n:'عارض PDF',d:'اعرض ملف PDF مع التكبير.',acc:'application/pdf',o:[],btn:'عرض الملف',
 async run(fs){await viewPdf(await ab(fs[0]),fs[0].name);return []}};

/* ترتيب الصفحات بالسحب والإفلات */
let org={file:null,pages:[]};
async function orgLoad(f){
  const box=$('#extra');if(org.file===f&&box.querySelector('.grid'))return;
  org={file:f,pages:[]};box.innerHTML='<p class="sub">جاري تجهيز الصفحات...</p>';
  if(!f){box.innerHTML='';return}
  const doc=await pdfOpen(await ab(f)),g=document.createElement('div');g.className='grid';
  box.replaceChildren(g);
  for(let i=1;i<=doc.numPages;i++){
    if(org.file!==f)break;
    const c=await pageImage(doc,i,180),d=document.createElement('div');d.className='th';d.dataset.i=i-1;d.dataset.r=0;
    d.innerHTML=`<img alt="" src="${c.toDataURL('image/jpeg',.7)}"><b>${i}</b><div><button data-t="r" aria-label="تدوير">⟳</button><span class="drag" aria-label="اسحب للترتيب">✥</span><button data-t="x" aria-label="حذف">✕</button></div>`;
    g.append(d);c.width=c.height=0;
  }
  await doc.destroy();
  g.onclick=e=>{
    const t=e.target.dataset.t,d=e.target.closest('.th');if(!t)return;
    if(t=='x'){if(g.children.length>1)d.remove();return}
    d.dataset.r=(+d.dataset.r+90)%360;d.querySelector('img').style.transform=`rotate(${d.dataset.r}deg)`;
  };
  g.onpointerdown=e=>{
    if(!e.target.classList.contains('drag'))return;
    const d=e.target.closest('.th');e.preventDefault();d.classList.add('moving');g.setPointerCapture(e.pointerId);
    g.onpointermove=m=>{
      const o=document.elementFromPoint(m.clientX,m.clientY)?.closest('.th');
      if(o&&o!==d&&o.parentNode===g)g.insertBefore(d,d.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING?o.nextSibling:o);
      if(m.clientY>innerHeight-120)scrollBy(0,14);else if(m.clientY<120)scrollBy(0,-14);
    };
    g.onpointerup=g.onpointercancel=()=>{d.classList.remove('moving');g.onpointermove=null};
  };
}
T.org={g:'تنظيم',n:'ترتيب الصفحات',d:'اسحب ✥ لإعادة الترتيب، ⟳ للتدوير، ✕ للحذف.',acc:'application/pdf',o:[],btn:'حفظ الترتيب الجديد',
 async run(fs){
  const th=[...document.querySelectorAll('.th')];if(org.file!==fs[0]||!th.length)throw Error('انتظر تجهيز الصفحات');
  const s=await ld(fs[0]),d=await sub(s,th.map(t=>+t.dataset.i));
  d.getPages().forEach((p,i)=>p.setRotation(degrees((p.getRotation().angle+ +th[i].dataset.r)%360)));
  return [{name:nm(fs[0])+'_ordered.pdf',data:await d.save()}];
}};

/* تحويل موضع "كما يراه المستخدم" إلى إحداثيات الصفحة مع مراعاة التدوير */
function place(pg,vx,vy){const {width:W,height:H}=pg.getSize(),r=((pg.getRotation().angle%360)+360)%360;
  return {r,x:r==90?W-vy:r==180?W-vx:r==270?vy:vx,y:r==90?vx:r==180?H-vy:r==270?H-vx:vy}}
const vsize=pg=>{const {width:W,height:H}=pg.getSize();return pg.getRotation().angle%180?[H,W]:[W,H]};

function textPng(text){
  const c=document.createElement('canvas'),x=c.getContext('2d'),font='800 96px Cairo, sans-serif';
  x.font=font;c.width=Math.ceil(x.measureText(text).width)+40;c.height=170;
  x.font=font;x.fillStyle='#4a5568';x.textAlign='center';x.textBaseline='middle';x.direction=/[\u0600-\u06FF]/.test(text)?'rtl':'ltr';
  x.fillText(text,c.width/2,85);return c.toDataURL('image/png');
}
T.wm={g:'تحسين',n:'علامة مائية',d:'أضف نصا (عربي أو إنجليزي) على كل الصفحات.',acc:'application/pdf',
 o:[{k:'t',l:'النص',t:'text',v:'Digitriex'},{k:'o',l:'الشفافية',t:'select',c:[['.15','خفيفة'],['.3','متوسطة'],['.5','واضحة']]},{k:'a',l:'الاتجاه',t:'select',c:[['45','مائل'],['0','أفقي']]}],
 async run(fs,o,say){if(!o.t.trim())throw Error('اكتب نص العلامة المائية');await document.fonts.load('800 96px Cairo',o.t);
  const png=textPng(o.t.trim()),out=[];
  for(const f of fs){const s=await ld(f),im=await s.embedPng(png);
   for(const pg of s.getPages()){const {width:W,height:H}=pg.getSize(),[vw]=vsize(pg),w=vw*.75,h=w*im.height/im.width,a=(pg.getRotation().angle+ +o.a)*Math.PI/180;
    pg.drawImage(im,{x:W/2-(w/2*Math.cos(a)-h/2*Math.sin(a)),y:H/2-(w/2*Math.sin(a)+h/2*Math.cos(a)),width:w,height:h,rotate:degrees(pg.getRotation().angle+ +o.a),opacity:+o.o})}
   out.push({name:nm(f)+'_watermark.pdf',data:await s.save()});say('تمت معالجة '+f.name)}
  return out;}};

let inked=false;
function signPad(){
  inked=false;
  $('#extra').innerHTML='<p class="sub">ارسم توقيعك في المربع (توقيع مرسوم، وليس شهادة رقمية معتمدة)</p><canvas id="pad" width="900" height="360"></canvas><button class="btn tel" id="clr">مسح التوقيع</button>';
  const c=$('#pad'),x=c.getContext('2d');x.lineWidth=7;x.lineCap=x.lineJoin='round';x.strokeStyle='#0b2a6b';
  const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...at(e));c.onpointermove=m=>{x.lineTo(...at(m));x.stroke();inked=true}};
  c.onpointerup=c.onpointercancel=()=>c.onpointermove=null;
  $('#clr').onclick=()=>{x.clearRect(0,0,c.width,c.height);inked=false};
}
T.sign={g:'تحسين',n:'توقيع إلكتروني',d:'ارسم توقيعك وضعه على الملف.',acc:'application/pdf',ui:signPad,
 o:[{k:'p',l:'الصفحة',t:'select',c:[['last','الأخيرة'],['first','الأولى'],['all','كل الصفحات']]},{k:'x',l:'المكان أسفل الصفحة',t:'select',c:[['l','اليسار'],['c','المنتصف'],['r','اليمين']]}],
 async run(fs,o,say){if(!inked)throw Error('ارسم التوقيع أولا');const png=$('#pad').toDataURL('image/png'),out=[];
  for(const f of fs){const s=await ld(f),im=await s.embedPng(png),P=s.getPages();
   for(const pg of o.p=='all'?P:[o.p=='first'?P[0]:P.at(-1)]){const [vw]=vsize(pg),w=vw*.3,h=w*.4,q=place(pg,o.x=='l'?30:o.x=='c'?(vw-w)/2:vw-w-30,30);
    pg.drawImage(im,{x:q.x,y:q.y,width:w,height:h,rotate:degrees(q.r)})}
   out.push({name:nm(f)+'_signed.pdf',data:await s.save()});say('تمت معالجة '+f.name)}
  return out;}};

/* OCR عربي وإنجليزي بدون إنترنت */
const ocrWorker=lang=>{const u=p=>new URL(p,location.href).href;return Tesseract.createWorker(lang,1,{workerPath:u('lib/tess/worker.min.js'),corePath:u('lib/tess/'),langPath:u('lib/tess/lang'),gzip:false,cacheMethod:'none',workerBlobURL:false})};
async function ocrRun(sources,lang,say){
  const w=await ocrWorker(lang);
  try{
    let text='';
    const read=async(img,label)=>{say('قراءة '+label);text+=(await w.recognize(img)).data.text+'\n'};
    for(const f of sources){
      if(f.type.startsWith('image/'))await read(f,f.name);
      else{const doc=await pdfOpen(await ab(f));for(let i=1;i<=doc.numPages;i++){const c=await pageImage(doc,i,1800);await read(c,`${f.name} صفحة ${i}`);c.width=c.height=0}await doc.destroy()}
    }
    return text.trim();
  }finally{await w.terminate()}
}
T.ocr={g:'تحويل',n:'استخراج النص OCR',d:'اقرأ النص من صورة أو PDF ممسوح. الدقة تعتمد على وضوح الصورة.',acc:'image/*,application/pdf',btn:'استخرج النص',
 o:[{k:'l',l:'اللغة',t:'select',c:[['ara+eng','عربي + إنجليزي'],['ara','عربي'],['eng','إنجليزي']]}],
 async run(fs,o,say){
  const text=await ocrRun(fs,o.l,say);if(!text)throw Error('لم يتم العثور على نص');
  $('#extra').innerHTML='<textarea id="txt" dir="auto" rows="12"></textarea><button class="btn" id="cp">نسخ النص</button><button class="btn tel" id="st">حفظ كملف TXT</button>';
  $('#txt').value=text;
  $('#cp').onclick=()=>{$('#txt').select();document.execCommand('copy');$('#cp').textContent='تم النسخ ✓'};
  $('#st').onclick=()=>dl(new Blob([$('#txt').value],{type:'text/plain'}),nm(fs[0])+'.txt').then(()=>$('#st').textContent='تم الحفظ ✓',e=>say(e.message,'er'));
  return [];}};

/* كلمة السر: التنفيذ في أندرويد (PdfBox) */
let cryptDone=null;
window.onCrypt=(ok,msg)=>cryptDone?.(ok,msg);
async function crypt(f,password,lock){
  if(!A?.tmpBegin)throw Error('متاح داخل تطبيق أندرويد فقط');
  if(!A.tmpBegin())throw Error('تعذر تجهيز الملف');
  for(let i=0;i<f.size;i+=393216)if(!A.chunk(await b64(f.slice(i,i+393216))))throw Error('تعذر الكتابة');
  await new Promise((res,rej)=>{cryptDone=(ok,m)=>ok?res():rej(Error(m));A.crypt(nm(f)+(lock?'_locked':'_unlocked')+'.pdf',password,lock)});
}
const cryptTool=(lock,n,d)=>({g:'أمان',n,d,acc:'application/pdf',o:[{k:'p',l:'كلمة السر',t:'password',v:''}],
 async run(fs,o,say){if(!o.p||(lock&&o.p.length<4))throw Error(lock?'كلمة السر 4 حروف على الأقل':'اكتب كلمة السر الحالية');
  for(const f of fs){await crypt(f,o.p,lock);say('تم حفظ النسخة الجديدة من '+f.name,'ok')}
  return [];}});
T.lock=cryptTool(true,'حماية بكلمة سر','شفّر الملف بكلمة سر (AES). احتفظ بها لأنه لا يمكن استرجاعها.');
T.unlock=cryptTool(false,'إزالة كلمة السر','احفظ نسخة بدون كلمة سر، ويجب أن تعرف كلمة السر الحالية.');

/* ربط الأدوات الجديدة بالواجهة */
{const order=['scan','view','img','p2i','ocr','mrg','spl','org','ext','del','rot','num','wm','sign','cmp','lock','unlock'];
 const c={...T};for(const k in T)delete T[k];order.forEach(k=>T[k]=c[k]);
 T.scan.g='تصوير';T.view.g='تصوير';}
buildNav();
$('#op').insertAdjacentHTML('afterend','<div id="extra"></div>');
const openBase=open;
open=k=>{
  const busy=$('#go').disabled;openBase(k);if(busy)return;
  $('#extra').innerHTML='';org.file=null;
  const t=T[k];if(t.btn)$('#go').textContent=t.btn;
  t.ui?.();if(k=='org'&&files[0])orgLoad(files[0]);
};
const listBase=list;
list=()=>{listBase();if(id=='org')orgLoad(files[0]).catch(e=>say(e.message,'er'))};
const backBase=window.goBack;
window.goBack=()=>{if(!$('#viewer').hidden){closeViewer();return true}return backBase()};

const paintMode=()=>$('#mode').innerHTML=icon(document.documentElement.dataset.theme=='dark'?'sun':'moon');
$('#mode').onclick=()=>theme(document.documentElement.dataset.theme=='dark'?'light':'dark');
new MutationObserver(paintMode).observe(document.documentElement,{attributeFilter:['data-theme']});paintMode();
