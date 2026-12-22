package io.github.uvaysiddin75.ladya;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Оболочка «Ладьи». Все файлы игр лежат внутри приложения (assets/site) и открываются
 * под адресом настоящего сайта, поэтому игры работают без интернета, а аккаунты общие с сайтом.
 */
public class MainActivity extends Activity {
    private static final String HOST = "uvaysiddin75.github.io";
    private static final String BASE = "/ladya_-/";
    private static final String HOME = "https://" + HOST + BASE;

    private static final int ASK_NOTIFY = 1;
    private static long lastGone;

    private FrameLayout root;
    private WebView web;
    private View full;
    private WebChromeClient.CustomViewCallback fullDone;
    private TextToSpeech tts;
    private volatile boolean ttsReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.plum));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((v, in) -> { pad(in); return in; });
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {           // на устройстве нет или сломан WebView
            Toast.makeText(this, R.string.no_webview, Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        setup();
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        tts = new TextToSpeech(getApplicationContext(), s -> {
            ttsReady = s == TextToSpeech.SUCCESS;
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.__ladyaVoices&&__ladyaVoices()", null); });
        });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        if (state == null || web.restoreState(state) == null) web.loadUrl(address(getIntent()));
    }

    /** Адрес из ссылки-приглашения или главная страница. */
    private static String address(Intent i) {
        Uri u = i == null ? null : i.getData();
        return u != null && inside(u) ? u.toString() : HOME;
    }

    private static boolean inside(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(BASE);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void setup() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " LadyaApp/" + BuildInfo.version(this));
        web.setBackgroundColor(getColor(R.color.plum));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "LadyaAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
    }

    /** Отступы от вырезов экрана, системных полос и клавиатуры. */
    private void pad(WindowInsets in) {
        if (full != null) { root.setPadding(0, 0, 0, 0); return; }
        if (Build.VERSION.SDK_INT >= 30) {
            Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            root.setPadding(b.left, b.top, b.right, b.bottom);
        }
        // до Android 11 отступы делает сама система: окно не заходит под полосы
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!inside(u)) return null;                     // Firebase и остальное идёт через интернет
            String p = u.getPath().substring(BASE.length());
            if (p.isEmpty()) p = "index.html";
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            try {
                InputStream f = getAssets().open("site/" + p);
                return new WebResourceResponse(mime(p), isText(p) ? "utf-8" : null, 200, "OK", h, f);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame() || inside(r.getUrl())) return false;
            open(r.getUrl());
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // системе не хватило памяти: открываем игру заново, мир уже сохранён
            root.removeView(v);
            v.destroy();
            web = null;
            long now = SystemClock.elapsedRealtime();
            if (lastGone != 0 && now - lastGone < 30000) {      // падает подряд: дело в самом WebView
                Toast.makeText(MainActivity.this, R.string.no_webview, Toast.LENGTH_LONG).show();
                finish();
            } else recreate();
            lastGone = now;
            return true;
        }
    }

    private static boolean isText(String p) {
        return p.matches(".*\\.(html|js|css|json|webmanifest|svg)$");
    }

    private static String mime(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "png": return "image/png";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    /** Telegram, почта и чужие сайты открываются в своих приложениях. */
    private void open(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s) && !"tg".equals(s) && !"mailto".equals(s)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public void onShowCustomView(View v, CustomViewCallback cb) {
            if (full != null) { cb.onCustomViewHidden(); return; }
            full = v;
            fullDone = cb;
            v.setBackgroundColor(Color.BLACK);
            root.setPadding(0, 0, 0, 0);
            root.addView(v, new FrameLayout.LayoutParams(-1, -1));
            bars(false);
        }

        @Override
        public void onHideCustomView() {
            if (full == null) return;
            root.removeView(full);
            full = null;
            fullDone.onCustomViewHidden();
            fullDone = null;
            bars(true);
            root.requestApplyInsets();
        }
    }

    /** Полный экран для 3D-игр: прячем полосы и не гасим экран. */
    @SuppressWarnings("deprecation")
    private void bars(boolean show) {
        if (show) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = show ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (show) c.show(WindowInsets.Type.systemBars()); else c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(show ? 0 : View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    /** Кнопка «Назад»: окно, пауза в игре, каталог, выход. */
    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.__ladyaBack&&__ladyaBack())", r -> {
            if ("true".equals(r) || web == null) return;
            String u = web.getUrl();
            boolean page = u != null && u.contains(".html") && !u.contains("index.html");
            if (page && web.canGoBack()) web.goBack(); else moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (web != null && i.getData() != null && inside(i.getData())) web.loadUrl(i.getDataString());
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] res) {
        super.onRequestPermissionsResult(code, names, res);
        if (code != ASK_NOTIFY) return;
        Reminder.set(this, Reminder.allowed(this));
        if (web != null) web.evaluateJavascript("window.__ladyaReminder&&__ladyaReminder()", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (web != null) web.saveState(b);
    }

    @Override
    protected void onPause() {
        if (tts != null) tts.stop();
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        Reminder.opened(this);
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (web != null) { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    /** То, чего нет в WebView: «Поделиться» и голос. Вызывается из js/app-mode.js. */
    private class Bridge {
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
        }

        @JavascriptInterface
        public boolean reminderOn() {
            return Reminder.isOn(MainActivity.this);
        }

        @JavascriptInterface
        public void setReminder(boolean on) {
            runOnUiThread(() -> {
                if (on && !Reminder.allowed(MainActivity.this)) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_NOTIFY);
                else Reminder.set(MainActivity.this, on);
            });
        }

        /** Текст напоминания на языке, который выбран в игре. */
        @JavascriptInterface
        public void reminderText(String title, String text) {
            Reminder.prefs(MainActivity.this).edit().putString("title", title).putString("text", text).apply();
        }

        /** Окно оценки Google Play. Появится ли оно, решает сам магазин. */
        @JavascriptInterface
        public void review() {
            runOnUiThread(() -> {
                ReviewManager m = ReviewManagerFactory.create(MainActivity.this);
                m.requestReviewFlow().addOnSuccessListener(info -> { if (!isFinishing() && !isDestroyed()) m.launchReviewFlow(MainActivity.this, info); });
            });
        }

        @JavascriptInterface
        public String voices() {
            JSONArray a = new JSONArray();
            if (ttsReady) for (String l : new String[]{"ru-RU", "uz-UZ", "en-US", "tr-TR"}) {
                try {
                    if (tts.isLanguageAvailable(Locale.forLanguageTag(l)) >= TextToSpeech.LANG_AVAILABLE) a.put(new JSONObject().put("name", "Android " + l).put("lang", l));
                } catch (JSONException | RuntimeException ignored) {
                }
            }
            return a.toString();
        }

        @JavascriptInterface
        public void speak(String text, String lang, double rate) {
            if (!ttsReady) return;
            tts.setLanguage(Locale.forLanguageTag(lang));
            tts.setSpeechRate((float) rate);
            tts.speak(text, TextToSpeech.QUEUE_ADD, null, "ladya");
        }

        @JavascriptInterface
        public void stopSpeaking() {
            if (ttsReady) tts.stop();
        }
    }
}
