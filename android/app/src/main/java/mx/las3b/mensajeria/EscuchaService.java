package mx.las3b.mensajeria;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.view.ContextThemeWrapper;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class EscuchaService extends Service {
    static EscuchaService instancia;
    static int actividades;

    WebView oculto;
    PowerManager.WakeLock cerrojo;

    static void sumarActividad() {
        actividades += 1;
        cerrarOcultoAhora();
    }

    static void restarActividad() {
        actividades = Math.max(0, actividades - 1);
        if (actividades == 0) abrirOcultoPronto();
    }

    static void cerrarOcultoAhora() {
        if (instancia != null) instancia.cerrarOculto();
    }

    static void abrirOcultoPronto() {
        new Handler(Looper.getMainLooper()).post(() -> {
            if (actividades == 0 && instancia != null) instancia.abrirOculto();
        });
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instancia = this;
        Avisos.canales(this);
        PowerManager energia = (PowerManager) getSystemService(POWER_SERVICE);
        if (energia != null) {
            cerrojo = energia.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "3b:escucha");
            cerrojo.setReferenceCounted(false);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ponerAlFrente();
        if (cerrojo != null && !cerrojo.isHeld()) cerrojo.acquire();
        if (actividades == 0) abrirOculto();
        return START_STICKY;
    }

    void ponerAlFrente() {
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(Avisos.ESCUCHA, Avisos.escucha(this), ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(Avisos.ESCUCHA, Avisos.escucha(this));
        }
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (actividades == 0) abrirOculto();
    }

    @Override
    public void onDestroy() {
        cerrarOculto();
        if (cerrojo != null && cerrojo.isHeld()) cerrojo.release();
        if (instancia == this) instancia = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    void abrirOculto() {
        if (oculto != null || actividades > 0) return;
        Context tema = new ContextThemeWrapper(getApplicationContext(), android.R.style.Theme_DeviceDefault);
        oculto = new WebView(tema);
        WebSettings ajustes = oculto.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setMediaPlaybackRequiresUserGesture(false);
        ajustes.setUserAgentString(ajustes.getUserAgentString() + " 3BMensajeriaApp");
        oculto.addJavascriptInterface(new PuenteOculto(), "App3B");
        oculto.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript("window.__appEnFondo=true", null);
            }
        });
        oculto.loadUrl(MainActivity.ORIGEN + "/");
    }

    void cerrarOculto() {
        if (oculto == null) return;
        WebView viejo = oculto;
        oculto = null;
        viejo.stopLoading();
        viejo.destroy();
    }

    void marcarFondo() {
        if (oculto != null) oculto.evaluateJavascript("window.__appEnFondo=true", null);
    }

    class PuenteOculto {
        @JavascriptInterface
        public void avisar(String titulo, String cuerpo, int total, String destino) {
            new Handler(Looper.getMainLooper()).post(() ->
                    Avisos.publicar(EscuchaService.this, titulo, cuerpo, total, destino));
        }

        @JavascriptInterface
        public void escuchar() {
            new Handler(Looper.getMainLooper()).post(EscuchaService.this::marcarFondo);
        }

        @JavascriptInterface
        public void dejar() {
            new Handler(Looper.getMainLooper()).post(() -> {
                cerrarOculto();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
            });
        }

        @JavascriptInterface
        public void pedirPermiso() {}

        @JavascriptInterface
        public void avisarNip(String titulo, String cuerpo) {
            new Handler(Looper.getMainLooper()).post(() -> Avisos.nip(EscuchaService.this, titulo, cuerpo));
        }

        @JavascriptInterface
        public void avisarLlamada(String nombre) {
            new Handler(Looper.getMainLooper()).post(() -> Avisos.llamada(EscuchaService.this, nombre));
        }

        @JavascriptInterface
        public void quitarLlamada() {
            new Handler(Looper.getMainLooper()).post(() -> Avisos.quitarLlamada(EscuchaService.this));
        }
    }
}
