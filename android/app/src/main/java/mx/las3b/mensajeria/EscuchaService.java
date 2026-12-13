package mx.las3b.mensajeria;

import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.PixelFormat;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.Gravity;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class EscuchaService extends Service {
    static EscuchaService instancia;
    static int actividades;

    WebView oculto;
    boolean pegado;
    boolean sonando;
    PowerManager.WakeLock cerrojo;
    WifiManager.WifiLock radio;
    Vibrator vibrador;
    Ringtone timbre;
    Handler pulso;
    Runnable revisar;
    Runnable silenciar;

    static void alFrente() {
        actividades += 1;
        cerrarOcultoAhora();
    }

    static void alFondo() {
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

    static void pararTimbre() {
        if (instancia != null) instancia.colgarTimbre(false);
        else if (LlamadaEntrante.abierta != null) LlamadaEntrante.abierta.finish();
    }

    static void rechazarLlamada() {
        if (instancia != null) instancia.colgarTimbre(true);
        else if (LlamadaEntrante.abierta != null) LlamadaEntrante.abierta.finish();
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
        WifiManager wifi = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (wifi != null) {
            radio = wifi.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "3b:radio");
            radio.setReferenceCounted(false);
        }
        vibrador = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        pulso = new Handler(Looper.getMainLooper());
        revisar = new Runnable() {
            @Override
            public void run() {
                if (oculto != null) {
                    oculto.onResume();
                    oculto.resumeTimers();
                    oculto.evaluateJavascript("window.__revisarAvisos&&window.__revisarAvisos()", null);
                }
                pulso.postDelayed(this, 8000);
            }
        };
        pulso.postDelayed(revisar, 8000);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ponerAlFrente();
        if (cerrojo != null && !cerrojo.isHeld()) cerrojo.acquire();
        if (radio != null && !radio.isHeld()) radio.acquire();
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
        colgarTimbre(false);
        if (pulso != null && revisar != null) pulso.removeCallbacks(revisar);
        if (pulso != null && silenciar != null) pulso.removeCallbacks(silenciar);
        cerrarOculto();
        if (cerrojo != null && cerrojo.isHeld()) cerrojo.release();
        if (radio != null && radio.isHeld()) radio.release();
        if (instancia == this) instancia = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    void abrirOculto() {
        if (oculto != null || actividades > 0) return;
        oculto = new WebView(new android.view.ContextThemeWrapper(getApplicationContext(), android.R.style.Theme_DeviceDefault));
        WebSettings ajustes = oculto.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setMediaPlaybackRequiresUserGesture(false);
        ajustes.setUserAgentString(ajustes.getUserAgentString() + " 3BMensajeriaApp");
        oculto.addJavascriptInterface(new PuenteOculto(), "App3B");
        oculto.setWebChromeClient(new WebChromeClient());
        oculto.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                view.evaluateJavascript("window.__appEnFondo=true", null);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript("window.__appEnFondo=true", null);
            }
        });
        oculto.onResume();
        oculto.resumeTimers();
        pegarSiSePuede();
        oculto.loadUrl(MainActivity.ORIGEN + "/?fondo=1");
    }

    void pegarSiSePuede() {
        if (oculto == null || pegado) return;
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) return;
        int tipo = Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                1,
                1,
                tipo,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.START | Gravity.TOP;
        try {
            WindowManager ventanas = (WindowManager) getSystemService(WINDOW_SERVICE);
            if (ventanas == null) return;
            ventanas.addView(oculto, params);
            pegado = true;
        } catch (RuntimeException ignorado) {
            pegado = false;
        }
    }

    void cerrarOculto() {
        if (oculto == null) return;
        WebView viejo = oculto;
        boolean estabaPegado = pegado;
        oculto = null;
        pegado = false;
        if (estabaPegado) {
            try {
                WindowManager ventanas = (WindowManager) getSystemService(WINDOW_SERVICE);
                if (ventanas != null) ventanas.removeView(viejo);
            } catch (RuntimeException ignorado) {
                /* La vista ya no estaba en pantalla. */
            }
        }
        viejo.stopLoading();
        viejo.destroy();
    }

    void sonar(String nombre) {
        if (sonando) return;
        sonando = true;
        Avisos.llamada(this, nombre);
        Uri tono = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        timbre = RingtoneManager.getRingtone(this, tono);
        if (timbre != null) {
            if (Build.VERSION.SDK_INT >= 21) {
                timbre.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
            }
            if (Build.VERSION.SDK_INT >= 28) timbre.setLooping(true);
            timbre.play();
        }
        if (vibrador != null) {
            long[] patron = {0, 700, 500, 700};
            if (Build.VERSION.SDK_INT >= 26) vibrador.vibrate(VibrationEffect.createWaveform(patron, 0));
            else vibrador.vibrate(patron, 0);
        }
        if (pulso != null && (Build.VERSION.SDK_INT < 28) && timbre != null) {
            Runnable repetir = new Runnable() {
                @Override
                public void run() {
                    if (!sonando || timbre == null) return;
                    if (!timbre.isPlaying()) timbre.play();
                    pulso.postDelayed(this, 2500);
                }
            };
            pulso.postDelayed(repetir, 2500);
        }
        silenciar = () -> colgarTimbre(false);
        pulso.postDelayed(silenciar, 90000);
        if (puedeAbrirEncima()) {
            Intent pantalla = new Intent(this, LlamadaEntrante.class);
            pantalla.putExtra("nombre", nombre == null || nombre.isEmpty() ? "Empleado" : nombre);
            pantalla.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            try {
                startActivity(pantalla);
            } catch (RuntimeException ignorado) {
                /* El aviso de pantalla completa abre la llamada. */
            }
        }
    }

    boolean puedeAbrirEncima() {
        return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this);
    }

    void colgarTimbre(boolean avisarJs) {
        sonando = false;
        if (pulso != null && silenciar != null) pulso.removeCallbacks(silenciar);
        if (timbre != null) {
            if (timbre.isPlaying()) timbre.stop();
            timbre = null;
        }
        if (vibrador != null) vibrador.cancel();
        Avisos.quitarLlamada(this);
        if (LlamadaEntrante.abierta != null) LlamadaEntrante.abierta.finish();
        if (avisarJs && oculto != null) {
            oculto.evaluateJavascript("window.__alRechazar&&window.__alRechazar()", null);
        }
    }

    class PuenteOculto {
        @JavascriptInterface
        public void avisar(String titulo, String cuerpo, int total, String destino) {
            new Handler(Looper.getMainLooper()).post(() ->
                    Avisos.publicar(EscuchaService.this, titulo, cuerpo, total, destino));
        }

        @JavascriptInterface
        public void escuchar() {}

        @JavascriptInterface
        public void dejar() {
            new Handler(Looper.getMainLooper()).post(() -> {
                if (actividades > 0) return;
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
            new Handler(Looper.getMainLooper()).post(() -> sonar(nombre));
        }

        @JavascriptInterface
        public void quitarLlamada() {
            new Handler(Looper.getMainLooper()).post(() -> colgarTimbre(false));
        }
    }
}
