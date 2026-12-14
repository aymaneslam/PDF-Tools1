(async()=>{
  try{
    const d=await PDFDocument.create();d.addPage([200,200]);d.addPage([200,200]);
    const pdf=new File([await d.save()],'selftest.pdf',{type:'application/pdf'});
    const c=document.createElement('canvas');c.width=c.height=50;
    const img=new File([await blob(c,'image/png')],'selftest.png',{type:'image/png'});
    const opt={img:{g:1},p2i:{f:'png'},mrg:{},spl:{m:'each',n:2,r:''},ext:{r:'1',m:'one'},del:{r:'2'},rot:{a:'90',r:''},num:{p:'c',f:'t',s:1},cmp:{q:'.55,1.2'}};
    for(const k in opt){
      const out=await T[k].run(k=='img'?[img]:[pdf],opt[k],()=>{});
      console.log('SELFTEST '+k+' files='+out.length+' bytes='+(out[0].data.size??out[0].data.length));
    }
    await DL.save({filename:'selftest.pdf',data:pdf});
    console.log('SELFTEST PASSED');
  }catch(e){console.log('SELFTEST FAILED '+e.message)}
})();
