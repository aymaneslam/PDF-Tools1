window.__st=1;
(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const step=async(n,fn)=>{console.log('SELFTEST start '+n);try{await Promise.race([fn(),wait(90000).then(()=>{throw Error('timeout')})]);console.log('SELFTEST ok '+n)}catch(e){console.log('SELFTEST FAILED '+n+' '+(e.message||e));throw e}};
  const snap=async n=>{console.log('SNAP '+n);await wait(5000);console.log('SELFTEST after snap '+n)};
  try{
    const d=await PDFDocument.create();d.addPage([300,400]);d.addPage([300,400]);
    const c=document.createElement('canvas');c.width=900;c.height=300;const x=c.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,900,300);x.fillStyle='#000';x.font='80px sans-serif';x.fillText('DIGITRIEX 2026',60,180);
    const png=await blob(c,'image/png'),img=new File([png],'selftest.png',{type:'image/png'});
    const im=await d.embedPng(await png.arrayBuffer());d.getPages()[0].drawImage(im,{x:0,y:200,width:300,height:100});
    const pdf=new File([await d.save()],'selftest.pdf',{type:'application/pdf'});
    const opt={img:{g:1},p2i:{f:'png'},mrg:{},spl:{m:'each',n:2,r:''},ext:{r:'1',m:'one'},del:{r:'2'},rot:{a:'90',r:''},num:{p:'c',f:'t',s:1},wm:{t:'سري Digitriex',o:'.3',a:'45'},cmp:{q:'.55,1.2'}};
    for(const k in opt)await step(k,async()=>{const out=await T[k].run(k=='img'?[img]:[pdf],opt[k],()=>{});if(!(out[0].data.size??out[0].data.length))throw Error('empty')});
    await step('org',async()=>{open('org');files=[pdf];list();for(let i=0;i<40&&document.querySelectorAll('.th').length<2;i++)await wait(250);await wait(500);await T.org.run([pdf])});
    await snap('organize');
    await step('sign',async()=>{open('sign');const p=$('#pad').getContext('2d');p.lineWidth=8;p.moveTo(100,200);p.bezierCurveTo(300,20,500,350,800,120);p.stroke();inked=true;await T.sign.run([pdf],{p:'last',x:'r'},()=>{})});
    await step('p2w',async()=>{const d2=await PDFDocument.create(),fo=await d2.embedFont(StandardFonts.HelveticaBold);d2.addPage([400,300]).drawText('Hello Digitriex',{x:40,y:200,size:24,font:fo});
      const tp=new File([await d2.save()],'t.pdf',{type:'application/pdf'});
      const rd=async o=>{const out=await T.p2w.run([tp],o,()=>{});const z=await JSZip.loadAsync(out[0].data);return z.file('word/document.xml').async('string')};
      const x=await rd({m:'text',l:'eng',f:'1'});if(!/Hello Digitriex/.test(x))throw Error('text docx: '+x.slice(-300));
      try{const dd=await pdfOpen(await ab(tp)),pg=await dd.getPage(1);await pg.getOperatorList();const tc=await pg.getTextContent();for(const k in tc.styles){let o;try{o=pg.commonObjs.get(k)}catch(e){o='ERR '+e.message}console.log('SELFTEST info font '+k+' '+JSON.stringify(tc.styles[k])+' obj='+(o&&typeof o=='object'?Object.keys(o).join(',')+' name='+o.name+' bold='+o.bold+' fb='+o.fallbackName+' ld='+o.loadedName:o))}}catch(e){console.log('SELFTEST info err '+e.message)}
      console.log('SELFTEST info bold='+/<w:b\/>/.test(x));
      if(fixArabic('ال')!=='لا')throw Error('fix');
      const o=await T.p2w.run([pdf],{m:'img',l:'eng',f:'1'},()=>{});if(!(o[0].data.size>2000))throw Error('img docx')});
    await step('p2w_ocr',async()=>{const out=await T.p2w.run([pdf],{m:'auto',l:'eng',f:'1'},()=>{});const z=await JSZip.loadAsync(out[0].data),x=await z.file('word/document.xml').async('string');if(!/DIGITRIEX/i.test(x))throw Error('ocr docx: '+x.slice(-300))});
    await step('settings',async()=>{show('settings');await wait(200);if(!Android.setRoot('DigiScanner')||Android.getRoot()!=='DigiScanner')throw Error('root');await snap('settings')});
    await step('ocr',async()=>{const t=await ocrRun([img],'ara+eng',()=>{});if(!/DIGITRIEX/i.test(t))throw Error('text='+t)});
    await step('view',async()=>{await viewPdf(await ab(pdf),pdf.name);for(let i=0;i<40&&!$('.pg canvas');i++)await wait(250);if(!$('.pg canvas'))throw Error('no page');await snap('viewer');closeViewer()});
    const find=n=>JSON.parse(Android.list()).find(f=>f.name==n);
    await step('save',async()=>{await DL.save({filename:'st.pdf',data:pdf});if(!find('st.pdf'))throw Error('not listed')});
    await step('lock',async()=>{await crypt(new File([pdf],'st.pdf'),'1234',true);if(!find('st_locked.pdf'))throw Error('missing')});
    await step('unlock',async()=>{const f=find('st_locked.pdf');const locked=new File([await(await fetch('file/'+f.id)).blob()],'st_locked.pdf',{type:'application/pdf'});await crypt(locked,'1234',false);if(!find('st_locked_unlocked.pdf'))throw Error('missing')});
    await step('files',async()=>{const id=find('st.pdf').id;if(!Android.rename(id,'renamed.pdf'))throw Error('rename');if(!Android.copy(id,'work'))throw Error('copy');if(!Android.move(id,'work'))throw Error('move')});
    closeViewer();
    await step('sheet',async()=>{const p=ask({title:'حفظ المستند',sub:'2 صفحة · 12 KB',label:'اسم المستند',value:'مستند_تجريبي',buttons:[['save','حفظ',1],['share','حفظ ومشاركة'],['x','تجاهل']]});await wait(400);await snap('sheet');$('#bs [data-k=save]').click();const r=await p;if(r.k!='save'||r.v!='مستند_تجريبي')throw Error('ask')});
    await step('rows',async()=>{await DL.save({filename:'عقد العمل.pdf',data:pdf});show('docs');await wait(300);if(!document.querySelector('#docs li.row'))throw Error('no rows')});
    await snap('files');
    show('tools');await snap('tools');
    show('home');await snap('home_files');
    show('docs');
    for(const f of JSON.parse(Android.list()))Android.deleteFile(f.id);
    theme('dark');show('home');await snap('home_dark');
    show('about');await snap('about_dark');
    theme('light');show('home');await snap('home_light');
    theme('auto');
    console.log('SELFTEST PASSED');
  }catch(e){console.log('SELFTEST FAILED '+e.message)}
})();
