# Publicar 3B Mensajería

Hacen falta tres cosas: el repositorio en GitHub, un proyecto en Supabase y un sitio en Netlify conectado a ese repositorio.

## 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Abre **SQL Editor**, pega `supabase/migrations/20261209160000_inicial.sql` y ejecútalo una vez.
3. En **Project Settings → API** copia la URL, la clave `anon` y la clave `service_role`.
4. En **Authentication → Providers → Email**, deja el acceso por correo habilitado. El personal no ve un correo: el servidor crea una cuenta interna. El PIN sigue siendo de 4 dígitos.

Esa migración también apaga la tabla vieja `mensajes_chat` si todavía existe. Los mensajes de la app anterior no se copian: estaban guardados por nombre, sin usuario, y cualquiera con la clave anon podía leerlos.

En **Authentication → Users** no hace falta crear a nadie a mano. El primer encargado se da de alta desde la app.

## 2. GitHub

El código ya está en GitHub. Netlify construye a partir de la rama que elijas (normalmente `main`, después de fusionar el cambio).

Cada push corre la verificación de GitHub Actions: pruebas y build.

## 3. Netlify

1. En [app.netlify.com](https://app.netlify.com) elige **Add new site → Import an existing project** y autoriza GitHub.
2. Elige este repositorio. Netlify lee `netlify.toml`: build `npm run build`, carpeta `dist`, funciones en `netlify/functions`.
3. En **Site configuration → Environment variables** agrega:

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

4. **Deploy**. Las variables `VITE_` se hornean en el build: si las agregas después, vuelve a desplegar.

## 4. Primer encargado

Abre la URL de Netlify. Si la base está vacía, la app pide nombre, PIN y la clave de instalación (`SETUP_SECRET`). Ese usuario queda como administrador.

Después, en **Personal**, da de alta al resto. Un PIN nuevo se guarda en Supabase: no se pierde al reiniciar el sitio.

## 5. Rotar la clave anterior

La app vieja de Streamlit tenía la clave anon dentro del código. Aunque este cambio la quita, sigue en el historial de Git. En Supabase genera una clave anon nueva y actualiza `VITE_SUPABASE_ANON_KEY` y `SUPABASE_ANON_KEY` en Netlify. Luego vuelve a desplegar.

## Qué hace cada pieza

- **GitHub** guarda el código y corre las pruebas.
- **Netlify** publica el sitio y ejecuta el login. El PIN se comprueba ahí, con un tope de 5 intentos cada 15 minutos por IP. El navegador nunca ve la clave service_role.
- **Supabase** guarda empleados, mensajes y fotos. Un empleado solo lee el chat general y los privados en los que participa. La foto vive en un bucket privado y se borra a las 24 horas.

La hora de los mensajes es la de Hermosillo. La lista muestra el último mensaje y cuántos no se han abierto. Si desactivas a alguien, su sesión deja de poder leer y escribir.
