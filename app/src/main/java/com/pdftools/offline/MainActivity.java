package com.pdftools.offline;

import android.content.*;
import android.net.Uri;
import android.os.*;
import android.print.*;
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader;
import com.tom_roush.pdfbox.pdmodel.PDDocument;
import com.tom_roush.pdfbox.pdmodel.encryption.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.*;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.*;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.webkit.WebViewAssetLoader;
import com.google.mlkit.vision.documentscanner.*;
import java.io.*;
import java.nio.file.Files;

public class MainActivity extends ComponentActivity {
  private WebView web;
  private ValueCallback<Uri[]> picker;
  private Uri outUri;
  private OutputStream out;
  private Uri exportFrom;
  private String root() {
    return Environment.DIRECTORY_DOWNLOADS + "/" + getSharedPreferences("cfg", MODE_PRIVATE).getString("root", "DigiScanner");
  }

  private final ActivityResultLauncher<Intent> create = registerForActivityResult(
      new ActivityResultContracts.StartActivityForResult(), r -> {
        if (r.getResultCode() != RESULT_OK || r.getData() == null || exportFrom == null) return;
        try (InputStream in = getContentResolver().openInputStream(exportFrom);
             OutputStream o = getContentResolver().openOutputStream(r.getData().getData())) {
          pipe(in, o);
          android.widget.Toast.makeText(this, "تم التصدير", android.widget.Toast.LENGTH_SHORT).show();
        } catch (Exception e) { android.widget.Toast.makeText(this, "تعذر التصدير", android.widget.Toast.LENGTH_SHORT).show(); }
      });

  private static void pipe(InputStream in, OutputStream o) throws IOException {
    byte[] buf = new byte[65536];
    for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
  }

  private final ActivityResultLauncher<Intent> pick = registerForActivityResult(
      new ActivityResultContracts.StartActivityForResult(), r -> {
        if (picker == null) return;
        Uri[] uris = null;
        Intent d = r.getData();
        if (r.getResultCode() == RESULT_OK && d != null) {
          ClipData c = d.getClipData();
          if (c != null) {
            uris = new Uri[c.getItemCount()];
            for (int i = 0; i < uris.length; i++) uris[i] = c.getItemAt(i).getUri();
          } else if (d.getData() != null) uris = new Uri[]{d.getData()};
        }
        picker.onReceiveValue(uris);
        picker = null;
      });

