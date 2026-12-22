const fname=n=>{const i=n.lastIndexOf('.');return i>0?esc(n.slice(0,i))+'<bdi dir="ltr">'+esc(n.slice(i))+'</bdi>':esc(n)};
/* مدير الملفات: بحث، مفضلة، أخيرة، مجلدات، تحديد متعدد، حذف مع تراجع */
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k))||[];localStorage.setItem(k,JSON.stringify(v))}catch(e){return []}};
let flt='all',fo='',items=[],sel=new Set(),pend=new Map(),folders=[];
const fileUrl=i=>'file/'+i;
const folderOf=f=>(f.path||'').replace(/^Download\/[^/]*\/?/,'').replace(/\/$/,'');
const isPdf=f=>/\.pdf$/i.test(f.name);
const dateOf=f=>f.date?new Date(f.date*1000).toLocaleDateString(document.documentElement.lang=='en'?'en-GB':'ar-EG',{day:'numeric',month:'short'}):'';
const meta=f=>[sz(f.size),dateOf(f),folderOf(f)].filter(Boolean).map(esc).join(' · ');
function rowHtml(f,full){
  const fav=store('fav').includes(f.id);
  return `<li data-i="${f.id}" class="row${sel.has(f.id)?' picked':''}"><i class="fi">${icon('file')}</i>
   <div class="m"><span class="n" dir="auto">${fname(f.name)}</span><small>${meta(f)}</small></div>`+
   (full?`<button data-a="fav" class="${fav?'star':''}" aria-label="${fav?'إزالة من المفضلة':'إضافة للمفضلة'}">${fav?'★':'☆'}</button><button data-a="more" aria-label="المزيد">${icon('more')}</button>`:'')+'</li>';
}
const visible=()=>items.filter(f=>!pend.has(f.id));
function loadItems(){items=A?.list?JSON.parse(A.list()):[]}
docList=function(){
  loadItems();
  sel=new Set([...sel].filter(i=>items.some(f=>f.id==i)));
  folders=[...new Set(visible().map(folderOf).filter(Boolean))].sort();
  if(fo&&!folders.includes(fo))fo='';
  if(A?.storage){const s=JSON.parse(A.storage()),mine=visible().reduce((t,f)=>t+f.size,0),gb=b=>(b/1073741824).toFixed(1)+' GB';
    $('#store').innerHTML=`<span>${visible().length} ملف · ${sz(mine)}</span><span>المتاح ${gb(s.free)} من ${gb(s.total)}</span><progress max="${s.total}" value="${s.total-s.free}"></progress>`}
  chips();draw();
};
function chips(){
  $('#chips').innerHTML=[['all','الكل'],['recent','الحديثة'],['fav','المفضلة'],['log','السجل']].map(([k,n])=>`<button data-f="${k}" class="${flt==k&&!fo?'on':''}">${n}</button>`).join('')+
   folders.map(x=>`<button data-d="${esc(x)}" class="${fo==x?'on':''}">${icon('docs')} ${esc(x)}</button>`).join('');
}
function draw(){
  const q=$('#q').value.trim().toLowerCase(),fav=store('fav'),rec=store('recent');
  let list=visible().filter(f=>f.name.toLowerCase().includes(q)&&(!fo||folderOf(f)==fo));
  if(!fo&&flt=='fav')list=list.filter(f=>fav.includes(f.id));
  if(!fo&&flt=='recent')list=rec.map(i=>list.find(f=>f.id==i)).filter(Boolean);
  if(flt=='log'&&!fo){$('#docs').classList.remove('selecting');$('#selbar').hidden=true;$('#fab').hidden=!fabOn();$('#docs').innerHTML=actHtml(50);return}
  $('#docs').classList.toggle('selecting',sel.size>0);
  $('#docs').innerHTML=list.length?list.map(f=>rowHtml(f,true)).join(''):
   !visible().length?`<li class="empty"><i>${icon('file')}</i><b>لا توجد ملفات بعد</b><span>صوّر أول مستند أو استورد ملفاتك لتظهر هنا.</span><button class="go" data-a="scan">${icon('cam')} صوّر مستندًا</button></li>`
   :`<li class="empty"><b>لا نتائج</b><span>جرّب كلمة أخرى أو اختر "الكل".</span></li>`;
  $('#selbar').hidden=!sel.size;$('#fab').hidden=!fabOn();
  if(sel.size)$('#selbar').innerHTML=`<b>${sel.size}</b><button data-s="share">مشاركة</button><button data-s="merge">دمج</button><button data-s="move">نقل</button><button data-s="copy">نسخ</button><button data-s="del">حذف</button><button data-s="none" aria-label="إلغاء التحديد">✕</button>`;
}
const touch=i=>store('recent',[i,...store('recent').filter(x=>x!=i)].slice(0,20));
const getFile=async f=>new File([await(await fetch(fileUrl(f.id))).blob()],f.name,{type:isPdf(f)?'application/pdf':''});
async function openItem(f){
  touch(f.id);
  if(isPdf(f))await viewPdf(await ab(await getFile(f)),f.name);else A.openFile(f.id);
}
/* حذف مع تراجع: يُخفى الملف فورا ويُحذف بعد 6 ثوان ما لم يتراجع المستخدم */
function softDelete(ids){
  const t=setTimeout(()=>commit(ids),6000);ids.forEach(i=>pend.set(i,t));sel.clear();docList();homeList?.();
  toast(ids.length>1?`تم حذف ${ids.length} ملفات`:'تم حذف الملف',{act:'تراجع',fn:()=>{clearTimeout(t);ids.forEach(i=>pend.delete(i));docList();homeList?.()}});
}
function commit(ids){ids.forEach(i=>{if(pend.has(i)){A.deleteFile(i);pend.delete(i)}});}
document.addEventListener('visibilitychange',()=>{if(document.hidden)[...pend.keys()].forEach(i=>{clearTimeout(pend.get(i));A.deleteFile(i);pend.delete(i)})});
const askFolder=async verb=>{
  const r=await ask({title:verb,sub:folders.length?'المجلدات الحالية: '+folders.join('، '):'اتركه فارغًا للمجلد الرئيسي',label:'اسم المجلد',value:fo,buttons:[['ok','تأكيد',1],['x','إلغاء']]});
  return r.k=='ok'?r.v:null;
};
const TOOLS_FOR_FILE=[['cmp','ضغط'],['spl','تقسيم'],['rot','تدوير'],['org','ترتيب الصفحات'],['ext','استخراج صفحات'],['del','حذف صفحات'],['wm','علامة مائية'],['sign','توقيع بخط اليد'],['num','ترقيم الصفحات'],['lock','حماية بكلمة سر'],['unlock','فك الحماية'],['ocr','استخراج النص OCR']];
async function runAction(a,f){
  try{
    if(a=='open')return openItem(f);
    if(a=='share'){touch(f.id);return A.shareFile(f.id)}
    if(a=='rename'){
      const ext=f.name.match(/\.\w+$/)?.[0]||'',r=await ask({title:'إعادة تسمية',label:'الاسم الجديد',value:f.name.slice(0,f.name.length-ext.length),buttons:[['ok','حفظ',1],['x','إلغاء']]});
      if(r.k!='ok'||!r.v.trim())return;
      if(!A.rename(f.id,r.v.trim()+ext))throw Error('تعذرت إعادة التسمية، ربما يوجد ملف بنفس الاسم');
    }else if(a=='copy'||a=='move'){
      const d=await askFolder(a=='copy'?'نسخ إلى مجلد':'نقل إلى مجلد');if(d===null)return;
      if(!A[a](f.id,d))throw Error('تعذر تنفيذ العملية');
    }else if(a=='print')return A.print(f.id);
    else if(a=='export')return A.exportFile(f.id);
    else if(a=='tools'){
      const r=await ask({title:'أدوات PDF',sub:f.name,buttons:[...TOOLS_FOR_FILE.map(([k,n])=>[k,n]),['x','إلغاء']],list:1});
      if(r.k=='x')return;files=[await getFile(f)];return open(r.k);
    }else if(a=='del')return softDelete([f.id]);
    docList();
  }catch(err){toast(humanError(err))}
}
function actions(f){
  const fav=store('fav').includes(f.id);
  ask({title:f.name,list:1,buttons:[['open','فتح'],['share','مشاركة'],...(isPdf(f)?[['tools','أدوات PDF ◂']]:[]),['rename','إعادة تسمية'],['move','نقل إلى مجلد'],['copy','نسخ إلى مجلد'],...(isPdf(f)?[['print','طباعة']]:[]),['export','تصدير (Drive وغيره)'],['fav',fav?'إزالة من المفضلة':'إضافة للمفضلة'],['del','حذف','',1],['x','إغلاق']]}).then(r=>{
    if(r.k=='x')return;
    if(r.k=='fav'){const v=store('fav');store('fav',fav?v.filter(x=>x!=f.id):[...v,f.id]);return draw()}
    runAction(r.k,f);
  });
}
/* ضغطة قصيرة = فتح، ضغطة مطوّلة = بدء التحديد */
let lpT=null,lpDone=false;
$('#docs').addEventListener('pointerdown',e=>{
  const li=e.target.closest('li[data-i]');if(!li||e.target.closest('button'))return;
  lpDone=false;clearTimeout(lpT);
  lpT=setTimeout(()=>{lpDone=true;navigator.vibrate?.(20);sel.add(li.dataset.i);draw()},450);
});
['pointerup','pointercancel','pointermove','scroll'].forEach(ev=>$('#docs').addEventListener(ev,()=>clearTimeout(lpT),{passive:true}));
$('#docs').onclick=e=>{
  if(lpDone){lpDone=false;return}
  const b=e.target.closest('button');
  if(b?.dataset.a=='scan')return $('#fab').click();
  const li=e.target.closest('li[data-i]');if(!li)return;const f=items.find(x=>x.id==li.dataset.i),a=b?.dataset.a;
  if(!f)return;
  if(a=='fav'){const v=store('fav');store('fav',v.includes(f.id)?v.filter(x=>x!=f.id):[...v,f.id]);return draw()}
  if(a=='more')return actions(f);
  if(sel.size){sel.has(f.id)?sel.delete(f.id):sel.add(f.id);return draw()}
  openItem(f).catch(err=>toast(humanError(err)));
};
$('#selbar').onclick=async e=>{
  const s=e.target.dataset.s;if(!s)return;const ids=[...sel];
  if(s=='share')return A.shareMany(ids.join(','));
  if(s=='merge'){const pdfs=items.filter(f=>sel.has(f.id)&&isPdf(f));if(pdfs.length<2)return toast('اختر ملفين PDF على الأقل للدمج');sel.clear();files=await Promise.all(pdfs.map(getFile));return open('mrg')}
  if(s=='move'||s=='copy'){const d=await askFolder(s=='copy'?'نسخ إلى مجلد':'نقل إلى مجلد');if(d===null)return;ids.forEach(i=>A[s](i,d))}
  if(s=='del')return softDelete(ids);
  sel.clear();docList();
};
$('#q').oninput=draw;
$('#chips').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.d!==undefined){fo=fo==b.dataset.d?'':b.dataset.d}else{flt=b.dataset.f;fo=''}
  chips();draw();
};
$('#imp').onchange=async e=>{
  const list=[...e.target.files];e.target.value='';
  try{for(const f of list)await DL.save({filename:f.name,data:f})}catch(err){toast('تعذر الاستيراد: '+humanError(err))}
  docList();
};
