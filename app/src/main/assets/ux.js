/* تجربة الاستخدام: التنقل، النوافذ السفلية، التصوير بضغطة، الرئيسية والأدوات */
const bs=$('#bs');
function ask({title,sub,value,type,label,buttons,list}){
  return new Promise(res=>{
    bs.innerHTML=`<b dir="auto">${esc(title||'')}</b>${sub?`<p dir="auto">${esc(sub)}</p>`:''}`+
      (value!==undefined?`<label>${esc(label||'')}<input id="bs_in" type="${type||'text'}" value="${esc(value)}" dir="auto" autocomplete="off"></label>`:'')+
      `<div class="bsb${list?' list':''}">`+buttons.map(([k,n,p,d])=>`<button data-k="${k}"${p?' class="pri"':d?' class="dng"':''}>${n}</button>`).join('')+'</div>';
    let done=false;const fin=v=>{if(done)return;done=true;if(bs.open)bs.close();res(v)};
    bs.onclick=e=>{const k=e.target.dataset.k;if(k)fin({k,v:$('#bs_in')?.value??''});else if(e.target===bs)fin({k:'x'})};
    bs.onclose=()=>fin({k:'x'});
    $('#bs_in')&&($('#bs_in').onkeydown=e=>{if(e.key=='Enter'){const p=bs.querySelector('.pri');p&&p.click()}});
    bs.showModal();setTimeout(()=>$('#bs_in')?.select(),60);
  });
}
let toastT;
function toast(msg,o={}){
  const t=$('#toast');t.firstElementChild.textContent=msg;
  const b=t.lastElementChild;b.hidden=!o.act;b.textContent=o.act||'';b.onclick=()=>{t.hidden=true;o.fn?.()};
  t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,o.ms||(o.act?6000:4000));
}
function humanError(e){
  const m=String(e?.message||e||'');
  if(/password/i.test(m+(e?.name||'')))return 'الملف محمي بكلمة سر';
  if(/Invalid PDF|Missing PDF|FormatError|Failed to parse/i.test(m))return 'الملف تالف أو ليس PDF صالحًا';
  if(/out of memory|allocation|Array buffer/i.test(m))return 'الملف كبير جدًا على ذاكرة الجهاز، جرّب ملفًا أصغر';
  if(/encrypted/i.test(m))return 'الملف مشفّر، استخدم "فك حماية الملف" أولًا';
  return m||'حدث خطأ غير متوقع';
}

/* ---- التنقل ---- */
let cur='home',prev='home';
const showBase=show;
show=v=>{if(v!=cur){prev=cur;cur=v}showBase(v);$('#fab').hidden=!fabOn();$('#gear').hidden=v=='about'||v=='settings';if(v=='home')homeList()};
const fabOn=()=>['home','docs','tools'].includes(cur)&&!sel.size;
const goBackOld=window.goBack;
window.goBack=()=>{
  if(bs.open){bs.close();return true}
  if(!$('#viewer').hidden)return goBackOld();
  if(sel.size){sel.clear();draw();return true}
  if(cur!='home'){if(!$('#go').disabled)show(cur=='tool'&&prev!='tool'?prev:'home');return true}
  return false;
};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(!$('#go').disabled)show(b.dataset.go)});
document.querySelector('.bar').onclick=null;
$('#gear').innerHTML=icon('tune');$('#gear').onclick=()=>show('settings');
$('#fab').innerHTML=icon('cam');

