/* التنقل، المظهر، وشاشة "عن التطبيق" */
const views=['home','tool','docs','tools','settings','about'];
function show(v){
  views.forEach(x=>$('#v_'+x).hidden=x!=v);
  $('#back').hidden=v=='home';$('#mark').hidden=v!='home';
  if(v=='docs')docList();
  $('#title').textContent=v=='about'?'عن التطبيق':v=='settings'?'الإعدادات':v=='tools'?'الأدوات':v=='docs'?'ملفاتي':v=='tool'?T[id].n:'DigiScanner';
  document.querySelectorAll('.bar button').forEach(b=>b.classList.toggle('on',b.dataset.go==(v=='tool'?'tools':v)));
  scrollTo(0,0);
}
const openFull=open;
open=k=>{if($('#go').disabled)return;openFull(k);show('tool')};
/* زر الرجوع في أندرويد: يرجع true إذا تم التعامل معه */
window.goBack=()=>{if($('#v_home').hidden){if(!$('#go').disabled)show('home');return true}return false};
$('#back').onclick=()=>goBack();
document.querySelector('.bar').onclick=e=>{
  const g=e.target.closest('button')?.dataset.go;if(!g||$('#go').disabled)return;
  show(g);
};
function docList(){
  const items=window.Android?.list?JSON.parse(Android.list()):[];
  $('#docs').innerHTML=items.length?items.map(f=>`<li><span class="n">${esc(f.name)}</span><small>${sz(f.size)}</small><button data-a="openFile" data-i="${f.id}">فتح</button><button data-a="shareFile" data-i="${f.id}">مشاركة</button><button data-a="deleteFile" data-i="${f.id}">حذف</button></li>`).join(''):'<li>لا توجد ملفات محفوظة بعد</li>';
}
$('#docs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const {a,i}=b.dataset;
  if(a=='deleteFile'&&!confirm('حذف هذا الملف نهائيا؟'))return;
  Android[a](i);if(a=='deleteFile')docList();
};
document.querySelectorAll('[data-ic]').forEach(e=>e.innerHTML=icon(e.dataset.ic));
function savedBar(name){
  if(!A||!A.share)return;
  $('#snack span').textContent='تم الحفظ: '+name;$('#snack').hidden=false;
  clearTimeout(savedBar.t);savedBar.t=setTimeout(()=>$('#snack').hidden=true,5000);
}
$('#s_open').onclick=()=>A.view();
$('#s_share').onclick=()=>A.share();
const dark=matchMedia('(prefers-color-scheme:dark)');
function theme(t){
  try{t?localStorage.setItem('theme',t):t=localStorage.getItem('theme')}catch(e){}
  t=t||'auto';
  const d=t=='dark'||(t=='auto'&&dark.matches);
  document.documentElement.dataset.theme=d?'dark':'light';
  document.querySelectorAll('[data-theme-set]').forEach(b=>b.classList.toggle('on',b.dataset.themeSet==t));
  if(window.Android?.bars)Android.bars(d);
}
document.querySelectorAll('[data-theme-set]').forEach(b=>b.onclick=()=>theme(b.dataset.themeSet));
dark.addEventListener('change',()=>theme());
theme();show('home');
