package mx.las3b.mensajeria;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

final class Avisos {
    static final String CANAL = "mensajes-2";
    static final String CANAL_ESCUCHA = "escucha";
    static final String CANAL_LLAMADA = "llamadas-2";
    static final int MENSAJE = 7;
    static final int ESCUCHA = 8;
    static final int LLAMADA = 9;
    static final int NIP = 10;
    static String ultimoAviso = "";
    static long ultimoAvisoEn;

    private Avisos() {}

    static void canales(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager avisos = context.getSystemService(NotificationManager.class);
        if (avisos == null) return;
        NotificationChannel mensajes = new NotificationChannel(CANAL, "Mensajes", NotificationManager.IMPORTANCE_HIGH);
        mensajes.setShowBadge(true);
        mensajes.enableVibration(true);
        mensajes.setVibrationPattern(new long[] {0, 180, 90, 180});
        mensajes.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        mensajes.setSound(tono(context), usoAviso());
        avisos.createNotificationChannel(mensajes);
        avisos.deleteNotificationChannel("mensajes");
        NotificationChannel escucha = new NotificationChannel(CANAL_ESCUCHA, "Escucha", NotificationManager.IMPORTANCE_LOW);
        escucha.setShowBadge(false);
        escucha.setSound(null, null);
        escucha.enableVibration(false);
        avisos.createNotificationChannel(escucha);
        NotificationChannel llamadas = new NotificationChannel(CANAL_LLAMADA, "Llamadas", NotificationManager.IMPORTANCE_HIGH);
        llamadas.setShowBadge(true);
        llamadas.enableVibration(true);
        llamadas.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        llamadas.setSound(null, null);
        avisos.createNotificationChannel(llamadas);
    }

    static String rutaSegura(String destino) {
        if ("/#/chats".equals(destino) || "/#/admin".equals(destino) || (destino != null && destino.matches("/#/chat/[A-Za-z0-9\\-]+"))) {
            return destino;
        }
        return "/#/chats";
    }

    static void nip(Context context, String titulo, String cuerpo) {
        NotificationManager avisos = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (avisos == null) return;
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CANAL)
                : new Notification.Builder(context);
        builder.setSmallIcon(android.R.drawable.stat_notify_chat)
                .setLargeIcon(BitmapFactory.decodeResource(context.getResources(), R.drawable.ic_launcher))
                .setContentTitle(titulo == null || titulo.isEmpty() ? "Solicitud de NIP" : titulo)
                .setContentText(cuerpo == null ? "" : cuerpo)
                .setAutoCancel(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(abrir(context, "/#/admin"))
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT < 26) {
            builder.setSound(tono(context));
            builder.setDefaults(Notification.DEFAULT_VIBRATE);
        }
        avisos.notify(NIP, builder.build());
    }

    static void llamada(Context context, String nombre) {
        NotificationManager avisos = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (avisos == null) return;
        String quien = nombre == null || nombre.isEmpty() ? "Empleado" : nombre;
        Intent pantalla = new Intent(context, LlamadaEntrante.class);
        pantalla.putExtra("nombre", quien);
        pantalla.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent completa = PendingIntent.getActivity(context, 21, pantalla, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent contestar = new Intent(context, MainActivity.class);
        contestar.putExtra("contestar", true);
        contestar.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent aceptar = PendingIntent.getActivity(context, 22, contestar, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent rechazar = new Intent(context, RechazoReceiver.class);
        PendingIntent colgar = PendingIntent.getBroadcast(context, 23, rechazar, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CANAL_LLAMADA)
                : new Notification.Builder(context);
        builder.setSmallIcon(android.R.drawable.stat_notify_chat)
                .setLargeIcon(BitmapFactory.decodeResource(context.getResources(), R.drawable.ic_launcher))
                .setContentTitle("Te están llamando")
                .setContentText(quien)
                .setCategory(Notification.CATEGORY_CALL)
                .setOngoing(true)
                .setAutoCancel(false)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(completa)
                .setFullScreenIntent(completa, true)
                .addAction(0, "Contestar", aceptar)
                .addAction(0, "Rechazar", colgar)
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT < 26) builder.setPriority(Notification.PRIORITY_MAX);
        avisos.notify(LLAMADA, builder.build());
    }

    static void quitarLlamada(Context context) {
        NotificationManager avisos = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (avisos != null) avisos.cancel(LLAMADA);
    }

    static void publicar(Context context, String titulo, String cuerpo, int total, String destino) {
        NotificationManager avisos = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (avisos == null) return;
        if (total <= 0) {
            avisos.cancel(MENSAJE);
            return;
        }
        String clave = (titulo == null ? "" : titulo) + "\n" + (cuerpo == null ? "" : cuerpo);
        long ahora = android.os.SystemClock.elapsedRealtime();
        boolean repetido = clave.equals(ultimoAviso) && ahora - ultimoAvisoEn < 5000;
        if (!repetido) {
            ultimoAviso = clave;
            ultimoAvisoEn = ahora;
        }
        String ruta = rutaSegura(destino);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CANAL)
                : new Notification.Builder(context);
        builder.setSmallIcon(android.R.drawable.stat_notify_chat)
                .setLargeIcon(BitmapFactory.decodeResource(context.getResources(), R.drawable.ic_launcher))
                .setContentTitle(titulo == null || titulo.isEmpty() ? "3B Official" : titulo)
                .setContentText(cuerpo == null ? "" : cuerpo)
                .setNumber(total)
                .setAutoCancel(true)
                .setOnlyAlertOnce(repetido)
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setContentIntent(abrir(context, ruta))
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT < 26) {
            builder.setSound(tono(context));
            builder.setDefaults(Notification.DEFAULT_VIBRATE);
        }
        if (!repetido) avisos.cancel(MENSAJE);
        avisos.notify(MENSAJE, builder.build());
    }

    static Notification escucha(Context context) {
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CANAL_ESCUCHA)
                : new Notification.Builder(context);
        builder.setSmallIcon(android.R.drawable.stat_notify_chat)
                .setContentTitle("3B Official")
                .setContentText("Escuchando mensajes")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(abrir(context, "/#/chats"))
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT >= 31) {
            builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        if (Build.VERSION.SDK_INT < 26) builder.setPriority(Notification.PRIORITY_LOW);
        return builder.build();
    }

    static Uri tono(Context context) {
        return Uri.parse("android.resource://" + context.getPackageName() + "/" + R.raw.alerta);
    }

    static AudioAttributes usoAviso() {
        return new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
    }

    private static PendingIntent abrir(Context context, String destino) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("destino", destino);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, destino.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