  private final ActivityResultLauncher<IntentSenderRequest> scanner = registerForActivityResult(
      new ActivityResultContracts.StartIntentSenderForResult(), r -> {
        if (r.getResultCode() != RESULT_OK) return;
        GmsDocumentScanningResult res = GmsDocumentScanningResult.fromActivityResultIntent(r.getData());
        if (res == null || res.getPdf() == null) return;
        try (InputStream in = getContentResolver().openInputStream(res.getPdf().getUri())) {
          File f = new File(new File(getCacheDir(), "scan"), "last.pdf");
          Files.copy(in, f.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
          js("onScan()");
        } catch (IOException e) { error(e); }
      });

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    if (getActionBar() != null) getActionBar().hide();
    File scanDir = new File(getCacheDir(), "scan");
    scanDir.mkdirs();
    web = new WebView(this);
    web.setFitsSystemWindows(true);
    setContentView(web);
    WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
        .addPathHandler("/assets/file/", id -> {
          try {
            Uri u = ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, Long.parseLong(id));
            return new WebResourceResponse(getContentResolver().getType(u), null, getContentResolver().openInputStream(u));
          } catch (Exception e) { return null; }
        })
        .addPathHandler("/assets/scan/", new WebViewAssetLoader.InternalStoragePathHandler(this, scanDir))
        .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
        .build();
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        return loader.shouldInterceptRequest(q.getUrl());
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl();
        if ("appassets.androidplatform.net".equals(u.getHost())) return false;
        open(new Intent(Intent.ACTION_VIEW, u));
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) {
        boolean debug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (debug && getIntent().getBooleanExtra("selftest", false))
          js("document.body.append(Object.assign(document.createElement('script'),{src:'selftest.js'}))");
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        recreate();
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        Intent i = p.createIntent();
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
        try { pick.launch(i); } catch (ActivityNotFoundException e) { picker = null; return false; }
        return true;
      }
    });
    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      @Override public void handleOnBackPressed() {
        web.evaluateJavascript("window.goBack&&goBack()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
      }
    });
    web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    takeIncoming(getIntent());
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    setIntent(i);
    if (takeIncoming(i)) js("window.onIncoming&&onIncoming()");
  }

  private String inName, inMime;
  /** ينسخ الملف المُرسَل من تطبيق آخر (فتح بـ / مشاركة) إلى مجلد مؤقت ليقرأه الـ WebView */
  private boolean takeIncoming(Intent i) {
    if (i == null) return false;
    String a = i.getAction();
    Uri u = null;
    if (Intent.ACTION_SEND.equals(a)) {
      u = i.getParcelableExtra(Intent.EXTRA_STREAM);
    } else if (Intent.ACTION_VIEW.equals(a) || Intent.ACTION_EDIT.equals(a)) u = i.getData();
    if (u == null) return false;
    String mime = i.getType() != null ? i.getType() : getContentResolver().getType(u);
    String name = null;
    try (android.database.Cursor c = getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
      if (c != null && c.moveToFirst()) name = c.getString(0);
    } catch (Exception ignored) {}
    if (name == null || name.isEmpty()) name = u.getLastPathSegment() == null ? "document" : u.getLastPathSegment();
    if (mime == null) mime = name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream";
    try (InputStream in = getContentResolver().openInputStream(u)) {
      File f = new File(new File(getCacheDir(), "scan"), "incoming.bin");
      Files.copy(in, f.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
    } catch (Exception e) { return false; }
    inName = name; inMime = mime;
    i.setAction(Intent.ACTION_MAIN);
    return true;
  }

  @Override protected void onDestroy() {
    web.destroy();
    super.onDestroy();
  }

  private void open(Intent i) {
    try { startActivity(i); }
    catch (ActivityNotFoundException e) { android.widget.Toast.makeText(this, "لا يوجد تطبيق لفتح هذا", android.widget.Toast.LENGTH_SHORT).show(); }
  }

  private void js(String code) { web.evaluateJavascript(code, null); }
  private void error(Exception e) { js("onScanError(" + org.json.JSONObject.quote(String.valueOf(e.getMessage())) + ")"); }

  class Bridge {
    @JavascriptInterface public String incoming() {
      if (inName == null) return "";
      String r = "{\"name\":" + org.json.JSONObject.quote(inName) + ",\"mime\":" + org.json.JSONObject.quote(inMime) + "}";
      inName = null;
      return r;
    }
    @JavascriptInterface public void view() {
      runOnUiThread(() -> {
        if (outUri == null) return;
        open(new Intent(Intent.ACTION_VIEW).setDataAndType(outUri, getContentResolver().getType(outUri))
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
      });
    }
    @JavascriptInterface public void share() {
      runOnUiThread(() -> {
        if (outUri == null) return;
        Intent i = new Intent(Intent.ACTION_SEND).setType(getContentResolver().getType(outUri))
            .putExtra(Intent.EXTRA_STREAM, outUri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", outUri));
        open(Intent.createChooser(i, "مشاركة"));
      });
    }
    private Uri uri(String id) {
      return ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, Long.parseLong(id));
    }
    @JavascriptInterface public String list() {
      org.json.JSONArray a = new org.json.JSONArray();
      String[] cols = {MediaStore.Downloads._ID, MediaStore.Downloads.DISPLAY_NAME, MediaStore.Downloads.SIZE, MediaStore.Downloads.RELATIVE_PATH, MediaStore.Downloads.DATE_ADDED};
      String p = MediaStore.Downloads.RELATIVE_PATH;
      try (android.database.Cursor c = getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cols,
          p + " LIKE ? OR " + p + " LIKE ?", new String[]{root() + "%", Environment.DIRECTORY_DOWNLOADS + "/DigiScanner%"},
          MediaStore.Downloads.DATE_ADDED + " DESC")) {
        while (c != null && c.moveToNext() && a.length() < 1000)
          a.put(new org.json.JSONObject().put("id", c.getString(0)).put("name", c.getString(1)).put("size", c.getLong(2)).put("path", c.getString(3)).put("date", c.getLong(4)));
      } catch (Exception ignored) {}
      return a.toString();
    }
    private String folder(String name) {
      String f = name.replaceAll("[\\\\/:*?\"<>|]", "_").replace("..", "_").trim();
      return f.isEmpty() ? root() : root() + "/" + f;
    }
    private boolean change(String id, String key, String value) {
      try {
        ContentValues v = new ContentValues();
        v.put(key, value);
        return getContentResolver().update(uri(id), v, null, null) > 0;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean rename(String id, String name) {
      return change(id, MediaStore.Downloads.DISPLAY_NAME, name.replaceAll("[\\\\/:*?\"<>|]", "_"));
    }
    @JavascriptInterface public boolean move(String id, String to) {
      return change(id, MediaStore.Downloads.RELATIVE_PATH, folder(to));
    }
    @JavascriptInterface public boolean copy(String id, String to) {
      try (android.database.Cursor c = getContentResolver().query(uri(id), new String[]{MediaStore.Downloads.DISPLAY_NAME}, null, null, null)) {
        if (c == null || !c.moveToFirst()) return false;
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, c.getString(0));
        v.put(MediaStore.Downloads.RELATIVE_PATH, folder(to));
        Uri n = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (InputStream in = getContentResolver().openInputStream(uri(id)); OutputStream o = getContentResolver().openOutputStream(n)) {
          pipe(in, o);
        }
        return true;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public String storage() {
      StatFs s = new StatFs(Environment.getExternalStorageDirectory().getPath());
      return "{\"total\":" + s.getTotalBytes() + ",\"free\":" + s.getAvailableBytes() + "}";
    }
    @JavascriptInterface public void shareMany(String ids) {
      runOnUiThread(() -> {
        java.util.ArrayList<Uri> list = new java.util.ArrayList<>();
        for (String id : ids.split(",")) list.add(uri(id));
        Intent i = new Intent(Intent.ACTION_SEND_MULTIPLE).setType("*/*")
            .putParcelableArrayListExtra(Intent.EXTRA_STREAM, list).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        ClipData clip = ClipData.newRawUri("", list.get(0));
        for (int k = 1; k < list.size(); k++) clip.addItem(new ClipData.Item(list.get(k)));
        i.setClipData(clip);
        open(Intent.createChooser(i, "مشاركة"));
      });
    }
    @JavascriptInterface public void exportFile(String id) {
      runOnUiThread(() -> {
        String name = "document";
        try (android.database.Cursor c = getContentResolver().query(uri(id), new String[]{MediaStore.Downloads.DISPLAY_NAME}, null, null, null)) {
          if (c != null && c.moveToFirst()) name = c.getString(0);
        }
        exportFrom = uri(id);
        create.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(getContentResolver().getType(exportFrom)).putExtra(Intent.EXTRA_TITLE, name));
      });
    }
    @JavascriptInterface public void print(String id) {
      runOnUiThread(() -> {
        Uri u = uri(id);
        ((PrintManager) getSystemService(PRINT_SERVICE)).print("DigiScanner", new PrintDocumentAdapter() {
          @Override public void onLayout(PrintAttributes a, PrintAttributes b, CancellationSignal s, LayoutResultCallback cb, Bundle extras) {
            cb.onLayoutFinished(new PrintDocumentInfo.Builder("document.pdf")
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
          }
          @Override public void onWrite(PageRange[] pages, ParcelFileDescriptor to, CancellationSignal s, WriteResultCallback cb) {
            try (InputStream in = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(to.getFileDescriptor())) {
              pipe(in, o);
              cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            } catch (Exception e) { cb.onWriteFailed(e.getMessage()); }
          }
        }, null);
      });
    }
    @JavascriptInterface public boolean tmpBegin() {
      try { out = new FileOutputStream(new File(getCacheDir(), "tmp.pdf")); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void crypt(String name, String password, boolean lock) {
      new Thread(() -> {
        File tmp = new File(getCacheDir(), "tmp.pdf");
        String error = null;
        try {
          out.close();
          PDFBoxResourceLoader.init(getApplicationContext());
          try (PDDocument d = lock ? PDDocument.load(tmp) : PDDocument.load(tmp, password)) {
            if (lock) {
              StandardProtectionPolicy p = new StandardProtectionPolicy(password, password, new AccessPermission());
              p.setEncryptionKeyLength(128);
              p.setPreferAES(true);
              d.protect(p);
            } else d.setAllSecurityToBeRemoved(true);
            if (!begin(name)) throw new IOException("تعذر إنشاء الملف");
            d.save(out);
            if (!end()) throw new IOException("تعذر الحفظ");
          }
        } catch (InvalidPasswordException e) {
          error = lock ? "الملف محمي بالفعل" : "كلمة السر غير صحيحة";
        } catch (Exception e) { error = String.valueOf(e.getMessage()); }
        tmp.delete();
        String code = "onCrypt(" + (error == null) + "," + org.json.JSONObject.quote(error == null ? "" : error) + ")";
        runOnUiThread(() -> js(code));
      }).start();
    }
    @JavascriptInterface public void openFile(String id) {
      runOnUiThread(() -> {
        Uri u = uri(id);
        open(new Intent(Intent.ACTION_VIEW).setDataAndType(u, getContentResolver().getType(u)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
      });
    }
    @JavascriptInterface public void shareFile(String id) {
      runOnUiThread(() -> {
        Uri u = uri(id);
        Intent i = new Intent(Intent.ACTION_SEND).setType(getContentResolver().getType(u))
            .putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", u));
        open(Intent.createChooser(i, "مشاركة"));
      });
    }
    @JavascriptInterface public void deleteFile(String id) {
      try { getContentResolver().delete(uri(id), null, null); } catch (Exception ignored) {}
    }
    @JavascriptInterface public void bars(boolean dark) {
      runOnUiThread(() -> {
        int c = android.graphics.Color.parseColor(dark ? "#0B1220" : "#F8F9FF");
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        getWindow().getDecorView().setBackgroundColor(c);
        int light = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : light);
      });
    }
    @JavascriptInterface public void shareText(String text) {
      runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
    }
    @JavascriptInterface public void openUrl(String url) {
      if (!url.startsWith("https://")) return;
      runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { } });
    }
    @JavascriptInterface public void fullscreen(boolean on) {
      if (android.os.Build.VERSION.SDK_INT < 30) return;
      runOnUiThread(() -> {
        android.view.WindowInsetsController c = getWindow().getInsetsController();
        if (c == null) return;
        if (on) { c.hide(android.view.WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        else c.show(android.view.WindowInsets.Type.systemBars());
      });
    }
    @JavascriptInterface public String getRoot() {
      return getSharedPreferences("cfg", MODE_PRIVATE).getString("root", "DigiScanner");
    }
    @JavascriptInterface public boolean setRoot(String name) {
      String n = name.replaceAll("[\\\\/:*?\"<>|]", "_").replace("..", "_").trim();
      if (n.isEmpty()) return false;
      getSharedPreferences("cfg", MODE_PRIVATE).edit().putString("root", n).apply();
      return true;
    }
    @JavascriptInterface public void exportLast() {
      runOnUiThread(() -> {
        if (outUri == null) return;
        exportFrom = outUri;
        String name = "document";
        try (android.database.Cursor c = getContentResolver().query(outUri, new String[]{MediaStore.Downloads.DISPLAY_NAME}, null, null, null)) {
          if (c != null && c.moveToFirst()) name = c.getString(0);
        }
        create.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(getContentResolver().getType(outUri)).putExtra(Intent.EXTRA_TITLE, name));
      });
    }
    @JavascriptInterface public void scan() {
      runOnUiThread(() -> {
        GmsDocumentScannerOptions o = new GmsDocumentScannerOptions.Builder()
            .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL)
            .setGalleryImportAllowed(true)
            .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_PDF)
            .build();
        GmsDocumentScanning.getClient(o).getStartScanIntent(MainActivity.this)
            .addOnSuccessListener(s -> scanner.launch(new IntentSenderRequest.Builder(s).build()))
            .addOnFailureListener(MainActivity.this::error);
      });
    }
    @JavascriptInterface public boolean begin(String name) {
      try {
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, name);
        v.put(MediaStore.Downloads.RELATIVE_PATH, root());
        v.put(MediaStore.Downloads.IS_PENDING, 1);
        outUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        out = getContentResolver().openOutputStream(outUri);
        return out != null;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean chunk(String s) {
      try { out.write(Base64.decode(s, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean end() {
      try {
        out.close();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.IS_PENDING, 0);
        getContentResolver().update(outUri, v, null, null);
        return true;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void abort() {
      try { out.close(); } catch (Exception ignored) {}
      getContentResolver().delete(outUri, null, null);
    }
  }
}
