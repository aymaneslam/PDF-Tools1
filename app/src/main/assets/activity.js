/* سجل العمليات: كل ملف يتم حفظه يظهر باسمه ونوع العملية في الرئيسية وفي "ملفاتي ← السجل" */
const ACT={get:()=>store('act'),
  add(name,op){const l=ACT.get().filter(e=>!(e.n==name&&Date.now()-e.t<3000));l.unshift({n:name,o:op,t:Date.now()});store('act',l.slice(0,100))}};
const opLabel=()=>window.ACT_OP||(!$('#viewer').hidden?'تعديل في العارض':(typeof id!='undefined'&&T[id]&&T[id].n)||'حفظ');
if(DL&&DL.save){const s0=DL.save.bind(DL);DL.save=async o=>{const r=await s0(o);try{ACT.add(o.filename,opLabel());actDraw()}catch(e){}return r}}
{const sc=window.onScan;if(sc)window.onScan=async(...a)=>{window.ACT_OP='تصوير مستند';try{return await sc(...a)}finally{window.ACT_OP=''}}}
$('#imp')?.addEventListener('change',()=>{window.ACT_OP='استيراد';setTimeout(()=>window.ACT_OP='',20000)},true);
const OPCOL={'تصوير مستند':'#ff8a00','استيراد':'#6b7280','تعديل في العارض':'#7c3aed'};
const timeOf=t=>{const d=new Date(t),l=document.documentElement.lang=='en'?'en-GB':'ar-EG',td=new Date();
  return d.toDateString()==td.toDateString()?d.toLocaleTimeString(l,{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(l,{day:'numeric',month:'short'})};
function actHtml(max){
  const l=ACT.get().slice(0,max);
  return l.length?l.map((e,i)=>`<li class="row act" data-act="${i}"><i class="fi" style="background:${OPCOL[e.o]||'var(--tint)'}22;color:${OPCOL[e.o]||'var(--pri)'}">${icon('file')}</i><div class="m"><span class="n" dir="auto">${fname(e.n)}</span><small><b class="opb">${esc(e.o)}</b> · ${timeOf(e.t)}</small></div></li>`).join('')
   :`<li class="empty"><b>لا توجد عمليات بعد</b><span>كل ملف تنجزه سيظهر هنا باسمه ونوع العملية.</span></li>`;
}
function actDraw(){const u=$('#acts');if(u)u.innerHTML=actHtml(4)}
async function actOpen(i){
  const e=ACT.get()[i];if(!e)return;loadItems();
  const f=items.filter(x=>x.name==e.n).sort((a,b)=>(b.date||0)-(a.date||0))[0];
  if(!f)return toast('الملف غير موجود، ربما تم حذفه أو نقله');
  try{await openItem(f)}catch(err){toast(humanError(err))}
}
for(const sel of ['#acts','#docs'])$(sel).addEventListener('click',e=>{const li=e.target.closest('li[data-act]');if(li)actOpen(+li.dataset.act)});
{const h=homeList;homeList=function(){h();actDraw()}}
actDraw();
/* ملف جاء من تطبيق آخر (فتح بـ / مشاركة): يُفتح مباشرة في العارض مع كل أدوات التحرير */
window.onIncoming=async()=>{
  try{
    const j=A?.incoming?.();if(!j)return;const {name,mime}=JSON.parse(j);
    const buf=await(await fetch('scan/incoming.bin?'+Date.now())).arrayBuffer();
    if(/pdf/i.test(mime)||/\.pdf$/i.test(name))return await viewPdf(buf,name);
    if(/^image\//.test(mime)){
      const out=await T.img.run([new File([buf],name,{type:mime})],{g:1},()=>{});
      const d=out[0].data;await viewPdf(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength),name.replace(/\.[^.]+$/,'')+'.pdf');
      return toast('تم تحويل الصورة إلى PDF، احفظها من "أدوات ▾ ← حفظ نسخة"');
    }
    toast('نوع الملف غير مدعوم');
  }catch(e){toast(humanError(e))}
};
onIncoming();
