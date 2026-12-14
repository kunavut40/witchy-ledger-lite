package app.witchyledger.lite;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private static final String GITHUB_LATEST_API = "https://api.github.com/repos/kunavut40/witchy-ledger-lite/releases/latest";
  private WebView web;
  private FrameLayout frame;
  private ValueCallback<Uri[]> upload;
  private String pendingExport;
  private File pendingInstallApk;
  private volatile boolean updateDownloading = false;

  @Override
  public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setDecorFitsSystemWindows(false);
    getWindow().setStatusBarColor(Color.parseColor("#090b10"));
    getWindow().setNavigationBarColor(Color.parseColor("#090b10"));

    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#090b10"));

    frame = new FrameLayout(this);
    frame.setBackgroundColor(Color.parseColor("#090b10"));
    frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
    setContentView(frame);

    frame.setOnApplyWindowInsetsListener((v, i) -> {
      android.graphics.Insets bars = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
      v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
      return WindowInsets.CONSUMED;
    });

    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(true);
    settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.addJavascriptInterface(new ExportBridge(), "WitchyNative");

    web.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
        return !"appassets.androidplatform.net".equals(req.getUrl().getHost());
      }

      @Override
      public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        Uri u = req.getUrl();
        if (!"https".equals(u.getScheme()) || !"appassets.androidplatform.net".equals(u.getHost())) {
          return error();
        }
        try {
          String file = u.getPath();
          if (file == null || file.equals("/")) file = "/index.html";
          if (file.contains("..")) return error();
          String ext = file.substring(file.lastIndexOf('.') + 1);
          String mime = ext.equals("js") ? "application/javascript"
              : ext.equals("css") ? "text/css"
              : ext.equals("html") ? "text/html"
              : ext.equals("svg") ? "image/svg+xml"
              : ext.equals("png") ? "image/png"
              : (ext.equals("jpg") || ext.equals("jpeg")) ? "image/jpeg"
              : "application/octet-stream";
          return new WebResourceResponse(
              mime,
              "UTF-8",
              200,
              "OK",
              Collections.singletonMap("Cache-Control", "no-store"),
              getAssets().open("www" + file)
          );
        } catch (Exception e) {
          return error();
        }
      }
    });

    web.setWebChromeClient(new WebChromeClient() {
      @Override
      public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (upload != null) upload.onReceiveValue(null);
        upload = callback;
        Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        choose.setType("application/json");
        choose.addCategory(Intent.CATEGORY_OPENABLE);
        try {
          startActivityForResult(choose, 101);
        } catch (Exception e) {
          upload.onReceiveValue(null);
          upload = null;
        }
        return true;
      }
    });

    if (android.os.Build.VERSION.SDK_INT >= 33) {
      getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
          android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
          this::navigateBack
      );
    }

    web.loadUrl("https://appassets.androidplatform.net/");
    AlarmReceiver.stopCurrentAlarm();
  }

  @Override
  protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    AlarmReceiver.stopCurrentAlarm();
  }

  private WebResourceResponse error() {
    return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  public class ExportBridge {
    @JavascriptInterface
    public void requestNotifyPermission() {
      if (android.os.Build.VERSION.SDK_INT >= 33) {
        runOnUiThread(() -> {
          if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 201);
          }
        });
      }
    }

    @JavascriptInterface
    public void stopAlarmSound() {
      AlarmReceiver.stopCurrentAlarm();
    }

    @JavascriptInterface
    public void scheduleTaskAlarm(String taskId, String title, String body, long triggerAtMs) {
      if (triggerAtMs <= System.currentTimeMillis()) return;
      requestNotifyPermission();
      AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
      if (am == null) return;
      int notifId = Math.abs(taskId.hashCode());
      Intent i = new Intent(MainActivity.this, AlarmReceiver.class);
      i.setAction(AlarmReceiver.ACTION_FIRE);
      i.putExtra("notifId", notifId);
      i.putExtra("title", title);
      i.putExtra("body", body);
      PendingIntent pi = PendingIntent.getBroadcast(MainActivity.this, notifId, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      try {
        if (android.os.Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
          am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        } else {
          am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        }
      } catch (SecurityException se) {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
      }
    }

    @JavascriptInterface
    public void cancelTaskAlarm(String taskId) {
      AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
      if (am == null) return;
      int notifId = Math.abs(taskId.hashCode());
      Intent i = new Intent(MainActivity.this, AlarmReceiver.class);
      i.setAction(AlarmReceiver.ACTION_FIRE);
      PendingIntent pi = PendingIntent.getBroadcast(MainActivity.this, notifId, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      am.cancel(pi);
    }

    @JavascriptInterface
    public void setSystemBars(String hexColor, boolean isLight) {
      runOnUiThread(() -> {
        try {
          int color = Color.parseColor(hexColor);
          getWindow().setStatusBarColor(color);
          getWindow().setNavigationBarColor(color);
          if (frame != null) frame.setBackgroundColor(color);
          if (web != null) web.setBackgroundColor(color);
          WindowInsetsController ctrl = getWindow().getInsetsController();
          if (ctrl != null) {
            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            ctrl.setSystemBarsAppearance(isLight ? mask : 0, mask);
          }
        } catch (Exception ignored) {
        }
      });
    }

    @JavascriptInterface
    public String getAppVersion() {
      try {
        PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
        return info.versionName != null ? info.versionName : "1.7.0-lite";
      } catch (Exception e) {
        return "1.7.0-lite";
      }
    }

    @JavascriptInterface
    public void openExternalUrl(String url) {
      if (url == null || !url.startsWith("https://")) return;
      runOnUiThread(() -> {
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) {
        }
      });
    }

    @JavascriptInterface
    public void checkAppUpdate(boolean silent) {
      new Thread(() -> {
        JSONObject res = new JSONObject();
        try {
          res.put("silent", silent);
          HttpURLConnection conn = (HttpURLConnection) new URL(GITHUB_LATEST_API).openConnection();
          conn.setRequestMethod("GET");
          conn.setConnectTimeout(10000);
          conn.setReadTimeout(12000);
          conn.setRequestProperty("Accept", "application/vnd.github+json");
          conn.setRequestProperty("User-Agent", "WitchyLedgerLite-Android");
          int code = conn.getResponseCode();
          if (code != 200) {
            throw new Exception("HTTP " + code);
          }
          StringBuilder sb = new StringBuilder();
          try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
          }
          JSONObject rel = new JSONObject(sb.toString());
          String tag = rel.optString("tag_name", "");
          String title = rel.optString("name", tag);
          String body = rel.optString("body", "");
          String htmlUrl = rel.optString("html_url", "https://github.com/kunavut40/witchy-ledger-lite/releases");
          String apkUrl = "";
          String apkName = "";
          long apkSize = 0;
          JSONArray assets = rel.optJSONArray("assets");
          if (assets != null) {
            for (int i = 0; i < assets.length(); i++) {
              JSONObject a = assets.getJSONObject(i);
              String n = a.optString("name", "");
              if (n.toLowerCase().endsWith(".apk")) {
                apkName = n;
                apkUrl = a.optString("browser_download_url", "");
                apkSize = a.optLong("size", 0);
                break;
              }
            }
          }
          res.put("ok", true);
          res.put("tag", tag);
          res.put("name", title);
          res.put("body", body);
          res.put("htmlUrl", htmlUrl);
          res.put("apkUrl", apkUrl);
          res.put("apkName", apkName);
          res.put("apkSize", apkSize);
        } catch (Exception e) {
          try {
            res.put("ok", false);
            res.put("silent", silent);
            res.put("error", e.getMessage() != null ? e.getMessage() : "network error");
          } catch (Exception ignored) {
          }
        }
        final String jsPayload = res.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
        runOnUiThread(() -> {
          if (web != null) {
            web.evaluateJavascript("window.__onNativeUpdateCheck && window.__onNativeUpdateCheck(" + jsPayload + ")", null);
          }
        });
      }).start();
    }

    @JavascriptInterface
    public void downloadAndInstallUpdate(String apkUrl) {
      if (apkUrl == null || (!apkUrl.startsWith("https://github.com/") && !apkUrl.startsWith("https://objects.githubusercontent.com/") && !apkUrl.startsWith("https://release-assets.githubusercontent.com/"))) {
        emitUpdateProgress("error", 0, "URL ไม่ปลอดภัยหรือไม่ได้มาจาก GitHub");
        return;
      }
      if (updateDownloading) return;
      updateDownloading = true;
      emitUpdateProgress("downloading", 0, "กำลังเชื่อมต่อ GitHub...");
      new Thread(() -> {
        try {
          HttpURLConnection conn = openFollowingRedirects(apkUrl, 6);
          int code = conn.getResponseCode();
          if (code != 200) throw new Exception("HTTP " + code);
          long total = conn.getContentLengthLong();
          File dir = new File(getCacheDir(), "updates");
          if (!dir.exists()) dir.mkdirs();
          File outFile = new File(dir, "update.apk");
          if (outFile.exists()) outFile.delete();

          byte[] buf = new byte[16384];
          long received = 0;
          int lastPct = -1;
          try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(outFile)) {
            int n;
            while ((n = in.read(buf)) != -1) {
              out.write(buf, 0, n);
              received += n;
              if (total > 0) {
                int pct = (int) Math.min(99, (received * 100L) / total);
                if (pct >= lastPct + 4) {
                  lastPct = pct;
                  emitUpdateProgress("downloading", pct, "กำลังดาวน์โหลด " + pct + "%");
                }
              }
            }
          }
          emitUpdateProgress("downloaded", 100, "ดาวน์โหลดเสร็จสิ้น กำลังเปิดตัวติดตั้ง...");
          runOnUiThread(() -> launchApkInstaller(outFile));
        } catch (Exception e) {
          emitUpdateProgress("error", 0, e.getMessage() != null ? e.getMessage() : "ดาวน์โหลดไม่สำเร็จ");
        } finally {
          updateDownloading = false;
        }
      }).start();
    }

    @JavascriptInterface
    public void exportFile(String name, String content, String mime) {
      if (content.length() > 25000000) return;
      runOnUiThread(() -> {
        if (pendingExport != null) {
          Toast.makeText(MainActivity.this, "กรุณาบันทึกไฟล์ก่อนหน้าให้เสร็จก่อน", Toast.LENGTH_SHORT).show();
          return;
        }
        pendingExport = content;
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        save.addCategory(Intent.CATEGORY_OPENABLE);
        save.setType(mime.startsWith("text/csv") ? "text/csv" : "application/json");
        save.putExtra(Intent.EXTRA_TITLE, name.replaceAll("[^a-zA-Z0-9._-]", "_"));
        try {
          startActivityForResult(save, 102);
        } catch (Exception e) {
          pendingExport = null;
        }
      });
    }
  }

  @Override
  protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (request == 101 && upload != null) {
      upload.onReceiveValue(result == RESULT_OK && data != null ? new Uri[]{data.getData()} : null);
      upload = null;
    }
    if (request == 102) {
      if (result == RESULT_OK && data != null && pendingExport != null) {
        try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
          out.write(pendingExport.getBytes(StandardCharsets.UTF_8));
          Toast.makeText(this, "บันทึกไฟล์เรียบร้อยแล้ว", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
          Toast.makeText(this, "ไม่สามารถบันทึกไฟล์ได้", Toast.LENGTH_LONG).show();
        }
      }
      pendingExport = null;
    }
    if (request == 103 && pendingInstallApk != null) {
      File apk = pendingInstallApk;
      pendingInstallApk = null;
      if (android.os.Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) {
        launchApkInstaller(apk);
      } else {
        emitUpdateProgress("error", 0, "กรุณาอนุญาตการติดตั้งแอปจากแหล่งนี้ในการตั้งค่าเครื่องก่อน");
      }
    }
  }

  private HttpURLConnection openFollowingRedirects(String rawUrl, int maxHops) throws Exception {
    String current = rawUrl;
    for (int i = 0; i <= maxHops; i++) {
      if (!current.startsWith("https://")) throw new SecurityException("Blocked non-HTTPS redirect");
      HttpURLConnection c = (HttpURLConnection) new URL(current).openConnection();
      c.setInstanceFollowRedirects(false);
      c.setConnectTimeout(12000);
      c.setReadTimeout(20000);
      c.setRequestProperty("User-Agent", "WitchyLedgerLite-Android");
      int code = c.getResponseCode();
      if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
        String loc = c.getHeaderField("Location");
        c.disconnect();
        if (loc == null || loc.isEmpty()) throw new Exception("Invalid redirect");
        current = loc;
        continue;
      }
      return c;
    }
    throw new Exception("Too many redirects");
  }

  private void emitUpdateProgress(String status, int percent, String message) {
    try {
      JSONObject p = new JSONObject();
      p.put("status", status);
      p.put("percent", percent);
      p.put("message", message);
      final String js = p.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
      runOnUiThread(() -> {
        if (web != null) {
          web.evaluateJavascript("window.__onNativeUpdateProgress && window.__onNativeUpdateProgress(" + js + ")", null);
        }
      });
    } catch (Exception ignored) {
    }
  }

  private void launchApkInstaller(File apkFile) {
    if (apkFile == null || !apkFile.exists()) {
      emitUpdateProgress("error", 0, "ไม่พบไฟล์ติดตั้งที่ดาวน์โหลด");
      return;
    }
    try {
      if (android.os.Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
        pendingInstallApk = apkFile;
        emitUpdateProgress("need_permission", 100, "กรุณากดอนุญาตติดตั้งแอปที่ไม่รู้จักแล้วกดย้อนกลับ");
        Intent perm = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
        startActivityForResult(perm, 103);
        return;
      }
      Uri contentUri = Uri.parse("content://app.witchyledger.lite.apkprovider/" + apkFile.getName());
      Intent install = new Intent(Intent.ACTION_VIEW);
      install.setDataAndType(contentUri, "application/vnd.android.package-archive");
      install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
      startActivity(install);
      emitUpdateProgress("ready", 100, "เปิดหน้าติดตั้งแอปแล้ว");
    } catch (Exception e) {
      emitUpdateProgress("error", 0, "เปิดหน้าติดตั้งไม่สำเร็จ: " + (e.getMessage() != null ? e.getMessage() : "unknown"));
    }
  }

  @Override
  public void onBackPressed() {
    navigateBack();
  }

  private void navigateBack() {
    web.evaluateJavascript("window.WitchyBack ? window.WitchyBack() : false", value -> {
      if (!"true".equals(value)) {
        finish();
      }
    });
  }

  @Override
  protected void onDestroy() {
    if (web != null) {
      web.removeJavascriptInterface("WitchyNative");
      web.destroy();
    }
    super.onDestroy();
  }
}