/* ---- التصوير بضغطة واحدة ثم شاشة حفظ ---- */
$('#fab').onclick=()=>{if(!A)return toast('التصوير متاح داخل تطبيق أندرويد فقط');A.scan()};
window.onScan=async()=>{
  try{
    const b=await(await fetch('scan/last.pdf?'+Date.now())).blob();
    let pages=0;try{pages=(await PDFDocument.load(await b.arrayBuffer())).getPageCount()}catch(e){}
    const d=new Date(),p=n=>String(n).padStart(2,'0');
    const def=`مستند_${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
    const r=await ask({title:'حفظ المستند',sub:(pages?pages+' صفحة · ':'')+sz(b.size),label:'اسم المستند',value:def,buttons:[['save','حفظ',1],['share','حفظ ومشاركة'],['x','تجاهل']]});
    if(r.k=='x')return toast('تم تجاهل المستند');
    const name=(r.v.trim().replace(/[\\/:*?"<>|]/g,'_')||def)+'.pdf';
    await DL.save({filename:name,data:new File([b],name,{type:'application/pdf'})});
    if(r.k=='share')A.share();
    show('docs');
  }catch(e){toast('تعذر الحفظ: '+humanError(e))}
};
window.onScanError=m=>toast(/cancel/i.test(m||'')?'تم إلغاء التصوير':'تعذر فتح الماسح. حدّث خدمات Google Play وتأكد من الإنترنت أول مرة.',{ms:6000});

/* ---- الأدوات: مجموعات واضحة، أسماء مفهومة، بحث ---- */
const META={view:['عرض','عارض PDF'],img:['تحويل','صور إلى PDF'],p2i:['تحويل','PDF إلى صور'],ocr:['تحويل','استخراج النص OCR'],p2w:['تحويل','PDF إلى Word'],p2x:['تحويل','PDF إلى Excel'],
 mrg:['تنظيم','دمج ملفات PDF'],spl:['تنظيم','تقسيم PDF'],org:['تنظيم','ترتيب الصفحات'],ext:['تنظيم','استخراج صفحات'],del:['تنظيم','حذف صفحات'],rot:['تنظيم','تدوير صفحات'],
 num:['تحسين','ترقيم الصفحات'],wm:['تحسين','علامة مائية'],sign:['تحسين','توقيع بخط اليد'],cmp:['تحسين','ضغط PDF'],lock:['أمان','حماية بكلمة سر'],unlock:['أمان','فك حماية الملف']};
for(const k in META){if(T[k]){T[k].g=META[k][0];T[k].n=META[k][1]}}
T.ext.d='انسخ صفحات محددة إلى ملف جديد، والملف الأصلي يبقى كما هو.';
T.sign.d='ارسم توقيعك وضعه على الملف (توقيع مرسوم، وليس شهادة رقمية معتمدة).';
{const order=['view','img','p2i','p2w','p2x','ocr','mrg','spl','org','ext','del','rot','num','wm','sign','cmp','lock','unlock'],c={...T};
 for(const k in T)delete T[k];order.forEach(k=>T[k]=c[k]);T.scan=c.scan}
buildNav=function(){
  let h='',g='';
  for(const [k,t] of Object.entries(T)){if(k=='scan')continue;if(t.g!=g){g=t.g;h+=`<h3>${g}</h3>`}h+=`<button data-k="${k}" data-g="${t.g}"><span>${icon(k)}</span>${t.n}</button>`}
  $('#nav').innerHTML=h;
  $('#quick').innerHTML=['img','mrg','cmp','spl','ocr','sign'].map(k=>`<button data-k="${k}" data-g="${T[k].g}"><span>${icon(k)}</span>${T[k].n}</button>`).join('');
};
buildNav();
$('#quick').onclick=e=>{const b=e.target.closest('button');if(b)open(b.dataset.k)};
$('#tq').oninput=()=>{
  const q=$('#tq').value.trim();let any=false,head=null,headOn=false;
  [...$('#nav').children].forEach(el=>{
    if(el.tagName=='H3'){if(head)head.hidden=!headOn;head=el;headOn=false;return}
    const on=!q||el.textContent.includes(q)||(T[el.dataset.k].d||'').includes(q);el.hidden=!on;if(on){headOn=true;any=true}
  });
  if(head)head.hidden=!headOn;$('#tnone').hidden=any;
};

/* ---- الرئيسية: آخر الملفات ---- */
function homeList(){
  if(!A?.list)return;loadItems();
  const rec=store('recent'),v=visible(),top=[...rec.map(i=>v.find(f=>f.id==i)).filter(Boolean),...v].filter((f,i,a)=>a.indexOf(f)==i).slice(0,3);
  $('#recent').innerHTML=top.length?top.map(f=>rowHtml(f,false)).join(''):`<li class="empty"><b>لا توجد ملفات بعد</b><span>اضغط زر الكاميرا لتصوير أول مستند.</span></li>`;
}
$('#recent').onclick=e=>{const li=e.target.closest('li[data-i]');if(!li)return;const f=items.find(x=>x.id==li.dataset.i);if(f)openItem(f).catch(err=>toast(humanError(err)))};

/* ---- شريط التقدم، تحذير الضغط، فحص الحجم ---- */
const goOld=$('#go').onclick;
$('#go').onclick=async()=>{$('#prog').hidden=false;try{await goOld()}finally{$('#prog').hidden=true}};
{const run=T.cmp.run;let warned=false;
 T.cmp.run=async(fs,o,say)=>{
  if(!warned&&!window.__st){const r=await ask({title:'ضغط PDF',sub:'الضغط يحوّل الصفحات إلى صور، ولن يمكن تحديد النص أو البحث فيه بعد ذلك. الملف الأصلي يبقى كما هو.',buttons:[['ok','متابعة',1],['x','إلغاء']]});if(r.k!='ok')return[];warned=true}
  const out=await run(fs,o,say);
  out.forEach((x,i)=>{const s=x.data.length??x.data.size;if(fs[i]&&s>=fs[i].size)say(`${fs[i].name}: الناتج لم يصغر، يُفضّل الاحتفاظ بالأصلي`,'er')});
  return out}}
open=(base=>k=>{base(k);if(cur=='tool'&&T[k])$('#go').disabled=false})(open);
show('home');
