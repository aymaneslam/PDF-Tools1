const {PDFDocument,degrees,StandardFonts,rgb}=PDFLib;
pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
const $=s=>document.querySelector(s);
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const nm=f=>f.name.replace(/\.[^.]+$/,'');
const ab=f=>f.arrayBuffer();
const ld=async f=>{try{return await PDFDocument.load(await ab(f))}catch(e){throw Error(/encrypt/i.test(e.message)?f.name+' محمي بكلمة سر ولا يمكن تعديله':'تعذر قراءة '+f.name)}};
const blob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
const all=n=>[...Array(n).keys()];
function parts(s,n){
  if(!s||!s.trim())return [all(n)];
  const g=[];
  s.split(/[,،]/).forEach(p=>{
    const m=p.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if(!m)throw Error('صيغة الصفحات غير صحيحة: '+p);
    let a=+m[1],b=+(m[2]||m[1]);if(a>b)[a,b]=[b,a];
    const r=[];for(let i=a;i<=b;i++)if(i<=n&&i>=1)r.push(i-1);
    if(r.length)g.push(r);
  });
  if(!g.length)throw Error('لا توجد صفحات مطابقة داخل الملف');
  return g;
}
const rng=(s,n)=>parts(s,n).flat();
async function sub(s,idx){const d=await PDFDocument.create();(await d.copyPages(s,idx)).forEach(p=>d.addPage(p));return d}
async function toPng(f){const b=await createImageBitmap(f),c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);b.close();return (await blob(c,'image/png')).arrayBuffer()}
/* اتجاه صورة JPEG من بيانات EXIF (صور الموبايل) */
async function rotatedJpg(f){
  const v=new DataView(await f.slice(0,131072).arrayBuffer());
  for(let p=2;p+18<v.byteLength&&v.getUint8(p)==255;p+=2+v.getUint16(p+2)){
    if(v.getUint16(p)!=0xFFE1||v.getUint32(p+4)!=0x45786966)continue;
    const t=p+10,le=v.getUint16(t)==0x4949,d=t+v.getUint32(t+4,le);
    for(let i=0;i<v.getUint16(d,le);i++){const e=d+2+i*12;if(v.getUint16(e,le)==274)return v.getUint16(e+8,le)>1}
  }
  return false;
}
async function toJpg(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);b.close();const r=await(await blob(c,'image/jpeg',.92)).arrayBuffer();c.width=c.height=0;return r}
async function eachPage(f,scale,cb){
  const p=await pdfjsLib.getDocument({data:await ab(f),cMapUrl:'lib/cmaps/',cMapPacked:true,standardFontDataUrl:'lib/standard_fonts/'}).promise;
  for(let i=1;i<=p.numPages;i++){
    const pg=await p.getPage(i),vp=pg.getViewport({scale}),c=document.createElement('canvas');
    c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
    await cb(c,i,p.numPages);
    c.width=c.height=0;pg.cleanup();
  }
  await p.destroy();
}
const PR={k:'r',l:'الصفحات (مثال: 1-3,5)',t:'text',v:''};
const T={
img:{g:'تحويل',n:'صور إلى PDF',d:'حوّل الصور إلى ملف PDF واحد أو عدة ملفات.',acc:'image/*',
 o:[{k:'g',l:'عدد الصور في كل ملف PDF',t:'number',v:1}],
 async run(fs,o,say){const g=Math.max(1,+o.g||1),out=[];
  for(let i=0;i<fs.length;i+=g){const d=await PDFDocument.create();
   for(const f of fs.slice(i,i+g)){let im;
    if(f.type=='image/jpeg')im=await d.embedJpg(await rotatedJpg(f)?await toJpg(f):await ab(f));
    else if(f.type=='image/png')im=await d.embedPng(await ab(f));
    else im=await d.embedPng(await toPng(f));
    d.addPage([im.width,im.height]).drawImage(im,{x:0,y:0,width:im.width,height:im.height});}
   out.push({name:nm(fs[i])+'_combined.pdf',data:await d.save()});say('تم تجهيز '+out.at(-1).name);}
  return out;}},
p2i:{g:'تحويل',n:'PDF إلى صور',d:'استخرج كل صفحة من ملف PDF كصورة.',acc:'application/pdf',
 o:[{k:'f',l:'صيغة الصور',t:'select',c:[['png','PNG (جودة عالية)'],['jpeg','JPG (حجم أصغر)']]}],
 async run(fs,o,say){const out=[],ext=o.f=='jpeg'?'jpg':'png';
  for(const f of fs){await eachPage(f,innerWidth<760?1.5:2,async(c,i,n)=>{out.push({name:`${nm(f)}_page_${i}.${ext}`,data:await blob(c,'image/'+o.f,.92)});say(`${f.name}: صفحة ${i} من ${n}`)})}
  return out;}},
mrg:{g:'تنظيم',n:'دمج ملفات PDF',d:'ادمج عدة ملفات في ملف واحد. رتّب الملفات بالأسهم.',acc:'application/pdf',o:[],
 async run(fs,o,say){const d=await PDFDocument.create();
  for(const f of fs){const s=await ld(f);(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p));say('تمت إضافة '+f.name)}
  return [{name:'merged.pdf',data:await d.save()}];}},
