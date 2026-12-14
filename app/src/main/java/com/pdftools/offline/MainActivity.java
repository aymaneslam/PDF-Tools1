package com.pdftools.offline;

import android.content.*;
import android.net.Uri;
import android.os.*;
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
      String[] cols = {MediaStore.Downloads._ID, MediaStore.Downloads.DISPLAY_NAME, MediaStore.Downloads.SIZE};
      try (android.database.Cursor c = getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cols,
          MediaStore.Downloads.RELATIVE_PATH + " LIKE ?", new String[]{Environment.DIRECTORY_DOWNLOADS + "/PDF-Tools%"},
          MediaStore.Downloads.DATE_ADDED + " DESC")) {
        while (c != null && c.moveToNext() && a.length() < 200)
          a.put(new org.json.JSONObject().put("id", c.getString(0)).put("name", c.getString(1)).put("size", c.getLong(2)));
      } catch (Exception ignored) {}
      return a.toString();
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
        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/PDF-Tools");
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
