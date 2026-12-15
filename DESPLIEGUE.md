# Publicar 3B Mensajería

Hacen falta tres cosas: el repositorio en GitHub, el Supabase que ya usa pos3b y un sitio en Netlify conectado a ese repositorio.

## 1. Supabase (el mismo de pos3b)

No crees otro proyecto. El punto de venta ya está en `https://bablzxlaospziombkpdd.supabase.co`. El mensajero usa ese.

1. Abre ese proyecto → **SQL Editor**, pega `supabase/migrations/20261209160000_inicial.sql` y ejecútalo una vez.
2. Si la base ya existe, pega también `supabase/migrations/20261213190000_avisos_admin.sql` y `supabase/migrations/20261215170000_admin_ve_avisos.sql`, cada uno una vez. El último deja que el administrador vea a ABB, FJBB y JLBB. Sin ese paso, la app los esconde aunque el código ya esté publicado.
3. En **Project Settings → API** copia la URL, la clave `anon` y la clave `service_role`. La URL y la anon son las mismas que ya usa pos3b.
4. En **Authentication → Providers → Email**, deja el acceso por correo habilitado. El personal no ve un correo: el servidor crea una cuenta interna. El PIN sigue siendo de 4 dígitos.

La migración agrega tablas propias (`empleados`, `mensajes`, `lecturas`, `pin_intentos`) y un bucket privado `chat-fotos`. No reescribe ventas, `usuarios` ni el chat de la caja (`pos_mensajes`). Si en ese proyecto no existe `mensajes_chat`, ese cierre no hace nada.

El personal de la caja sigue en `usuarios`. El mensajero tiene su propia lista: el primer encargado se da de alta desde la app, y el resto en Personal. No entran solos por estar en el punto de venta.

No rotes la clave anon de este proyecto: pos3b la está usando. La clave que sí conviene retirar es la del proyecto viejo del mensajero, que es otro.

## 2. GitHub

El código ya está en GitHub. Netlify construye a partir de la rama que elijas (normalmente `main`, después de fusionar el cambio).

Cada push corre la verificación de GitHub Actions: pruebas y build.

## 3. Netlify

El sitio ya existe: [am-msj](https://am-msj.netlify.app). Las variables y los despliegues van en ese proyecto. No hace falta crear otro.

1. En [app.netlify.com](https://app.netlify.com) abre el proyecto **am-msj**.
2. Netlify lee `netlify.toml`: build `npm run build`, carpeta `dist`, funciones en `netlify/functions`.
3. En **Project configuration → Environment variables** agrega, con alcance **All scopes** y contexto **Production**:

| Variable | Dónde | Valor |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Builds y Functions | URL del proyecto |
| `VITE_SUPABASE_ANON_KEY` | Builds y Functions | clave anon |
| `SUPABASE_URL` | Functions | la misma URL |
| `SUPABASE_ANON_KEY` | Functions | la misma clave anon |
| `SUPABASE_SERVICE_ROLE_KEY` | **solo Functions** | clave service_role |
| `SETUP_SECRET` | **solo Functions** | una frase de al menos 8 caracteres |

`PIN_PEPPER` es opcional. Si la dejas vacía, el acceso usa `SETUP_SECRET`. No la cambies después: los PIN dejarían de entrar hasta resetearlos.

La clave `service_role` no lleva prefijo `VITE_`. Ese prefijo se publica en el sitio.

4. **Deploys → Trigger deploy → Clear cache and deploy site**. Las variables `VITE_` se hornean en el build: si las agregas después, este paso vuelve a publicarlas. Cuando termine, `https://am-msj.netlify.app/api/estado` debe decir `"configurado": true`.

## 4. Primer encargado

Abre https://am-msj.netlify.app. Si la base está vacía, la app pide nombre, puesto y PIN. Ese usuario queda como administrador. `SETUP_SECRET` se queda en Netlify y no se teclea.

Después, en **Personal**, da de alta al resto. Un PIN nuevo se guarda en Supabase: no se pierde al reiniciar el sitio.

## 5. En el teléfono

Se instala desde el sitio, en Android con Chrome y en el iPhone con Safari.

- Android, en Chrome: abre https://am-msj.netlify.app y toca **Instalar**. Si ese botón no sale, abre el menú ⋮ y elige **Instalar app**.
- iPhone, en Safari: toca **Compartir**, luego **Agregar a pantalla de inicio**, deja activado **Abrir como app web** y toca **Agregar**. Si esa opción no sale, al final de la lista toca **Editar acciones**.

Queda un ícono en la pantalla de inicio y se abre sin la barra del navegador. El PIN es el mismo.

## 6. La clave vieja

La app de Streamlit tenía otra clave anon, de otro proyecto, dentro del código. Sigue en el historial de Git de este repositorio. Esa clave se retira en ese proyecto viejo. La de pos3b se deja como está y se copia a Netlify.

## Qué hace cada pieza

- **GitHub** guarda el código y corre las pruebas.
- **Netlify** publica el sitio y ejecuta el login. El PIN se comprueba ahí, con un tope de 5 intentos cada 15 minutos por IP. El navegador nunca ve la clave service_role.
- **Supabase** guarda empleados, mensajes y fotos. Un empleado solo lee el chat general y los privados en los que participa. La foto vive en un bucket privado y se borra a las 24 horas.

La hora de los mensajes es la de Hermosillo. La lista muestra el último mensaje y cuántos no se han abierto. Si desactivas a alguien, su sesión deja de poder leer y escribir.
