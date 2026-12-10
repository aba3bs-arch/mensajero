package mx.las3b.mensajeria;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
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
    static final String CANAL = "mensajes";
    static final int AVISO = 7;
    static final int PERMISO_AVISO = 8;
    static final int PERMISO_CAMARA = 9;
    static final int ARCHIVO = 41;

    WebView web;
    ValueCallback<Uri[]> archivo;
    Uri fotoUri;
    boolean capturaPendiente;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        crearCanal();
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
        });
        String destino = getIntent().getStringExtra("destino");
        web.loadUrl(destino == null ? ORIGEN + "/" : urlSegura(destino));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String destino = intent.getStringExtra("destino");
        if (destino != null && web != null) web.loadUrl(urlSegura(destino));
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    void pedirAvisos() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, PERMISO_AVISO);
        }
    }

    void crearCanal() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel canal = new NotificationChannel(CANAL, "Mensajes", NotificationManager.IMPORTANCE_HIGH);
        canal.setShowBadge(true);
        canal.enableVibration(true);
        canal.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationManager avisos = getSystemService(NotificationManager.class);
        if (avisos != null) avisos.createNotificationChannel(canal);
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
        if ("/#/chats".equals(destino) || (destino != null && destino.matches("/#/chat/[A-Za-z0-9\\-]+"))) {
            return ORIGEN + "/" + destino.substring(1);
        }
        return ORIGEN + "/";
    }

    void publicar(String titulo, String cuerpo, int total, String destino) {
        NotificationManager avisos = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (avisos == null) return;
        if (total <= 0) {
            avisos.cancel(AVISO);
            return;
        }
        Intent abrir = new Intent(this, MainActivity.class);
        abrir.putExtra("destino", destino);
        abrir.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendiente = PendingIntent.getActivity(
                this,
                0,
                abrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CANAL)
                : new Notification.Builder(this);
        builder.setSmallIcon(android.R.drawable.stat_notify_chat)
                .setLargeIcon(BitmapFactory.decodeResource(getResources(), R.drawable.ic_launcher))
                .setContentTitle(titulo == null || titulo.isEmpty() ? "3B Official" : titulo)
                .setContentText(cuerpo == null ? "" : cuerpo)
                .setNumber(total)
                .setAutoCancel(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(pendiente)
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT < 26) {
            builder.setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE);
        }
        avisos.notify(AVISO, builder.build());
    }

    class Puente {
        @JavascriptInterface
        public void avisar(String titulo, String cuerpo, int total, String destino) {
            final String ruta = "/#/chats".equals(destino) || (destino != null && destino.matches("/#/chat/[A-Za-z0-9\\-]+"))
                    ? destino
                    : "/#/chats";
            runOnUiThread(() -> publicar(titulo, cuerpo, total, ruta));
        }

        @JavascriptInterface
        public void pedirPermiso() {
            runOnUiThread(() -> pedirAvisos());
        }
    }
}
