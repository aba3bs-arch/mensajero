package mx.las3b.mensajeria;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RechazoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        EscuchaService.rechazarLlamada();
    }
}
