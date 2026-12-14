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
      @Override public void handleOnBackPressed() { moveTaskToBack(true); }
    });
    web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
  }

  private void js(String code) { web.evaluateJavascript(code, null); }
  private void error(Exception e) { js("onScanError(" + org.json.JSONObject.quote(String.valueOf(e.getMessage())) + ")"); }

  class Bridge {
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
