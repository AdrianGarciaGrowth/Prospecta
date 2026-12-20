# Prospectium — edición portable (sin créditos de IA)

Una aplicación de prospección, CRM y diseño de bocetos en HTML/CSS/JS. No requiere OpenAI, una clave de Google Maps, ni modelos de IA. La información de contacto solo aparece cuando la fuente la registra o tú la introduces; los datos pueden estar incompletos o desactualizados.

## Inicio rápido sin instalar nada
1. Descomprime el ZIP. Entra a la carpeta y abre `index.html` en tu navegador.
2. En Base de negocios, abre [Overture Maps Explorer](https://explore.overturemaps.org/). Mueve el mapa a la zona elegida, activa **Places**, desactiva las otras capas y descarga los datos visibles (Download Visible, formato GeoJSON).
3. Vuelve a Prospecta, selecciona ese archivo e impórtalo. La base se guarda en IndexedDB de tu navegador. Usa **Explorar base local**, mueve el mapa al punto deseado o pega coordenadas latitud, longitud (p. ej. 4.8133, -75.6961). Busca y filtra por sector o ausencia de sitio web.
4. Guarda negocios y verifica sus datos; genera propuestas desde cada resultado o en **Diseñar sitios web**. Elige un estilo, ajusta el texto y descarga el HTML. Los datos, borradores y CRM no se suben a servidores. No borres los datos del navegador sin exportar copias.
    
Se recomienda iniciar con un servidor local para almacenamiento estable en un origen fijo. Si el navegador no permite IndexedDB desde archivo local, sigue la siguiente sección.

## Búsqueda automática con Overture desde el PC (sin clave ni créditos)
Instala Python 3.10 o posterior desde https://python.org/downloads/ y activa la opción de agregar Python al PATH. Abre la terminal en la carpeta descomprimida y ejecuta:

```sh
python -m pip install overturemaps
python serve.py
```

En Windows, si `python` no existe, usa `py` en ambos comandos. Abre http://127.0.0.1:8765/ y selecciona **Overture automático · servidor local**. Busca por ciudad o con coordenadas / mapa. El servidor descarga únicamente el área solicitada y filtra por radio. La descarga depende de internet, del servicio abierto de datos y de los recursos de tu PC; no hay garantía de disponibilidad. Puede tardar. Para cerrar, pulsa Ctrl+C en la terminal.

Si el servidor dice que no encontró el cliente, añade la carpeta Scripts de Python al PATH o instala en un entorno virtual y ejecuta el servidor desde ese entorno. La aplicación no envía mensajes automáticamente. Los correos y redes de Overture dependen de los registros publicados; un teléfono no demuestra que tenga WhatsApp. 

## Búsqueda en bases regionales OSM PBF
Descarga el extracto de la región en [Geofabrik](https://download.geofabrik.de/). Ejemplo Colombia: https://download.geofabrik.de/south-america/colombia.html. Instala la biblioteca:

```sh
python -m pip install osmium
python convert_osm.py colombia-latest.osm.pbf negocios.json --bbox -76.0 4.6 -75.4 5.0
```

El orden del bounding box es oeste, sur, este, norte. Omite `--bbox` para procesar el extracto completo; asegúrate de tener RAM suficiente. El conversor almacena establecimientos etiquetados en nodos y vías (centro aproximado), no relaciones. Importa `negocios.json`. También acepta el JSON de Overpass, GeoJSON de puntos Overture o CSV propio con las columnas de la plantilla. Las bases se pueden reemplazar por nuevos extractos, sin cambiar los prospectos ya guardados.

## GitHub / GitHub Pages
1. Crea un repositorio nuevo en https://github.com/new (público solo si quieres que el código sea público).
2. Sube los archivos descomprimidos, con `index.html` en la raíz. **No subas bases de clientes, CRM, exportaciones, archivos de contacto, ni información privada**.
3. Para publicar la versión estática, en Settings > Pages > Build and deployment > Deploy from a branch, elige `main` y `/ (root)`. GitHub Pages tiene sus propias condiciones de uso y una página publicada puede ser pública. Para uso privado, usa el servidor local.
4. GitHub Pages no ejecuta Python: allí funcionan el modo de importación local, OpenStreetMap en línea, CRM y generador. El modo Overture automático requiere `serve.py` local. No necesitas subir una base de negocios al repositorio.

## Datos y límites
- Overture Places: https://docs.overturemaps.org/guides/places/ — CDLA Permissive 2.0 / Apache 2.0 según fuente; información de atribución: https://docs.overturemaps.org/attribution/.
- OSM: © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright. Nominatim y Overpass públicos tienen límites y pueden no estar disponibles. Las consultas locales importadas no usan esos servicios (los mosaicos visuales del mapa sí pueden necesitar internet).
- Un registro sin web no equivale a negocio sin web. Verifica con su ficha y sitio oficial antes de contactar. Datos de contacto comerciales públicos únicamente.
- El generador utiliza plantillas; **no es un generador de IA** y no inventa reseñas ni valores. Corrige titular, servicios, contacto e imágenes con información aprobada por el negocio. Descarga un HTML completo y editable, que se puede usar como propuesta o base para su propio sitio.
- La aplicación no tiene cuentas ni sincronización entre dispositivos. Conserva tus datos localmente y exporta CSV con frecuencia. No guarda claves API ni envía correos/WhatsApp de manera automática.

## Archivos
`index.html`, `app.js`, `extras.js`, `init.js`, `extra.css`: app completa.
`serve.py`: servidor de búsqueda Overture opcional.
`convert_osm.py`: importador regional OpenStreetMap opcional.

## Priorización y contacto comercial

Los resultados se ordenan por una puntuación local de 0–100, sin IA de pago: sitio web no registrado (+35), verificación manual de ausencia de web (+15), correo (+20), WhatsApp registrado (+15) o teléfono internacional (+8) / local (+5), red social (+10) y sector relevante (+5). Alta: 70 o más; media: 45–69; baja: menos de 45. Ganados/descartados se muestran como cerrados. Es una heurística, no una garantía de que el negocio no tenga página o quiera comprar.

Selecciona **Contactar** en un resultado o en tu cartera. Puedes revisar los motivos de la puntuación, seleccionar correo o WhatsApp, completar el destinatario comercial y generar un mensaje editable en español o inglés de primer contacto, propuesta de boceto o seguimiento. Puedes copiarlo o abrir un borrador en Gmail, tu cliente de correo o WhatsApp. No hay envío automático ni campaña masiva. Registra el contacto solo después de enviarlo; el estado y la fecha se conservan en tu CRM local. Utiliza contactos comerciales públicos y respeta las solicitudes de no contacto y las normas de comunicación aplicables.

## Google Maps sin clave ni facturación
Selecciona **Google Maps · consulta directa** como fuente, escribe una ciudad/barrio y elige un sector. **Buscar en Google Maps** abre una búsqueda oficial en otra pestaña sin geocodificar con OpenStreetMap ni utilizar Places API. También funciona con las coordenadas del mapa al pulsar Buscar en esta zona. Si la consulta automática falla, el panel de Google Maps queda disponible como alternativa. **Registrar prospecto** abre el formulario con el sector y la zona preparados para introducir información comercial de fuentes propias o independientes. No scrapea, importa ni guarda automáticamente fichas de Maps; su búsqueda no garantiza el radio exacto. El CRM, puntuación, bocetos y mensajes siguen funcionando con los datos introducidos por el usuario. La búsqueda automática con OSM y Overture se mantiene; si un servidor abierto falla temporalmente se intenta una alternativa sin consultas simultáneas. Los servicios públicos pueden aplicar límites.

## Consulta directa de Places desde el navegador
El modo Automático consulta primero las teselas vectoriales de inspección de Overture Maps Places (publicación 2026-12-16.0) usando rangos HTTP, sin descargar el archivo global. Si no hay coincidencias o el servicio falla, utiliza la búsqueda OpenStreetMap. La fuente directa Overture se puede seleccionar explícitamente. La cobertura, los contactos y los datos dependen del conjunto de datos y su disponibilidad; no se inventan contactos ni se garantiza que la ausencia de sitio registrado signifique que el negocio carece de web. Estas teselas se publican para inspección y pueden cambiar o dejar de estar disponibles: no son un API con SLA. Overture Maps: https://docs.overturemaps.org/getting-data/cloud-sources/ y https://docs.overturemaps.org/schema/reference/places/place/. Google Maps sigue siendo consulta manual, sin extracción ni facturación.

## Investigación de marca para bocetos
Al generar un boceto se aprovechan el nombre, categoría, ubicación, contactos y perfiles registrados por las fuentes abiertas. La propuesta se adapta a la categoría real; no afirma que se ofrezcan servicios específicos sin confirmar. Si hay un sitio HTTPS propio, se intentan leer únicamente metadatos públicos accesibles desde el navegador (CORS) y datos estructurados, sin cookies ni proxy. La información editable, horarios, múltiples redes y fuentes quedan en el boceto. Los logos y fotos encontrados se presentan como sugerencias que requieren permiso antes de incluirlos. Para redes que no permiten lectura automatizada, el panel permite copiar una solicitud de investigación para ChatGPT y pegar el JSON o un texto verificado. No se extraen perfiles privados, no se eluden restricciones de acceso y no se necesitan créditos de IA para generar el HTML.


## Generación de páginas con IA
Desde Diseñar sitios web selecciona un prospecto o escribe el nombre. Generar boceto ahora muestra inmediatamente una página HTML y Ver página completa la abre en otra pestaña. Puedes descargarla sin IA ni cuotas.
- **Gemini Nano en Chrome**: selecciona el motor integrado y pulsa Generar con IA. Es un modelo en tu equipo; Chrome debe ofrecer la Prompt API, admitir el idioma y disponer de suficiente memoria/espacio. La primera vez puede necesitar descargar el modelo. Si no está disponible, se conserva el boceto instantáneo. No realiza búsquedas web.
- **ChatGPT / Gemini web / Claude**: abre el panel, copia la solicitud, úsala con tu cuenta del asistente y pega la respuesta JSON; Prospecta genera el HTML. Las cuotas de cada asistente dependen de su servicio. 
- **Gemini API opcional**: descarga el repositorio y ejecuta el servidor local: `python serve.py`. Crea una clave de tu propio proyecto en https://aistudio.google.com/apikey y establece `GEMINI_API_KEY` en el entorno del servidor (no la escribas en código ni la subas a GitHub). En PowerShell: `$env:GEMINI_API_KEY = Read-Host "Clave Gemini"`; después `python serve.py`. Abre http://127.0.0.1:8765 y selecciona Gemini API. Puedes configurar GEMINI_MODEL si el modelo predeterminado no está habilitado. La API externa tiene límites y puede generar cargos si activas facturación; no es ilimitada. No hay credenciales en GitHub Pages.
La IA devuelve texto y opciones visuales estructuradas, no scripts ejecutables. Los datos de contacto existentes se conservan; revisa los textos, servicios y colores antes de enviar al negocio.


## Vista previa y enlaces compartibles
A partir de v7 la vista previa no utiliza iframe ni srcdoc. El HTML se renderiza en DOM aislado; el boceto completo no depende de Gemini. Los diseños por sector incluyen portada, consulta de servicios, marca, contacto, ubicación, FAQ y pie de página; imágenes y horarios solo cuando estén disponibles. El generador de prompts reúne información comercial disponible y adapta la solicitud a ChatGPT, Gemini, Claude, Copilot, Perplexity u otra IA, para HTML completo o JSON importable. 
La opción Compartir crea un enlace con los datos comerciales de la propuesta comprimidos en el fragmento de la URL (sin guardar la cartera ni las notas privadas en un servidor). Cualquier persona con el enlace podrá verlo. El enlace no es un sitio final publicado bajo dominio propio; los cambios posteriores requieren un nuevo enlace. Enlaces largos pueden ser truncados por algunas aplicaciones; descarga el HTML en ese caso. WhatsApp y correo abren un mensaje editable, no lo envían automáticamente. 


## Prospectium — actualización de marca y vista previa
Identidad de Adrián García en negro y dorado; menú inferior móvil y pestañas de personalización/vista previa. El generador renderiza HTML directamente en la página, sin iframe ni Shadow DOM. La ruta anterior y las claves de almacenamiento permanecen para conservar la cartera local. Entrada recomendada: prospectium.html.
