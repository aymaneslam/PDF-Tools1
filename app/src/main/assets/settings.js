/* الإعدادات: اللغة، المظهر، مكان الحفظ، وعن التطبيق في آخرها + الترجمة الإنجليزية */
const LANG=document.documentElement.lang=='en'?'en':'ar';
const EN={
'آخر العمليات':'Recent activity','السجل':'History','أدوات ▾':'Tools ▾','✎ تحرير: نص، صور، أشكال، تمييز':'✎ Edit: text, images, shapes, highlight','✂ قص الصفحة (Crop)':'✂ Crop page','↻ تدوير الصفحة لليمين':'↻ Rotate page right','↺ تدوير الصفحة لليسار':'↺ Rotate page left','⟳ تدوير كل الصفحات':'⟳ Rotate all pages','↑ تحريك الصفحة لأعلى':'↑ Move page up','↓ تحريك الصفحة لأسفل':'↓ Move page down','استخراج هذه الصفحة كملف':'Extract this page as a file','🗑 حذف هذه الصفحة':'🗑 Delete this page','أدوات أخرى: ضغط، حماية، علامة مائية، تحويل...':'More tools: compress, protect, watermark, convert...','💾 حفظ نسخة':'💾 Save a copy','قص هذه الصفحة':'Crop this page','قص كل الصفحات':'Crop all pages','اسحب الزوايا لتحديد الجزء المطلوب':'Drag the corners to select the area','حفظ التعديلات؟':'Save changes?','حفظ نسخة وإغلاق':'Save a copy and close','إغلاق بدون حفظ':'Close without saving','متابعة التعديل':'Keep editing','تعديل في العارض':'Edited in viewer','استيراد':'Imported','لا توجد عمليات بعد':'No activity yet','كل ملف تنجزه سيظهر هنا باسمه ونوع العملية.':'Every file you finish appears here with its name and operation.','الملف غير موجود، ربما تم حذفه أو نقله':'File not found, it may have been deleted or moved','أدوات على هذا الملف':'Tools for this file',
'PDF إلى Excel':'PDF to Excel','معاينة الجداول قبل التصدير':'Preview tables before export','صيغة التصدير':'Export format','لغة OCR':'OCR language','تلقائي (OCR للصفحات الممسوحة)':'Auto (OCR for scanned pages)','نص الملف فقط':'File text only','OCR لكل الصفحات':'OCR on all pages','تحرير الملف (نص، صور، أشكال)':'Edit file (text, images, shapes)','الوضع الليلي':'Night mode','إيقاف الوضع الليلي':'Turn off night mode','ملء الشاشة':'Full screen','إنهاء ملء الشاشة':'Exit full screen','العلامات المرجعية':'Bookmarks','لا توجد علامات مرجعية بعد':'No bookmarks yet','الانتقال إلى صفحة':'Go to page','انتقال':'Go','طريقة القراءة':'Reading mode','القراءة الأفقية (صفحة بصفحة)':'Horizontal (page by page)','القراءة العمودية المتصلة':'Continuous vertical','حفظ نسخة مع التمييزات والتعديلات':'Save a copy with highlights and edits','اضغط على أي سطر نصي لتعديله':'Tap any line of text to edit it','اضغط على أي صورة داخل الملف لتحريكها أو تغييرها':'Tap any image to move or replace it','اضغط على أي عنصر لتحديده، أو استخدم الأدوات بالأسفل':'Tap an item to select it, or use the tools below','اكتب هنا':'Type here','تعديل النص':'Edit text','حذف النص':'Delete text','لون':'Color','الخط':'Font','محاذاة':'Align','إعادة':'Redo','تم النسخ':'Copied','تم الحذف':'Deleted','تطبيق':'Apply','لا توجد تعديلات أو تمييزات لحفظها':'No edits or highlights to save','المشاركة متاحة داخل التطبيق فقط':'Sharing works inside the app only','جاري تجهيز الملف...':'Preparing file...','قص':'Crop','قلب':'Flip','تعبئة':'Fill','حدود':'Border','بدون':'None','إضافة ملاحظة':'Add note','إضافة شكل':'Add shape','النص الجديد':'New text','الملاحظة':'Note','نص الملاحظة':'Note text','استبدال':'Replace','▭ مستطيل':'▭ Rectangle','◯ دائرة / بيضاوي':'◯ Circle / ellipse','／ خط':'／ Line','⬜ تبييض (إخفاء جزء من الصفحة)':'⬜ Whiteout (hide part of the page)','✎ تعديل':'✎ Edit','تصحيح الحروف العربية المتشابكة':'Fix joined Arabic letters','لا، صدّر الكل مباشرة':'No, export all directly','تم الإلغاء':'Cancelled','لون التعبئة':'Fill color','لون الحدود':'Border color',
'الرئيسية':'Home','ملفاتي':'My files','الأدوات':'Tools','الإعدادات':'Settings','رجوع':'Back','عن التطبيق':'About',
'آخر الملفات':'Recent files','أدوات سريعة':'Quick tools','كل الأدوات':'All tools','ابحث عن أداة، مثل: دمج أو ضغط':'Search tools, e.g. merge or compress',
'لا توجد أداة بهذا الاسم':'No tool with that name','ابحث في ملفاتك':'Search your files','استيراد ملفات من الهاتف أو السحابة':'Import files from phone or cloud',
'اضغط لاختيار الملفات':'Tap to choose files','تنفيذ وتنزيل':'Run and save','تصوير مستند':'Scan a document','فتح':'Open','مشاركة':'Share','حذف':'Delete','إغلاق':'Close','تصغير':'Zoom out','تكبير':'Zoom in',
'عرض':'View','تحويل':'Convert','تنظيم':'Organize','تحسين':'Enhance','أمان':'Security','تصوير':'Scan',
'عارض PDF':'PDF viewer','صور إلى PDF':'Images to PDF','PDF إلى صور':'PDF to images','استخراج النص OCR':'Extract text (OCR)','PDF إلى Word':'PDF to Word',
'دمج ملفات PDF':'Merge PDFs','تقسيم PDF':'Split PDF','ترتيب الصفحات':'Reorder pages','استخراج صفحات':'Extract pages','حذف صفحات':'Delete pages','تدوير صفحات':'Rotate pages',
'ترقيم الصفحات':'Page numbers','علامة مائية':'Watermark','توقيع بخط اليد':'Handwritten signature','ضغط PDF':'Compress PDF','حماية بكلمة سر':'Password protect','فك حماية الملف':'Remove password',
'تصوير المستندات':'Document scanner',
'انسخ صفحات محددة إلى ملف جديد، والملف الأصلي يبقى كما هو.':'Copy selected pages into a new file. The original stays unchanged.',
'ارسم توقيعك وضعه على الملف (توقيع مرسوم، وليس شهادة رقمية معتمدة).':'Draw your signature and place it on the file (a drawn signature, not a certified digital certificate).',
'حوّل الصور إلى ملف PDF واحد أو عدة ملفات.':'Turn images into one PDF or several PDFs.',
'استخرج كل صفحة من ملف PDF كصورة.':'Export every PDF page as an image.',
'ادمج عدة ملفات في ملف واحد. رتّب الملفات بالأسهم.':'Combine several files into one. Order them with the arrows.',
'قسّم الملف إلى صفحات منفصلة أو إلى أجزاء حسب نطاقات.':'Split a file into single pages or parts by ranges.',
'خذ صفحات محددة من كل ملف، مثل الصفحة الأولى فقط للطباعة.':'Take specific pages from each file, e.g. only the first page.',
'احذف صفحات غير مطلوبة من الملفات.':'Remove unwanted pages from files.',
'أدر كل الصفحات أو صفحات محددة.':'Rotate all pages or specific pages.',
'أضف رقم الصفحة أسفل كل صفحة.':'Add a page number at the bottom of every page.',
'قلّل حجم الملف بتحويل الصفحات إلى صور مضغوطة. النص لن يكون قابلا للتحديد بعدها.':'Reduce file size by converting pages to compressed images. Text will no longer be selectable.',
'أضف نصا (عربي أو إنجليزي) على كل الصفحات.':'Add text (Arabic or English) on every page.',
'ارسم توقيعك وضعه على الملف.':'Draw your signature and place it on the file.',
'اقرأ النص من صورة أو PDF ممسوح. الدقة تعتمد على وضوح الصورة.':'Read text from an image or scanned PDF. Accuracy depends on image quality.',
'شفّر الملف بكلمة سر (AES). احتفظ بها لأنه لا يمكن استرجاعها.':'Encrypt the file with a password (AES). Keep it safe; it cannot be recovered.',
'احفظ نسخة بدون كلمة سر، ويجب أن تعرف كلمة السر الحالية.':'Save a copy without a password. You must know the current password.',
'اعرض ملف PDF مع التكبير.':'View a PDF with zoom.',
'حوّل ملف PDF إلى مستند Word قابل للتعديل مع الحفاظ على الخطوط والفقرات والمحاذاة والصور. يدعم العربية والإنجليزية وأي لغة أخرى.':'Convert a PDF into an editable Word document keeping fonts, paragraphs, alignment and images. Supports Arabic, English and other languages.',
'كل عملية تصوير = ملف PDF واحد (بصفحة أو أكثر)، ويُحفظ تلقائيا في التنزيلات.':'Each scan = one PDF (one or more pages), saved automatically.',
'طريقة التحويل':'Conversion method','تلقائي: نص قابل للتعديل، وOCR للصفحات الممسوحة':'Auto: editable text, OCR for scanned pages','نص قابل للتعديل فقط':'Editable text only',
'OCR لكل الصفحات (للملفات الممسوحة أو عند ظهور أخطاء في الحروف)':'OCR for all pages (for scanned files or if letters look wrong)','مطابق للأصل تمامًا: صور الصفحات (غير قابل للتعديل)':'Exact look: page images (not editable)',
'لغة القراءة (OCR)':'Reading language (OCR)','تصحيح الحروف العربية المتشابكة (لا / الا / الآن)':'Fix joined Arabic letters (la / illa / alaan)','نعم':'Yes','لا':'No',
'صور JPG أو PNG أو WebP':'JPG, PNG or WebP images','ملفات PDF أو صور':'PDF files or images','ملفات PDF':'PDF files',
'الصفحات (مثال: 1-3,5)':'Pages (e.g. 1-3,5)','عدد الصور في كل ملف PDF':'Images per PDF','صيغة الصور':'Image format','PNG (جودة عالية)':'PNG (high quality)','JPG (حجم أصغر)':'JPG (smaller size)',
'طريقة التقسيم':'Split method','كل صفحة في ملف مستقل':'Each page as a separate file','كل عدد معين من الصفحات':'Every N pages','حسب نطاقات أحددها':'By ranges I set',
'عدد الصفحات في كل جزء':'Pages per part','النطاقات: كل نطاق يصبح ملفا (مثال: 1-3,4-6,9)':'Ranges: each range becomes a file (e.g. 1-3,4-6,9)',
'الناتج':'Output','ملف واحد يجمع كل الملفات':'One file combining all','ملف لكل PDF':'One file per PDF',
'الصفحات المراد حذفها (مثال: 2,4-5)':'Pages to delete (e.g. 2,4-5)','زاوية التدوير':'Rotation','90° مع عقارب الساعة':'90° clockwise','90° عكس عقارب الساعة':'90° counter-clockwise',
'الصفحات (اتركها فارغة للكل)':'Pages (leave empty for all)','المكان':'Position','المنتصف':'Center','اليسار':'Left','اليمين':'Right','الشكل':'Style','يبدأ الترقيم من':'Start numbering from',
'مستوى الضغط':'Compression level','جودة عالية':'High quality','متوسط':'Medium','أقصى ضغط':'Maximum compression',
'النص':'Text','الشفافية':'Opacity','خفيفة':'Light','متوسطة':'Medium','واضحة':'Strong','الاتجاه':'Direction','مائل':'Diagonal','أفقي':'Horizontal',
'الصفحة':'Page','الأخيرة':'Last','الأولى':'First','كل الصفحات':'All pages','المكان أسفل الصفحة':'Position at page bottom','اللغة':'Language','عربي + إنجليزي':'Arabic + English','عربي':'Arabic','إنجليزي':'English',
'كلمة السر':'Password','الملف محمي':'File is protected','اكتب كلمة السر لفتحه':'Enter the password to open it','كلمة السر غير صحيحة، حاول مرة أخرى':'Wrong password, try again',
'إزالة كلمة السر':'Remove password','اسم المستند (اختياري)':'Document name (optional)','استخرج النص':'Extract text','عرض الملف':'View file','نسخ النص':'Copy text','حفظ كملف TXT':'Save as TXT','تم النسخ ✓':'Copied ✓',
'مسح التوقيع':'Clear signature','توقيع إلكتروني':'Signature','ارسم توقيعك في المربع (توقيع مرسوم، وليس شهادة رقمية معتمدة)':'Draw your signature in the box (drawn signature, not a certified certificate)',
'اسحب ✥ لإعادة الترتيب، ⟳ للتدوير، ✕ للحذف.':'Drag ✥ to reorder, ⟳ to rotate, ✕ to delete.','حفظ الترتيب الجديد':'Save new order','جاري تجهيز الصفحات...':'Preparing pages...',
'مسح الكل':'Clear all','أعلى':'Up','أسفل':'Down','إزالة':'Remove','تم الحفظ ✓':'Saved ✓','تنزيل ZIP':'Download ZIP','تنزيل ':'Download ','جاري المعالجة...':'Processing...','اختر ملفات أولا':'Choose files first',
'استخدمها في الدمج':'Use in merge','صوّر مستند جديد':'Scan a new document',
'حفظ المستند':'Save document','اسم المستند':'Document name','حفظ':'Save','حفظ ومشاركة':'Save & share','تجاهل':'Discard','تم تجاهل المستند':'Document discarded','تم إلغاء التصوير':'Scan cancelled',
'تعذر فتح الماسح. حدّث خدمات Google Play وتأكد من الإنترنت أول مرة.':'Could not open the scanner. Update Google Play services and connect to the internet the first time.',
'التصوير متاح داخل تطبيق أندرويد فقط':'Scanning works only inside the Android app','متاح داخل تطبيق أندرويد فقط':'Available only inside the Android app',
'متابعة':'Continue','إلغاء':'Cancel','تأكيد':'Confirm','تراجع':'Undo','الكل':'All','المفضلة':'Favorites','الحديثة':'Recent','نقل':'Move','نسخ':'Copy','دمج':'Merge',
'ضغط':'Compress','تقسيم':'Split','تدوير':'Rotate','فك الحماية':'Unlock','إعادة تسمية':'Rename','الاسم الجديد':'New name','نسخ إلى مجلد':'Copy to folder','نقل إلى مجلد':'Move to folder',
'اسم المجلد':'Folder name','اتركه فارغًا للمجلد الرئيسي':'Leave empty for the main folder','أدوات PDF':'PDF tools','أدوات PDF ◂':'PDF tools ◂','طباعة':'Print','تصدير (Drive وغيره)':'Export (Drive etc.)',
'إزالة من المفضلة':'Remove from favorites','إضافة للمفضلة':'Add to favorites','تم حذف الملف':'File deleted','لا توجد ملفات بعد':'No files yet','لا توجد ملفات محفوظة بعد':'No saved files yet',
'اضغط زر الكاميرا لتصوير أول مستند.':'Tap the camera button to scan your first document.','صوّر أول مستند أو استورد ملفاتك لتظهر هنا.':'Scan your first document or import files to see them here.',
'صوّر مستندًا':'Scan a document','لا نتائج':'No results','جرّب كلمة أخرى أو اختر "الكل".':'Try another word or choose "All".',
'اختر ملفين PDF على الأقل للدمج':'Choose at least two PDFs to merge','تعذرت إعادة التسمية، ربما يوجد ملف بنفس الاسم':'Rename failed, a file with that name may exist','تعذر تنفيذ العملية':'Operation failed',
'تعذر إنشاء الملف':'Could not create the file','تعذر الكتابة':'Write failed','تعذر إنهاء الحفظ':'Could not finish saving','تعذر تجهيز الملف':'Could not prepare the file',
'الملف محمي بكلمة سر':'The file is password protected','الملف تالف أو ليس PDF صالحًا':'The file is damaged or not a valid PDF','الملف كبير جدًا على ذاكرة الجهاز، جرّب ملفًا أصغر':'File too large for device memory, try a smaller one',
'الملف مشفّر، استخدم "فك حماية الملف" أولًا':'The file is encrypted, use "Remove password" first','حدث خطأ غير متوقع':'Unexpected error',
'الضغط يحوّل الصفحات إلى صور، ولن يمكن تحديد النص أو البحث فيه بعد ذلك. الملف الأصلي يبقى كما هو.':'Compression turns pages into images, so text can no longer be selected or searched. The original stays unchanged.',
'تم تجاهل ملفات غير مناسبة لهذه الأداة':'Files not suitable for this tool were ignored','لم يتم العثور على نص':'No text found','كلمة السر 4 حروف على الأقل':'Password must be at least 4 characters','اكتب كلمة السر الحالية':'Enter the current password',
'ارسم التوقيع أولا':'Draw the signature first','اكتب نص العلامة المائية':'Enter the watermark text','انتظر تجهيز الصفحات':'Wait until pages are ready','اكتب النطاقات أولا، مثل 1-3,4-6':'Enter ranges first, e.g. 1-3,4-6',
'لا توجد صفحات مطابقة داخل الملف':'No matching pages in the file','تم إلغاء':'Cancelled',
'الإعدادات ':'Settings','المظهر':'Appearance','تلقائي':'Auto','فاتح':'Light','غامق':'Dark','مكان حفظ الملفات':'Save location','تغيير اسم المجلد':'Change folder name',
'تُحفظ الملفات داخل مجلد التنزيلات (Download). غيّر اسم المجلد كما تحب. ولحفظ نسخة في أي مكان آخر (Drive وغيره) فعّل الخيار التالي أو استخدم "تصدير" من قائمة الملف.':'Files are saved inside the Downloads folder. Change the folder name as you like. To save a copy anywhere else (Drive etc.) enable the option below or use "Export" from the file menu.',
'بعد كل حفظ، اسألني عن مكان نسخة إضافية':'After every save, ask where to save an extra copy','تم تغيير مجلد الحفظ':'Save folder changed','اسم المجلد الجديد':'New folder name','تعذر تغيير المجلد':'Could not change the folder',
'اللغة والمظهر':'Language & appearance','المجلد الحالي':'Current folder','سيُعاد تشغيل الواجهة لتطبيق اللغة':'The interface will reload to apply the language',
'الإصدار 1.0.0':'Version 1.0.0','تطبيق لتصوير المستندات وإدارة ملفات PDF والصور، وكل المعالجة تتم على جهازك.':'An app for scanning documents and managing PDF and image files. All processing happens on your device.',
'صاحب شركة Digitriex':'Owner of Digitriex','تواصل عبر WhatsApp':'Contact on WhatsApp','اتصال هاتفي':'Phone call','موقع الشركة':'Company website',
'اللغة، المظهر، مكان الحفظ':'Language, appearance, save location','دقة تامة':'Exact'
};
const PAT=[
 [/^تم اختيار (\d+) ملف \((.+)\)$/,'$1 file(s) selected ($2)'],[/^(\d+) ملف · (.+)$/,'$1 file(s) · $2'],[/^المتاح (.+) من (.+)$/,'Free $1 of $2'],
 [/^(\d+) صفحة · (.+)$/,'$1 pages · $2'],[/^(\d+) مستند$/,'$1 document(s)'],[/^تم حذف (\d+) ملفات$/,'$1 files deleted'],
 [/^جاري ضغط (\d+) ملف في ZIP\.\.\.$/,'Compressing $1 files into ZIP...'],[/^جاهز: (\d+) ملف داخل ملف ZIP واحد$/,'Ready: $1 files in one ZIP'],
 [/^جاهز: (\d+) (?:ملف|ملفات) بدون ضغط$/,'Ready: $1 file(s)'],[/^تم الحفظ: (.+)$/,'Saved: $1'],[/^تم حفظ (.+) في (.+)$/,'Saved $1 in $2'],
 [/^(.+): صفحة (\d+) من (\d+)$/,'$1: page $2 of $3'],[/^(.+): (\d+) صفحة ← (\d+) ملف$/,'$1: $2 pages → $3 file(s)'],[/^(.+) صفحة (\d+)$/,'$1 page $2'],
 [/^تم تجهيز (.+)$/,'Prepared $1'],[/^تمت إضافة (.+)$/,'Added $1'],[/^تمت معالجة (.+)$/,'Processed $1'],[/^قراءة (.+)$/,'Reading $1'],
 [/^تم حفظ النسخة الجديدة من (.+)$/,'Saved the new copy of $1'],[/^المجلدات الحالية: (.+)$/,'Current folders: $1'],[/^تعذر الحفظ: (.+)$/,'Could not save: $1'],
 [/^تعذر التنفيذ: (.+)$/,'Could not run: $1'],[/^تعذر قراءة (.+)$/,'Could not read $1'],[/^تعذر الاستيراد: (.+)$/,'Import failed: $1'],[/^(.+): الناتج لم يصغر، يُفضّل الاحتفاظ بالأصلي$/,'$1: output is not smaller, keep the original'],
 [/^(.+): مضغوط بالفعل، تم الإبقاء على الأصل$/,'$1: already compressed, original kept'],[/^(.+) محمي بكلمة سر ولا يمكن تعديله$/,'$1 is password protected and cannot be edited'],
 [/^صيغة الصفحات غير صحيحة: (.+)$/,'Invalid page format: $1'],[/^لا يمكن حذف كل صفحات (.+)$/,'Cannot delete all pages of $1'],
 [/^مستند_(.+)$/,'Document_$1'],[/^(.+): صفحة (\d+): قراءة النص بالـ OCR$/,'$1'],[/^صفحة (\d+): قراءة النص بالـ OCR$/,'Page $1: reading text with OCR'],
 [/^صفحة (\d+): لا يوجد نص قابل للاستخراج، جرّب طريقة OCR$/,'Page $1: no extractable text, try the OCR method'],[/^جاري إنشاء ملف Word\.\.\.$/,'Creating Word file...']
];
const trText=s=>{
  if(LANG!='en'||!/[\u0600-\u06FF]/.test(s))return s;
  const t=s.trim(),lead=s.slice(0,s.indexOf(t)),tail=s.slice(s.indexOf(t)+t.length);
  if(EN[t])return lead+EN[t]+tail;
  for(const [r,x] of PAT)if(r.test(t))return lead+t.replace(r,(...m)=>x.replace(/\$(\d)/g,(_,i)=>trText(m[+i])))+tail;
  return s;
};
window.trText=trText;
if(LANG=='en'){
  const ATT=['placeholder','aria-label','title','alt'];
  const fix=n=>{
    if(n.nodeType==3){if(n.parentNode&&/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName))return;const v=trText(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;return}
    if(n.nodeType!=1)return;
    for(const a of ATT)if(n.hasAttribute(a)){const v=trText(n.getAttribute(a));if(v!==n.getAttribute(a))n.setAttribute(a,v)}
    n.childNodes.forEach(fix);
  };
  new MutationObserver(ms=>ms.forEach(m=>{
    if(m.type=='characterData')fix(m.target);
    else if(m.type=='attributes')fix(m.target);
    else m.addedNodes.forEach(fix);
  })).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATT});
  fix(document.body);
  const _alert=window.confirm;window.confirm=m=>_alert(trText(m));
}

