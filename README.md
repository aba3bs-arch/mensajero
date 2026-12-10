# 3B Mensajería

Chat de empleados de Abarrotes Las 3B. El sitio se publica en **Netlify**, el código vive en **GitHub** y los mensajes quedan en **Supabase**, con reglas para que un privado no lo pueda leer el resto.

Entran con un PIN de 4 dígitos. Hay chat general, chat 1 a 1, fotos que se borran a las 24 horas y un encargado que da de alta al personal.

## Desarrollo

```bash
npm install
cp .env.example .env
npx netlify dev
```

`netlify dev` sirve la app y las funciones (`/api/login`, `/api/estado`, `/api/empleados`, `/api/bootstrap`) juntas. Sin esas funciones el PIN no tiene contra quién comprobarse.

La guía para dejarlo en la nube está en [DESPLIEGUE.md](DESPLIEGUE.md).
