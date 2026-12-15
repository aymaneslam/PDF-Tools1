/* مدير الملفات: بحث، مفضلة، أخيرة، مجلدات، تحديد متعدد */
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k))||[];localStorage.setItem(k,JSON.stringify(v))}catch(e){return []}};
let flt='all',items=[],sel=new Set();
const fileUrl=i=>'file/'+i;
const folderOf=f=>(f.path||'').replace(/^Download\/(DigiScanner|PDF-Tools)\/?/,'').replace(/\/$/,'');
docList=function(){
  items=A?.list?JSON.parse(A.list()):[];
  sel=new Set([...sel].filter(i=>items.some(f=>f.id==i)));
  const folders=[...new Set(items.map(folderOf).filter(Boolean))].sort(),cur=$('#folder').value;
  $('#folder').innerHTML='<option value="">كل المجلدات</option>'+folders.map(x=>`<option>${esc(x)}</option>`).join('');
  $('#folder').value=folders.includes(cur)?cur:'';
  if(A?.storage){const s=JSON.parse(A.storage()),mine=items.reduce((t,f)=>t+f.size,0),gb=b=>(b/1073741824).toFixed(1)+' GB';
    $('#store').innerHTML=`<span>${items.length} ملف · ${sz(mine)}</span><span>المتاح ${gb(s.free)} من ${gb(s.total)}</span><progress max="${s.total}" value="${s.total-s.free}"></progress>`}
  draw();
};
function draw(){
  const q=$('#q').value.trim().toLowerCase(),fav=store('fav'),rec=store('recent'),fo=$('#folder').value;
  let list=items.filter(f=>f.name.toLowerCase().includes(q)&&(!fo||folderOf(f)==fo));
  if(flt=='fav')list=list.filter(f=>fav.includes(f.id));
  if(flt=='recent')list=rec.map(i=>list.find(f=>f.id==i)).filter(Boolean);
  $('#docs').innerHTML=list.length?list.map(f=>`<li data-i="${f.id}" class="${sel.has(f.id)?'picked':''}">
   <input type="checkbox" ${sel.has(f.id)?'checked':''} aria-label="تحديد"><span class="n" dir="auto">${esc(f.name)}</span>
   <button data-a="fav" class="${fav.includes(f.id)?'star':''}" aria-label="المفضلة">${fav.includes(f.id)?'★':'☆'}</button>
   <small>${sz(f.size)}${folderOf(f)?' · '+esc(folderOf(f)):''}</small>
   <button data-a="open">فتح</button><button data-a="share">مشاركة</button><button data-a="more" aria-label="المزيد">⋯</button></li>`).join(''):'<li>لا توجد ملفات هنا</li>';
  $('#selbar').hidden=!sel.size;
  if(sel.size)$('#selbar').innerHTML=`<b>${sel.size}</b><button data-s="share">مشاركة</button><button data-s="merge">دمج</button><button data-s="move">نقل</button><button data-s="copy">نسخ</button><button data-s="del">حذف</button><button data-s="none">✕</button>`;
}
const touch=i=>store('recent',[i,...store('recent').filter(x=>x!=i)].slice(0,20));
const getFile=async f=>new File([await(await fetch(fileUrl(f.id))).blob()],f.name,{type:/\.pdf$/i.test(f.name)?'application/pdf':''});
async function openItem(f){
  touch(f.id);
  if(/\.pdf$/i.test(f.name))await viewPdf(await ab(await getFile(f)),f.name);else A.openFile(f.id);
}
const askFolder=()=>prompt('اسم المجلد (اتركه فارغا للمجلد الرئيسي)',$('#folder').value);
const sheet=document.createElement('dialog');document.body.append(sheet);
function actions(f){
  const pdf=/\.pdf$/i.test(f.name);
  sheet.innerHTML=`<b dir="auto">${esc(f.name)}</b>`+[['rename','إعادة تسمية'],['copy','نسخ إلى مجلد'],['move','نقل إلى مجلد'],...(pdf?[['print','طباعة'],['tool','فتح في أدوات PDF']]:[]),['export','تصدير (Drive وغيره)'],['del','حذف'],['x','إغلاق']].map(([a,n])=>`<button data-m="${a}">${n}</button>`).join('');
  sheet.onclick=async e=>{
    const a=e.target.dataset.m;if(!a)return;sheet.close();
    try{
      if(a=='rename'){let n=prompt('الاسم الجديد',f.name);if(!n?.trim())return;const ext=f.name.match(/\.\w+$/)?.[0]||'';n=n.trim();if(!n.toLowerCase().endsWith(ext.toLowerCase()))n+=ext;if(!A.rename(f.id,n))throw Error('تعذرت إعادة التسمية')}
      else if(a=='copy'||a=='move'){const d=askFolder();if(d===null)return;if(!A[a](f.id,d))throw Error('تعذر تنفيذ العملية')}
      else if(a=='print')A.print(f.id);
      else if(a=='export')A.exportFile(f.id);
      else if(a=='tool'){files=[await getFile(f)];return open('org')}
      else if(a=='del'){if(!confirm('حذف هذا الملف نهائيا؟'))return;A.deleteFile(f.id)}
      else return;
      docList();
    }catch(err){alert(err.message)}
  };
  sheet.showModal();
}
$('#docs').onclick=e=>{
  const li=e.target.closest('li[data-i]');if(!li)return;const f=items.find(x=>x.id==li.dataset.i),a=e.target.dataset.a;
  if(e.target.type=='checkbox'){sel.has(f.id)?sel.delete(f.id):sel.add(f.id);return draw()}
  if(a=='fav'){const v=store('fav');store('fav',v.includes(f.id)?v.filter(x=>x!=f.id):[...v,f.id]);return draw()}
  if(a=='share'){touch(f.id);return A.shareFile(f.id)}
  if(a=='more')return actions(f);
  openItem(f).catch(err=>alert('تعذر فتح الملف: '+err.message));
};
$('#selbar').onclick=async e=>{
  const s=e.target.dataset.s;if(!s)return;const ids=[...sel];
  if(s=='share')return A.shareMany(ids.join(','));
  if(s=='merge'){const pdfs=items.filter(f=>sel.has(f.id)&&/\.pdf$/i.test(f.name));sel.clear();files=await Promise.all(pdfs.map(getFile));return open('mrg')}
  if(s=='move'||s=='copy'){const d=askFolder();if(d===null)return;ids.forEach(i=>A[s](i,d))}
  if(s=='del'){if(!confirm(`حذف ${ids.length} ملف نهائيا؟`))return;ids.forEach(i=>A.deleteFile(i))}
  sel.clear();docList();
};
$('#q').oninput=draw;$('#folder').onchange=draw;
$('#chips').onclick=e=>{const f=e.target.dataset.f;if(!f)return;flt=f;document.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f==f));draw()};
$('#imp').onchange=async e=>{
  const list=[...e.target.files];e.target.value='';
  try{for(const f of list)await DL.save({filename:f.name,data:f})}catch(err){alert('تعذر الاستيراد: '+err.message)}
  docList();
};
