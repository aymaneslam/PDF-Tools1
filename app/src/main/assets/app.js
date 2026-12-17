let id,files=[];
const fits=(f,a)=>a.includes('image')&&f.type.startsWith('image/')||a.includes('pdf')&&(f.type=='application/pdf'||/\.pdf$/i.test(f.name));
const sz=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.ceil(b/1024)+' KB';
const say=(m,c)=>{const e=document.createElement('div');if(c)e.className=c;e.textContent=m;$('#lg').append(e);e.scrollIntoView({block:'nearest'})};
function buildNav(){
  let h='',g='';
  for(const [k,t] of Object.entries(T)){if(t.g!=g){g=t.g;h+=`<h3>${g}</h3>`}h+=`<button data-k="${k}"><span>${icon(k)}</span>${t.n}</button>`}
  $('#nav').innerHTML=h;
}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)open(b.dataset.k)};
function open(k){
  id=k;files=files.filter(f=>fits(f,T[k].acc));const t=T[k];
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.k==k));
$('#tt').textContent=t.n;$('#td').textContent=t.d;
  $('#fi').accept=t.acc;$('#fi').value='';
  $('#acc').textContent=t.acc=='image/*'?'صور JPG أو PNG أو WebP':t.acc.includes('image')?'ملفات PDF أو صور':'ملفات PDF';
  $('#op').innerHTML=t.o.map(o=>`<div id="w_${o.k}"><label for="o_${o.k}">${o.l}</label>`+(o.t=='select'?`<select id="o_${o.k}">${o.c.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('')}</select>`:`<input id="o_${o.k}" type="${o.t}" value="${o.v??''}"${o.t=='number'?' min="1"':''}>`)+'</div>').join('');
  vis();$('#lg').innerHTML='';list();
}
function vis(){const m=$('#o_m');if(id!='spl'||!m)return;$('#w_n').hidden=m.value!='n';$('#w_r').hidden=m.value!='rng'}
$('#op').onchange=vis;
function sum(){return files.length?`<li class="sum"><span class="n">تم اختيار ${files.length} ملف (${sz(files.reduce((t,f)=>t+f.size,0))})</span><button data-a="c" aria-label="مسح الكل">مسح الكل</button></li>`:''}
function list(){
  $('#fl').innerHTML=sum()+(id=='mrg'?files:[]).map((f,i)=>`<li><span class="n">${esc(f.name)}</span><small>${sz(f.size)}</small><button data-a="u" data-i="${i}" aria-label="أعلى">↑</button><button data-a="d" data-i="${i}" aria-label="أسفل">↓</button><button data-a="x" data-i="${i}" aria-label="إزالة">✕</button></li>`).join('');
}
$('#fl').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,a=b.dataset.a;
  if(a=='c')files=[];else if(a=='x')files.splice(i,1);
  else{const j=a=='u'?i-1:i+1;if(j>=0&&j<files.length)[files[i],files[j]]=[files[j],files[i]]}
  list();
};
function add(fl){
  const ok=[...fl].filter(f=>fits(f,T[id].acc));
  if(ok.length<fl.length)say('تم تجاهل ملفات غير مناسبة لهذه الأداة','er');
  ok.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
  const k=f=>f.name+f.size+f.lastModified,have=new Set(files.map(k));files.push(...ok.filter(f=>!have.has(k(f))));list();
}
$('#fi').onchange=e=>{add(e.target.files);e.target.value=''};
const dz=$('#dz');
['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('drag')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('drag')}));
let ht;
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();clearTimeout(ht);dz.classList.remove('drag');if(e.dataTransfer.files.length)add(e.dataTransfer.files)});
$('#nav').addEventListener('dragenter',e=>{const b=e.target.closest('button');clearTimeout(ht);if(b&&b.dataset.k!=id)ht=setTimeout(()=>open(b.dataset.k),350)});
$('#nav').addEventListener('dragleave',()=>clearTimeout(ht));
let DL=null;
if(window.claude&&claude.use)claude.use('downloads').then(d=>{DL=d}).catch(()=>{});
async function dl(b,n){
  b=b instanceof Blob?b:new Blob([b]);
  if(DL)return DL.save({filename:n,data:b});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function offer(b,n,label){
  const x=document.createElement('button');x.textContent=label;x.style.marginInlineEnd='8px';
  x.onclick=async()=>{try{await dl(b,n);x.textContent='تم الحفظ ✓'}catch(e){if(e&&e.code!='declined')say('تعذر الحفظ: '+(e.message||e.code),'er')}};
  $('#lg').append(x);
}
async function deliver(out){
  if(!out.length)return;
  const seen={};
  for(const o of out){const n=seen[o.name]=(seen[o.name]||0)+1;if(n>1)o.name=o.name.replace(/(\.\w+)$/,`_${n}$1`)}
  if(out.length>3){
    say(`جاري ضغط ${out.length} ملف في ZIP...`);
    const z=new JSZip();out.forEach(o=>z.file(o.name,o.data));
    const zb=await z.generateAsync({type:'blob'});
    say(`جاهز: ${out.length} ملف داخل ملف ZIP واحد`,'ok');
    offer(zb,'Output_Files.zip','تنزيل ZIP');
  }else{
    say(`جاهز: ${out.length} ${out.length==1?'ملف':'ملفات'} بدون ضغط`,'ok');
    out.forEach(o=>offer(o.data,o.name,'تنزيل '+o.name));
  }
}
$('#go').onclick=async()=>{
  if(!files.length)return say('اختر ملفات أولا','er');
  const t=T[id],o={};t.o.forEach(x=>o[x.k]=$('#o_'+x.k).value);
  $('#lg').innerHTML='';$('#go').disabled=true;
  try{say('جاري المعالجة...');await deliver(await t.run(files,o,say))}
  catch(e){say('تعذر التنفيذ: '+humanError(e),'er')}
  $('#go').disabled=false;
};
if(matchMedia('(pointer:coarse)').matches)$('#dzt').textContent='اضغط لاختيار الملفات';

/* ===== تصوير المستندات + الحفظ داخل تطبيق أندرويد ===== */
const A=window.Android, scans=[];
const b64=b=>new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(x.result.split(',')[1]);x.onerror=()=>j(x.error);x.readAsDataURL(b)});
if(A)DL={async save({filename,data}){
  if(!A.begin(filename))throw Error('تعذر إنشاء الملف');
  for(let i=0;i<data.size;i+=393216)if(!A.chunk(await b64(data.slice(i,i+393216)))){A.abort();throw Error('تعذر الكتابة')}
  if(!A.end())throw Error('تعذر إنهاء الحفظ');
  savedBar(filename);
}};
T.scan={g:'تصوير',n:'تصوير المستندات',d:'كل عملية تصوير = ملف PDF واحد (بصفحة أو أكثر)، ويُحفظ تلقائيا في التنزيلات.',acc:'application/pdf',o:[{k:'name',l:'اسم المستند (اختياري)',t:'text',v:''}]};
function scanList(){
  $('#fl').innerHTML=scans.map((f,i)=>`<li><span class="n">${esc(f.name)}</span><small>${sz(f.size)}</small><button data-s="${i}" aria-label="إزالة من القائمة">✕</button></li>`).join('')
   +(scans.length?'<li class="sum"><span class="n">'+scans.length+' مستند</span><button data-s="use">استخدمها في الدمج</button></li>':'');
}
const openTool=open;
open=k=>{openTool(k);const s=k=='scan';$('#dz').hidden=s;$('#go').innerHTML=s?icon('scan')+' صوّر مستند جديد':'تنفيذ وتنزيل';if(s)scanList()};
$('#fl').addEventListener('click',e=>{
  const v=e.target.closest('button')?.dataset.s;if(v===undefined)return;
  if(v=='use'){files=[...scans];open('mrg')}else{scans.splice(+v,1);scanList()}
});
const run=$('#go').onclick;
$('#go').onclick=()=>{
  if(id!='scan')return run();
  if(!A)return say('التصوير متاح داخل تطبيق أندرويد فقط','er');
  $('#lg').innerHTML='';A.scan();
};
window.onScan=async()=>{
  try{
    const blobPdf=await(await fetch('scan/last.pdf?'+Date.now())).blob();
    const d=new Date(),p=n=>String(n).padStart(2,'0');
    const base=($('#o_name')?.value||'').trim().replace(/[\\/:*?"<>|]/g,'_')||`مستند_${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    const f=new File([blobPdf],base+'.pdf',{type:'application/pdf'});
    scans.push(f);if(id=='scan')scanList();
    await DL.save({filename:f.name,data:f});say('تم حفظ '+f.name+' في Download/DigiScanner','ok');
  }catch(e){say('تعذر الحفظ: '+e.message,'er')}
};
window.onScanError=m=>say('تعذر التصوير: '+m,'er');
{const {scan,...rest}=T;for(const k in T)delete T[k];Object.assign(T,{scan},rest)}
buildNav();
