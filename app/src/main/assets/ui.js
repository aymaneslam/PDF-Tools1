/* التنقل، المظهر، وشاشة "عن التطبيق" */
const views=['home','tool','about'];
function show(v){
  views.forEach(x=>$('#v_'+x).hidden=x!=v);
  $('#back').hidden=v=='home';
  $('#title').textContent=v=='about'?'عن التطبيق':v=='tool'?T[id].n:'PDF Tools';
  document.querySelectorAll('.bar button').forEach(b=>b.classList.toggle('on',b.dataset.go==(v=='tool'?(id=='scan'?'scan':'home'):v)));
  scrollTo(0,0);
}
const openFull=open;
open=k=>{if($('#go').disabled)return;openFull(k);show('tool')};
/* زر الرجوع في أندرويد: يرجع true إذا تم التعامل معه */
window.goBack=()=>{if($('#v_home').hidden){if(!$('#go').disabled)show('home');return true}return false};
$('#back').onclick=()=>goBack();
document.querySelector('.bar').onclick=e=>{
  const g=e.target.closest('button')?.dataset.go;if(!g||$('#go').disabled)return;
  g=='scan'?open('scan'):show(g);
};
function savedBar(name){
  if(!A||!A.share)return;
  $('#snack span').textContent='تم الحفظ: '+name;$('#snack').hidden=false;
  clearTimeout(savedBar.t);savedBar.t=setTimeout(()=>$('#snack').hidden=true,8000);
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
