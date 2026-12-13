package mx.las3b.mensajeria;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class Arranque extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        Intent servicio = new Intent(context, EscuchaService.class);
        if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(servicio);
        else context.startService(servicio);
    }
}
