package mx.las3b.mensajeria;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.os.Build;

final class Avisos {
    static final String CANAL = "mensajes";
    static final String CANAL_ESCUCHA = "escucha";
    static final int MENSAJE = 7;
    static final int ESCUCHA = 8;

    private Avisos() {}

    static void canales(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager avisos = context.getSystemService(NotificationManager.class);
        if (avisos == null) return;
        NotificationChannel mensajes = new NotificationChannel(CANAL, "Mensajes", NotificationManager.IMPORTANCE_HIGH);
        mensajes.setShowBadge(true);
        mensajes.enableVibration(true);
        mensajes.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        avisos.createNotificationChannel(mensajes);
        NotificationChannel escucha = new NotificationChannel(CANAL_ESCUCHA, "Escucha", NotificationManager.IMPORTANCE_LOW);
        escucha.setShowBadge(false);
        escucha.setSound(null, null);
        escucha.enableVibration(false);
        avisos.createNotificationChannel(escucha);
    }

    static String rutaSegura(String destino) {
        if ("/#/chats".equals(destino) || (destino != null && destino.matches("/#/chat/[A-Za-z0-9\\-]+"))) return destino;
        return "/#/chats";
    }

    static void publicar(Context context, String titulo, String cuerpo, int total, String destino) {
        NotificationManager avisos = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (avisos == null) return;
        if (total <= 0) {
            avisos.cancel(MENSAJE);
            return;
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
                .setOnlyAlertOnce(false)
                .setContentIntent(abrir(context, ruta))
                .setColor(0xFFB80E28);
        if (Build.VERSION.SDK_INT < 26) {
            builder.setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE);
        }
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

    private static PendingIntent abrir(Context context, String destino) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("destino", destino);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, destino.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