spl:{g:'تنظيم',n:'تقسيم PDF',d:'قسّم الملف إلى صفحات منفصلة أو إلى أجزاء حسب نطاقات.',acc:'application/pdf',
 o:[{k:'m',l:'طريقة التقسيم',t:'select',c:[['each','كل صفحة في ملف مستقل'],['n','كل عدد معين من الصفحات'],['rng','حسب نطاقات أحددها']]},{k:'n',l:'عدد الصفحات في كل جزء',t:'number',v:2},{k:'r',l:'النطاقات: كل نطاق يصبح ملفا (مثال: 1-3,4-6,9)',t:'text',v:''}],
 async run(fs,o,say){const out=[],c=Math.max(1,+o.n||1);
  if(o.m=='rng'&&!o.r.trim())throw Error('اكتب النطاقات أولا، مثل 1-3,4-6');
  for(const f of fs){const s=await ld(f),n=s.getPageCount();
   const G=o.m=='each'?all(n).map(i=>[i]):o.m=='n'?all(Math.ceil(n/c)).map(j=>all(n).slice(j*c,j*c+c)):parts(o.r,n);
   for(const g of G)out.push({name:`${nm(f)}_p${g[0]+1}${g.length>1?'-'+(g.at(-1)+1):''}.pdf`,data:await(await sub(s,g)).save()});
   say(`${f.name}: ${n} صفحة ← ${G.length} ملف`)}
  return out;}},
ext:{g:'تنظيم',n:'استخراج صفحات',d:'خذ صفحات محددة من كل ملف، مثل الصفحة الأولى فقط للطباعة.',acc:'application/pdf',
 o:[{...PR,v:'1'},{k:'m',l:'الناتج',t:'select',c:[['one','ملف واحد يجمع كل الملفات'],['each','ملف لكل PDF']]}],
 async run(fs,o,say){const out=[];let d=o.m=='one'?await PDFDocument.create():null;
  for(const f of fs){const s=await ld(f),idx=rng(o.r,s.getPageCount());
   if(d)(await d.copyPages(s,idx)).forEach(p=>d.addPage(p));
   else out.push({name:nm(f)+'_extract.pdf',data:await(await sub(s,idx)).save()});
   say('تمت معالجة '+f.name)}
  if(d)out.push({name:'extracted.pdf',data:await d.save()});
  return out;}},
del:{g:'تنظيم',n:'حذف صفحات',d:'احذف صفحات غير مطلوبة من الملفات.',acc:'application/pdf',
 o:[{...PR,l:'الصفحات المراد حذفها (مثال: 2,4-5)',v:'2'}],
 async run(fs,o,say){const out=[];
  for(const f of fs){const s=await ld(f),n=s.getPageCount(),x=new Set(rng(o.r,n)),keep=all(n).filter(i=>!x.has(i));
   if(!keep.length)throw Error('لا يمكن حذف كل صفحات '+f.name);
   out.push({name:nm(f)+'_edited.pdf',data:await(await sub(s,keep)).save()});say('تمت معالجة '+f.name)}
  return out;}},
