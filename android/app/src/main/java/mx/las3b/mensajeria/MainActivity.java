package mx.las3b.mensajeria;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;

import java.io.File;

public class MainActivity extends Activity {
    static final String ORIGEN = "https://am-msj.netlify.app";
    static final int PERMISO_AVISO = 8;
    static final int PERMISO_CAMARA = 9;
    static final int PERMISO_MIC = 11;
    static final int ARCHIVO = 41;

    WebView web;
    ValueCallback<Uri[]> archivo;
    Uri fotoUri;
    boolean capturaPendiente;
    PermissionRequest audioPendiente;
    boolean avisoMicrofonoPendiente;
    boolean abrirAjustesMicrofono;
    boolean pedidoPermisos;
    boolean enLlamada;
    boolean altavoz;
    boolean altavozPrevio;
    AudioFocusRequest foco;
    boolean enPantalla;
    int modoAudio = AudioManager.MODE_NORMAL;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Avisos.canales(this);
        pedirAvisos();
        web = new WebView(this);
        setContentView(web);
        WebSettings ajustes = web.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setMediaPlaybackRequiresUserGesture(false);
        ajustes.setAllowFileAccess(false);
        ajustes.setUserAgentString(ajustes.getUserAgentString() + " 3BMensajeriaApp");
        web.addJavascriptInterface(new Puente(), "App3B");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                entregarContestar(view);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String host = url.getHost() == null ? "" : url.getHost();
                String path = url.getPath() == null ? "" : url.getPath();
                if (host.equals("am-msj.netlify.app") && !path.endsWith(".apk")) return false;
                startActivity(new Intent(Intent.ACTION_VIEW, url));
                return true;
            }
        });
        web.setDownloadListener((url, agent, disposition, mime, length) ->
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))));
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (archivo != null) archivo.onReceiveValue(null);
                archivo = callback;
                capturaPendiente = params.isCaptureEnabled();
                abrirSelector();
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> concederMicrofono(request));
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (audioPendiente == request) audioPendiente = null;
            }
        });
        String destino = getIntent().getStringExtra("destino");
        web.loadUrl(destino == null ? ORIGEN + "/" : urlSegura(destino));
        reanudarWeb();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (!enPantalla) {
            enPantalla = true;
            EscuchaService.alFrente();
        }
        reanudarWeb();
        if (web != null) web.evaluateJavascript("window.__appEnFondo=false", null);
        entregarContestar(web);
        if (avisoMicrofonoPendiente && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            avisarMicrofono(true);
        }
    }

    @Override
    protected void onStop() {
        if (enPantalla) {
            enPantalla = false;
            if (web != null) web.evaluateJavascript("window.__appEnFondo=true", null);
            CookieManager.getInstance().flush();
            EscuchaService.alFondo();
        }
        reanudarWeb();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (enPantalla) {
            enPantalla = false;
            EscuchaService.alFondo();
        }
        super.onDestroy();
    }

    void entregarContestar(WebView view) {
        if (view == null || getIntent() == null || !getIntent().getBooleanExtra("contestar", false)) return;
        view.evaluateJavascript("window.__contestarPendiente=true", null);
        getIntent().removeExtra("contestar");
    }

    void reanudarWeb() {
        if (web == null) return;
        web.onResume();
        web.resumeTimers();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        entregarContestar(web);
        String destino = intent.getStringExtra("destino");
        if (destino != null && web != null) web.loadUrl(urlSegura(destino));
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    void pedirAvisos() {
        java.util.ArrayList<String> faltan = new java.util.ArrayList<>();
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            faltan.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            faltan.add(Manifest.permission.RECORD_AUDIO);
        }
        if (faltan.isEmpty() || pedidoPermisos) return;
        pedidoPermisos = true;
        requestPermissions(faltan.toArray(new String[0]), PERMISO_AVISO);
    }

    void abrirSelector() {
        if (capturaPendiente && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISO_CAMARA);
            return;
        }
        Intent galeria = new Intent(Intent.ACTION_GET_CONTENT);
        galeria.setType("image/*");
        galeria.addCategory(Intent.CATEGORY_OPENABLE);
        Intent[] extras = new Intent[0];
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            File foto = new File(getCacheDir(), "foto-" + System.currentTimeMillis() + ".jpg");
            fotoUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", foto);
            Intent camara = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
            camara.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, fotoUri);
            camara.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            extras = new Intent[]{camara};
        }
        Intent chooser = Intent.createChooser(galeria, "Foto");
        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, extras);
        startActivityForResult(chooser, ARCHIVO);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISO_CAMARA) {
            capturaPendiente = false;
            abrirSelector();
        }
        if (requestCode != PERMISO_MIC && requestCode != PERMISO_AVISO) return;
        pedidoPermisos = false;
        boolean microfono = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if (audioPendiente != null) {
            PermissionRequest pedido = audioPendiente;
            audioPendiente = null;
            if (microfono) pedido.grant(pedido.getResources());
            else pedido.deny();
        }
        if (avisoMicrofonoPendiente) {
            if (!microfono && abrirAjustesMicrofono && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
                abrirAjustesDeLaApp();
            }
            avisarMicrofono(microfono);
        }
    }

    void concederMicrofono(PermissionRequest request) {
        Uri origen = request.getOrigin();
        String host = origen == null ? "" : origen.getHost();
        String pagina = "";
        if (web != null && web.getUrl() != null) pagina = Uri.parse(web.getUrl()).getHost();
        boolean nuestro = "am-msj.netlify.app".equals(host) || "am-msj.netlify.app".equals(pagina == null ? "" : pagina);
        boolean pideAudio = false;
        for (String recurso : request.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(recurso)) pideAudio = true;
        }
        if (!nuestro || !pideAudio) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            audioPendiente = request;
            pedirMicrofono(false);
            return;
        }
        request.grant(request.getResources());
    }

    void pedirMicrofono(boolean ajustes) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            avisarMicrofono(true);
            return;
        }
        avisoMicrofonoPendiente = true;
        abrirAjustesMicrofono = ajustes;
        SharedPreferences prefs = getSharedPreferences("3b", MODE_PRIVATE);
        boolean yaPedido = prefs.getBoolean("mic_pedido", false);
        if (yaPedido && ajustes && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
            abrirAjustesDeLaApp();
            avisarMicrofono(false);
            return;
        }
        if (pedidoPermisos) return;
        prefs.edit().putBoolean("mic_pedido", true).apply();
        pedidoPermisos = true;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMISO_MIC);
    }

    void avisarMicrofono(boolean ok) {
        avisoMicrofonoPendiente = false;
        if (web != null) web.evaluateJavascript("window.__microfonoListo&&window.__microfonoListo(" + ok + ")", null);
    }

    void abrirAjustesDeLaApp() {
        try {
            Intent ajustes = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            ajustes.setData(Uri.parse("package:" + getPackageName()));
            startActivity(ajustes);
        } catch (RuntimeException ignorado) {
            /* El celular no abrió los ajustes. */
        }
    }

    void modoLlamada(boolean activa) {
        AudioManager audio = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (audio == null) return;
        if (activa) {
            if (!enLlamada) {
                modoAudio = audio.getMode();
                altavozPrevio = audio.isSpeakerphoneOn();
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                pedirFoco(audio);
                enLlamada = true;
            }
            audio.setSpeakerphoneOn(altavoz);
            return;
        }
        if (!enLlamada) return;
        soltarFoco(audio);
        audio.setSpeakerphoneOn(altavozPrevio);
        audio.setMode(modoAudio);
        enLlamada = false;
        altavoz = false;
    }

    void ponerAltavoz(boolean activo) {
        altavoz = activo;
        if (!enLlamada) return;
        AudioManager audio = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (audio != null) audio.setSpeakerphoneOn(activo);
    }

    void pedirFoco(AudioManager audio) {
        if (Build.VERSION.SDK_INT < 26) {
            audio.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            return;
        }
        AudioAttributes voz = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();
        foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(voz)
                .build();
        audio.requestAudioFocus(foco);
    }

    void soltarFoco(AudioManager audio) {
        if (Build.VERSION.SDK_INT >= 26 && foco != null) audio.abandonAudioFocusRequest(foco);
        else audio.abandonAudioFocus(null);
        foco = null;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != ARCHIVO || archivo == null) return;
        Uri[] resultado = null;
        if (resultCode == RESULT_OK) {
            if (data != null && data.getData() != null) resultado = new Uri[]{data.getData()};
            else if (fotoUri != null) resultado = new Uri[]{fotoUri};
        }
        archivo.onReceiveValue(resultado);
        archivo = null;
    }

    static String urlSegura(String destino) {
        if ("/#/chats".equals(destino) || "/#/admin".equals(destino) || (destino != null && destino.matches("/#/chat/[A-Za-z0-9\\-]+"))) {
            return ORIGEN + "/" + destino.substring(1);
        }
        return ORIGEN + "/";
    }

    void escucharEnFondo() {
        Intent servicio = new Intent(this, EscuchaService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(servicio);
        else startService(servicio);
        pedirBateria();
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(this::pedirPantallaDeLlamada, 1200);
    }

    void pedirPantallaDeLlamada() {
        if (isFinishing()) return;
        android.content.SharedPreferences prefs = getSharedPreferences("3b", MODE_PRIVATE);
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this) && !prefs.getBoolean("pedido_encima", false)) {
            prefs.edit().putBoolean("pedido_encima", true).apply();
            try {
                Intent permiso = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                permiso.setData(Uri.parse("package:" + getPackageName()));
                startActivity(permiso);
            } catch (RuntimeException ignorado) {
                /* El celular no mostró el permiso para verse encima. */
            }
            return;
        }
        if (Build.VERSION.SDK_INT >= 34 && !prefs.getBoolean("pedido_pantalla", false)) {
            android.app.NotificationManager avisos = getSystemService(android.app.NotificationManager.class);
            if (avisos != null && !avisos.canUseFullScreenIntent()) {
                prefs.edit().putBoolean("pedido_pantalla", true).apply();
                try {
                    Intent permiso = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                    permiso.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(permiso);
                } catch (RuntimeException ignorado) {
                    /* El celular no mostró el permiso de pantalla completa. */
                }
            }
        }
    }

    void dejarEscucha() {
        stopService(new Intent(this, EscuchaService.class));
    }

    void pedirBateria() {
        if (Build.VERSION.SDK_INT < 23) return;
        PowerManager energia = (PowerManager) getSystemService(POWER_SERVICE);
        if (energia == null || energia.isIgnoringBatteryOptimizations(getPackageName())) return;
        try {
            Intent permiso = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            permiso.setData(Uri.parse("package:" + getPackageName()));
            startActivity(permiso);
        } catch (RuntimeException ignorado) {
            /* El celular no mostró el permiso de batería. */
        }
    }

    class Puente {
        @JavascriptInterface
        public void avisar(String titulo, String cuerpo, int total, String destino) {
            runOnUiThread(() -> Avisos.publicar(MainActivity.this, titulo, cuerpo, total, destino));
        }

        @JavascriptInterface
        public void pedirPermiso() {
            runOnUiThread(() -> pedirAvisos());
        }

        @JavascriptInterface
        public void escuchar() {
            runOnUiThread(() -> escucharEnFondo());
        }

        @JavascriptInterface
        public void dejar() {
            runOnUiThread(() -> dejarEscucha());
        }

        @JavascriptInterface
        public void prepararMicrofono(boolean ajustes) {
            runOnUiThread(() -> pedirMicrofono(ajustes));
        }

        @JavascriptInterface
        public boolean microfonoPermitido() {
            return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public void avisarNip(String titulo, String cuerpo) {
            runOnUiThread(() -> Avisos.nip(MainActivity.this, titulo, cuerpo));
        }

        @JavascriptInterface
        public void avisarLlamada(String nombre) {
            runOnUiThread(() -> {
                if (EscuchaService.instancia != null) EscuchaService.instancia.sonar(nombre);
                else Avisos.llamada(MainActivity.this, nombre);
            });
        }

        @JavascriptInterface
        public void quitarLlamada() {
            runOnUiThread(() -> {
                Avisos.quitarLlamada(MainActivity.this);
                EscuchaService.pararTimbre();
            });
        }

        @JavascriptInterface
        public void enLlamada(boolean activa) {
            runOnUiThread(() -> modoLlamada(activa));
        }

        @JavascriptInterface
        public void altavoz(boolean activo) {
            runOnUiThread(() -> ponerAltavoz(activo));
        }
    }
}
