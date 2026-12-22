/* أدوات الملف داخل العارض: تدوير، قص، حذف، ترتيب، استخراج + باقي الأدوات على نفس الملف */
const {PDFDocument:VPD,degrees:vdeg}=PDFLib;
const curBytes=async()=>VW.anns.length?await burn():VW.data.slice(0);
const baseName=()=>VW.name.replace(/\.pdf$/i,'');
/* يطبّق تعديلًا على الصفحات ثم يعيد فتح الملف المعدّل. التمييزات تُدمج أولًا حتى لا تنزاح */
async function mutate(fn,goto){
  try{
    const doc=await VPD.load(await curBytes(),{ignoreEncryption:true});
    const r=await fn(doc);if(r===false)return;
    const bytes=await doc.save(),name=VW.name,cur=goto||VW.cur;
    VW.reopening=true;
    await viewPdf(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),name);
    VW.reopening=false;VW.dirty=true;setTimeout(()=>goPage(Math.min(cur,VW.n),true),150);
  }catch(e){VW.reopening=false;toast(humanError(e))}
}
const rotPage=(doc,i,a)=>{const p=doc.getPage(i);p.setRotation(vdeg(((p.getRotation().angle+a)%360+360)%360))};
/* ---------- القص ---------- */
let CR=null;
function startCrop(){
  const d=pgEl(VW.cur),pl=d.querySelector('.pl');if(!pl)return;
  endCrop();
  const el=document.createElement('div');el.className='crp';
  el.innerHTML='<i data-h="tl"></i><i data-h="tr"></i><i data-h="bl"></i><i data-h="br"></i>';
  pl.append(el);CR={el,n:VW.cur,l:.08,t:.08,r:.08,b:.08};paintCrop();
  const bar=document.createElement('div');bar.id='crbar';
  bar.innerHTML='<button data-c="one" class="pri">قص هذه الصفحة</button><button data-c="all">قص كل الصفحات</button><button data-c="x">إلغاء</button>';
  $('#viewer').append(bar);
  bar.onclick=e=>{const c=e.target.dataset.c;if(!c)return;const k=CR;endCrop();if(c!='x')applyCrop(k,c=='all')};
  let drag=null;
  el.onpointerdown=e=>{const h=e.target.dataset.h;if(!h)return;drag=h;el.setPointerCapture(e.pointerId);e.preventDefault()};
  el.onpointermove=e=>{
    if(!drag)return;const r=pl.getBoundingClientRect(),fx=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),fy=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
    if(drag.includes('l'))CR.l=Math.min(fx,1-CR.r-.05);if(drag.includes('r'))CR.r=Math.min(1-fx,1-CR.l-.05);
    if(drag[0]=='t')CR.t=Math.min(fy,1-CR.b-.05);if(drag[0]=='b')CR.b=Math.min(1-fy,1-CR.t-.05);
    paintCrop();
  };
  el.onpointerup=el.onpointercancel=()=>{drag=null};
  toast('اسحب الزوايا لتحديد الجزء المطلوب');
}
function paintCrop(){if(!CR)return;CR.el.style.cssText=`inset:${CR.t*100}% ${CR.r*100}% ${CR.b*100}% ${CR.l*100}%`}
function endCrop(){CR?.el.remove();$('#crbar')?.remove();CR=null}
async function applyCrop(k,all){
  await mutate(async doc=>{
    const idx=all?doc.getPageIndices():[k.n-1];
    for(const i of idx){
      const p=doc.getPage(i),rot=((p.getRotation().angle%360)+360)%360,cb=p.getCropBox();
      const m={0:[k.l,k.b,k.r,k.t],90:[k.t,k.l,k.b,k.r],180:[k.r,k.t,k.l,k.b],270:[k.b,k.r,k.t,k.l]}[rot]; // left,bottom,right,top من الصفحة غير المدوّرة
      const [L,Bm,R,Tm]=[m[0],m[1],m[2],m[3]];
      p.setCropBox(cb.x+L*cb.width,cb.y+Bm*cb.height,(1-L-R)*cb.width,(1-Tm-Bm)*cb.height);
    }
  },k.n);
}
/* ---------- القائمة ---------- */
$('#v_ft').onclick=async()=>{
  endCrop();
  const n=VW.cur;
  const r=await ask({title:VW.name+(VW.dirty?' •':''),sub:'الصفحة '+n+' من '+VW.n,list:true,buttons:[
    ['edit','✎ تحرير: نص، صور، أشكال، تمييز',1],
    ['crop','✂ قص الصفحة (Crop)'],
    ['rr','↻ تدوير الصفحة لليمين'],['rl','↺ تدوير الصفحة لليسار'],['rall','⟳ تدوير كل الصفحات'],
    ['up','↑ تحريك الصفحة لأعلى'],['dn','↓ تحريك الصفحة لأسفل'],
    ['ext','استخراج هذه الصفحة كملف'],['del','🗑 حذف هذه الصفحة'],
    ['more','أدوات أخرى: ضغط، حماية، علامة مائية، تحويل...'],
    ['save','💾 حفظ نسخة'],['x','إغلاق']]});
  const k=r.k;
  if(k=='edit')return enterEdit();
  if(k=='crop')return startCrop();
  if(k=='rr')return mutate(d=>rotPage(d,n-1,90));
  if(k=='rl')return mutate(d=>rotPage(d,n-1,-90));
  if(k=='rall')return mutate(d=>d.getPageIndices().forEach(i=>rotPage(d,i,90)));
  if(k=='up'||k=='dn'){
    if(k=='up'&&n==1||k=='dn'&&n==VW.n)return toast('الصفحة في مكانها الأخير');
    return mutate(d=>{const p=d.getPage(n-1);d.removePage(n-1);d.insertPage(k=='up'?n-2:n,p)},k=='up'?n-1:n+1);
  }
  if(k=='del'){
    if(VW.n<2)return toast('لا يمكن حذف الصفحة الوحيدة');
    return mutate(d=>{d.removePage(n-1)},Math.max(1,n-1));
  }
  if(k=='ext'){
    try{const src=await VPD.load(await curBytes(),{ignoreEncryption:true}),o=await VPD.create();(await o.copyPages(src,[n-1])).forEach(p=>o.addPage(p));
      const nm=baseName()+'_p'+n+'.pdf';await DL.save({filename:nm,data:new File([await o.save()],nm,{type:'application/pdf'})});toast('تم حفظ '+nm)}catch(e){toast(humanError(e))}
    return;
  }
  if(k=='save')return saveCopy();
  if(k=='more'){
    const g=await ask({title:'أدوات على هذا الملف',list:true,buttons:[...TOOLS_FOR_FILE.map(([a,b])=>[a,b]),['p2w','تحويل إلى Word'],['p2x','تحويل إلى Excel'],['p2i','تحويل إلى صور'],['x','إلغاء']]});
    if(g.k=='x')return;
    const f=new File([await curBytes()],VW.name,{type:'application/pdf'});
    VW.dirty=false;closeViewer();files=[f];open(g.k);
  }
};
/* تأكيد الحفظ عند الإغلاق بتعديلات غير محفوظة */
{
  const base=closeViewer;
  closeViewer=function(force){
    if(CR)endCrop();
    if(VW.dirty&&VW.doc&&!VW.reopening&&force!==true){
      ask({title:'حفظ التعديلات؟',sub:'أجريت تعديلات على الصفحات لم تُحفظ بعد.',buttons:[['s','حفظ نسخة وإغلاق',1],['d','إغلاق بدون حفظ',0,1],['x','متابعة التعديل']]}).then(async r=>{
        if(r.k=='s'){await saveCopy();VW.dirty=false;base()}else if(r.k=='d'){VW.dirty=false;base()}
      });return;
    }
    if(!VW.reopening)VW.dirty=false;base();
  };
  window.closeViewer=closeViewer;
}
{const sc=saveCopy;saveCopy=async function(){const t=ACT.get()[0]?.t;await sc();if(ACT.get()[0]?.t!=t)VW.dirty=false};window.saveCopy=saveCopy}