rot:{g:'تنظيم',n:'تدوير صفحات',d:'أدر كل الصفحات أو صفحات محددة.',acc:'application/pdf',
 o:[{k:'a',l:'زاوية التدوير',t:'select',c:[['90','90° مع عقارب الساعة'],['180','180°'],['270','90° عكس عقارب الساعة']]},{...PR,l:'الصفحات (اتركها فارغة للكل)'}],
 async run(fs,o,say){const out=[];
  for(const f of fs){const s=await ld(f),P=s.getPages();
   rng(o.r,P.length).forEach(i=>P[i].setRotation(degrees((P[i].getRotation().angle+ +o.a)%360)));
   out.push({name:nm(f)+'_rotated.pdf',data:await s.save()});say('تمت معالجة '+f.name)}
  return out;}},
num:{g:'تحسين',n:'ترقيم الصفحات',d:'أضف رقم الصفحة أسفل كل صفحة.',acc:'application/pdf',
 o:[{k:'p',l:'المكان',t:'select',c:[['c','المنتصف'],['l','اليسار'],['r','اليمين']]},{k:'f',l:'الشكل',t:'select',c:[['n','1'],['t','1 / 10']]},{k:'s',l:'يبدأ الترقيم من',t:'number',v:1}],
 async run(fs,o,say){const out=[];
  for(const f of fs){const s=await ld(f),ft=await s.embedFont(StandardFonts.Helvetica),P=s.getPages(),st=+o.s||1;
   P.forEach((pg,i)=>{const {width:W,height:H}=pg.getSize(),r=((pg.getRotation().angle%360)+360)%360,t=o.f=='n'?''+(i+st):`${i+st} / ${P.length+st-1}`,w=ft.widthOfTextAtSize(t,11);
    const vw=r%180?H:W,x=o.p=='c'?(vw-w)/2:o.p=='l'?30:vw-30-w,y=20,[px,py]=r==90?[W-y,x]:r==180?[W-x,H-y]:r==270?[y,H-x]:[x,y];
    pg.drawText(t,{x:px,y:py,size:11,font:ft,color:rgb(.2,.2,.2),rotate:degrees(r)})});
   out.push({name:nm(f)+'_numbered.pdf',data:await s.save()});say('تمت معالجة '+f.name)}
  return out;}},
cmp:{g:'تحسين',n:'ضغط PDF',d:'قلّل حجم الملف بتحويل الصفحات إلى صور مضغوطة. النص لن يكون قابلا للتحديد بعدها.',acc:'application/pdf',
 o:[{k:'q',l:'مستوى الضغط',t:'select',c:[['.7,1.5','جودة عالية'],['.55,1.2','متوسط'],['.4,1','أقصى ضغط']]}],
 async run(fs,o,say){const [q,sc]=o.q.split(',').map(Number),out=[];
  for(const f of fs){const d=await PDFDocument.create();
   await eachPage(f,sc,async(c,i,n)=>{const im=await d.embedJpg(await(await blob(c,'image/jpeg',q)).arrayBuffer());
    d.addPage([c.width/sc,c.height/sc]).drawImage(im,{x:0,y:0,width:c.width/sc,height:c.height/sc});say(`${f.name}: صفحة ${i} من ${n}`)});
   const b=await d.save();say(`${f.name}: ${(f.size/1048576).toFixed(2)} MB ← ${(b.length/1048576).toFixed(2)} MB`);
   if(b.length<f.size)out.push({name:nm(f)+'_compressed.pdf',data:b});
   else{say(f.name+': مضغوط بالفعل، تم الإبقاء على الأصل');out.push({name:f.name,data:await ab(f)})}}
  return out;}}
};
