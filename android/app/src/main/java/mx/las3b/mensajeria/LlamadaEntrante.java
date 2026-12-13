package mx.las3b.mensajeria;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class LlamadaEntrante extends Activity {
    static LlamadaEntrante abierta;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        abierta = this;
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
        pintar(nombreDe(getIntent()));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        pintar(nombreDe(intent));
    }

    @Override
    protected void onDestroy() {
        if (abierta == this) abierta = null;
        super.onDestroy();
    }

    void pintar(String nombre) {
        float d = getResources().getDisplayMetrics().density;
        LinearLayout raiz = new LinearLayout(this);
        raiz.setOrientation(LinearLayout.VERTICAL);
        raiz.setGravity(Gravity.CENTER);
        raiz.setBackgroundColor(Color.parseColor("#1A0C0E"));
        raiz.setPadding(Math.round(24 * d), Math.round(24 * d), Math.round(24 * d), Math.round(24 * d));

        TextView estado = new TextView(this);
        estado.setText("Te están llamando");
        estado.setTextColor(Color.WHITE);
        estado.setTextSize(18);
        estado.setGravity(Gravity.CENTER);
        raiz.addView(estado);

        TextView quien = new TextView(this);
        quien.setText(nombre);
        quien.setTextColor(Color.WHITE);
        quien.setTextSize(32);
        quien.setTypeface(Typeface.DEFAULT_BOLD);
        quien.setGravity(Gravity.CENTER);
        quien.setPadding(0, Math.round(12 * d), 0, Math.round(28 * d));
        raiz.addView(quien);

        Button contestar = boton("Contestar", Color.parseColor("#1F8A4C"), d);
        contestar.setOnClickListener(v -> {
            Intent abrir = new Intent(this, MainActivity.class);
            abrir.putExtra("contestar", true);
            abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(abrir);
            finish();
        });
        raiz.addView(contestar);

        Button rechazar = boton("Rechazar", Color.parseColor("#B80E28"), d);
        LinearLayout.LayoutParams espacio = (LinearLayout.LayoutParams) rechazar.getLayoutParams();
        espacio.topMargin = Math.round(12 * d);
        rechazar.setOnClickListener(v -> EscuchaService.rechazarLlamada());
        raiz.addView(rechazar);
        setContentView(raiz);
    }

    Button boton(String texto, int color, float d) {
        Button boton = new Button(this);
        boton.setText(texto);
        boton.setTextColor(Color.WHITE);
        boton.setTextSize(18);
        boton.setAllCaps(false);
        boton.setBackgroundColor(color);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(Math.round(220 * d), Math.round(56 * d));
        boton.setLayoutParams(params);
        return boton;
    }

    static String nombreDe(Intent intent) {
        String nombre = intent == null ? "" : intent.getStringExtra("nombre");
        return nombre == null || nombre.isEmpty() ? "Empleado" : nombre;
    }
}
