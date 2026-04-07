# Skill: Mobile PWA + Supabase Architecture
Name: mobile_pwa_supabase
Description: Reglas de oro para crear aplicaciones que se sientan nativas en Android, usando PWAs y el ecosistema Supabase/Netlify.

## 1. PWA Engine (Vite)
- **Instalabilidad**: Siempre usar `vite-plugin-pwa`.
- **Manifest**: Debe incluir `display: "standalone"` y `orientation: "portrait"`.
- **Íconos**: Obligatorio definir íconos con `purpose: "any maskable"` para que Android los adapte correctamente.
- **Service Worker**: Usar estrategia `Stale-While-Revalidate` para que la app cargue en < 200ms incluso con mala señal.

## 2. Mobile UI/UX (Haptics y Touch)
- **Área Táctica**: Ningún botón o link puede ser menor a `48x48px`.
- **Scroll**: Usar `-webkit-overflow-scrolling: touch;` en contenedores de scroll.
- **Feedback**: Implementar cambios de color o escalas sutiles (`transform: scale(0.98)`) en `:active` para simular respuesta física.
- **Teclado**: Usar `inputmode` (numeric, tel, email) correctamente para que el teclado de Android se adapte al tipo de dato.

## 3. Supabase Mobile Sync
- **Consumo de Datos**: Al traer imágenes, usar la API de Supabase para redimensionarlas (ej: `width=200`) y ahorrar datos móviles.
- **Realtime**: Usar `supabase.channel()` para que si un dato cambia en la PC, el chofer lo vea en el celular sin tocar nada.
- **Manejo de Errores**: Si falla la red, mostrar un `Toast` persistente con fondo naranja: "Operando en modo sin conexión".

## 4. Despliegue en Netlify
- **Seguridad**: Configurar `_headers` para habilitar el cacheo agresivo del Service Worker.
- **Redirects**: El archivo `_redirects` debe ir en la raíz de la carpeta `dist`.
- **Ambient Variables**: Usar `REACT_APP_` o `VITE_` prefijos según el bundler.

## 5. Starter Prompt rápido
"Generame una App PWA con React + Vite usando el skill mobile_pwa_supabase. El objetivo es una app que [DESCRIBE LA ACCIÓN] conectada a [TABLA] de Supabase."