/* ---- شاشة الإعدادات ---- */
document.querySelectorAll('[data-lang-set]').forEach(b=>{
  b.classList.toggle('on',b.dataset.langSet==LANG);
  b.onclick=()=>{if(b.dataset.langSet==LANG)return;try{localStorage.setItem('lang',b.dataset.langSet)}catch(e){}location.reload()};
});
const rootName=()=>{try{return A?.getRoot?A.getRoot():'DigiScanner'}catch(e){return 'DigiScanner'}};
function paintRoot(){$('#sp').textContent='Download/'+rootName()}
$('#sp_edit').onclick=async()=>{
  const r=await ask({title:'تغيير اسم المجلد',sub:'المجلد الحالي: Download/'+rootName(),label:'اسم المجلد الجديد',value:rootName(),buttons:[['ok','تأكيد',1],['x','إلغاء']]});
  if(r.k!='ok')return;
  if(!A?.setRoot||!A.setRoot(r.v.trim()))return toast('تعذر تغيير المجلد');
  paintRoot();toast('تم تغيير مجلد الحفظ');
};
$('#sp_ask').checked=(()=>{try{return localStorage.getItem('askCopy')=='1'}catch(e){return false}})();
$('#sp_ask').onchange=e=>{try{localStorage.setItem('askCopy',e.target.checked?'1':'0')}catch(x){}};
/* بعد كل حفظ: اعرض تصدير نسخة إضافية إن فُعّل الخيار */
if(A?.end&&!A.__wrapped){
  const oldSave=DL.save;
  DL.save=async o=>{const r=await oldSave(o);let on=false;try{on=localStorage.getItem('askCopy')=='1'}catch(e){}if(on&&A.exportLast)setTimeout(()=>A.exportLast(),400);return r};
}
paintRoot();
