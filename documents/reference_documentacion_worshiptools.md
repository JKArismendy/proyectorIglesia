# Documentación Técnica y Funcional de WorshipTools (Ecosistema Completo y Configuración de Presenter / Stage Display)

Este documento detalla de forma exhaustiva la arquitectura funcional de la plataforma **WorshipTools** (anteriormente conocida como Worship Extreme) basándose en la estructura oficial de su documentación, los módulos visibles en el portal y las especificaciones técnicas de la vista de configuración de **Stage Display Settings (Presenter)**.

---

## 1. Visión General del Ecosistema WorshipTools

**WorshipTools** es una suite integral de software en la nube diseñada específicamente para la gestión técnica, musical y logística de servicios eclesiásticos. Pertenece al grupo **SESAC Music Group** y se integra de forma nativa con estándares de la industria como **CCLI**, **SongSelect**, **Loop Community**, **Sunday Sounds** y **WorshipFuel**.

### Arquitectura de Aplicaciones Principales
La plataforma se divide en cinco aplicaciones interconectadas que comparten una base de datos centralizada en la nube:

1. **Presenter:** Software de proyección y presentación multimedia en vivo (letras, escrituras, videos, fondos dinámicos y pantallas de escenario).
2. **Planning:** Herramienta de planificación de servicios, programación de voluntarios, gestión de equipos y flujo de órdenes de culto.
3. **Charts:** Gestión de partituras, acordes dinámicos, transposición en tiempo real y soporte nativo para el estándar **ChordPro®**.
4. **Community:** Red de comunicación interna para equipos de trabajo, mensajería, anuncios y coordinación de grupos.
5. **Rehearse:** Plataforma de ensayo individual y grupal vinculada directamente a las listas de canciones (*setlists*) y pistas de audio (*multitracks* / *Loop Connect*).

---

## 2. Módulo: Presenter (Proyección y Control Multimedia)

El módulo **Presenter** constituye el núcleo operativo durante los eventos en vivo. La documentación distingue entre la versión actual (**Presenter**) y la versión heredada (**Presenter Legacy**), manteniendo una estructura modular clara:

### 2.1. Configuración General y Preferencias (*General / Account & Setup / Preferences*)
* **Gestión de Cuentas y Equipos:** Control de roles y permisos de acceso por usuario (administradores, operadores de proyección, líderes de alabanza).
* **Preferencias del Sistema:** Configuración de idioma, comportamiento predeterminado de diapositivas, etiquetas de diapositivas (*Slide Labels*), pies de página (*Footer*) y opciones de interfaz (*Interface*).
* **Biblias (*Bibles*):** Gestión de versiones bíblicas locales y en la nube para proyección instantánea de pasajes.

### 2.2. Servicios y Elementos de Servicio (*Services & Service Items*)
* **Estructura de Servicios (*Intro to Services and Items*):** Creación de órdenes de servicio secuenciales compuestos por canciones, pasajes bíblicos, presentaciones de diapositivas, videos y avisos.
* **Fondos y Primeros Planos (*Backgrounds and Foregrounds*):** Separación de capas visuales. Permite aplicar fondos de video en bucle (*motion backgrounds*) o imágenes estáticas independientemente del texto en primer plano.
* **Herencia de Fondos (*Inherit Background*):** Capacidad de mantener un mismo fondo visual activo a través de múltiples elementos consecutivos del servicio sin cortes abruptos.
* **Fondos de Video en Vivo (*Live Video Feed Background*):** Integración de entradas de cámara en tiempo real (mediante tarjetas de captura o protocolos compatibles) como fondo dinámico detrás de letras o textos.
* **Editor Masivo (*Bulk Editor*):** Herramienta para editar múltiples diapositivas, estrofas o formatos de texto de manera simultánea en toda una canción o presentación.
* **Automatización de Flujo:**
  * **Auto Advance to Next Item:** Avance automático entre elementos del servicio al finalizar una secuencia o temporizador.
  * **Auto Fire:** Disparo automático de acciones, pistas o cambios visuales sincronizados al activar una diapositiva específica.
* **Interoperabilidad (*Importing from Planning Center*):** Importación directa de planes de servicio, canciones y órdenes desde *Planning Center Online (PCO)*.
* **Impresión (*Print Services*):** Exportación e impresión de hojas de ruta y órdenes de servicio físicas.

### 2.3. Gestión de Contenido (*Songs, Slides, Scripture, Media*)
* **Songs (Canciones):** Base de datos de letras estructuradas por secciones (Verso, Coro, Puente, Pre-coro) con soporte de importación directa desde **CCLI SongSelect**.
* **Slides (Diapositivas):** Creación de diapositivas personalizadas para anuncios, puntos de sermón o gráficos informativos.
* **Scripture (Escrituras):** Buscador rápido de citas bíblicas que fragmenta automáticamente versículos largos en diapositivas legibles.
* **Media & Cloud Storage:** Almacenamiento en la nube sincronizado automáticamente entre todos los equipos de la organización para imágenes, videos y archivos de audio.

### 2.4. Integraciones y Control Remoto
* **Presenter Actions:** Automatización de comandos externos (MIDI, iluminación, cambios de escena) vinculados a diapositivas.
* **Loop Connect:** Integración directa con pistas de acompañamiento (*Playback* / *Loop Community*) para sincronizar el avance de letras con la pista musical.
* **Remote & Stage Display Mobile Apps:** Aplicaciones móviles (iOS/Android) que permiten controlar la presentación de forma remota o convertir tabletas y teléfonos en monitores de escenario inalámbricos.

---

## 3. Análisis Detallado: Stage Display Settings (Pantalla de Escenario)

La **Pantalla de Escenario (*Stage Display*)** es una salida de video independiente de la pantalla principal de la audiencia. Su propósito es proporcionar información crítica en tiempo real a músicos, vocalistas, oradores y técnicos sin que el público la vea.

### 3.1. Acceso y Configuración General
* **Ruta de acceso:** `Settings` > `Advanced` > `Stage Display`.
* **Relaciones de Aspecto Soportadas:** Selector rápido en la esquina superior derecha para adaptar el lienzo de diseño a la resolución física del monitor de escenario:
  * **4:3** (Monitores estándar/antiguos)
  * **16:9** (Pantallas panorámicas HD/4K estándar)
  * **9:16** (Pantallas verticales / formato retrato)
* **Restablecimiento (*Reset*):** Botón dedicado para devolver todos los bloques a su posición y tamaño predeterminados de fábrica.
* **Guardado (*Save*):** Botón de confirmación que aplica y sincroniza la disposición en la salida de video secundaria.

### 3.2. Elementos Disponibles en el Lienzo (*Available Elements*)
El editor visual funciona mediante un sistema de bloques modulares que se pueden arrastrar, redimensionar y configurar individualmente:

| Elemento | Función Técnica y Operativa |
| :--- | :--- |
| **Current Time** | Muestra la hora actual del reloj del sistema en tiempo real para control de horarios del evento. |
| **Video Countdown** | Muestra el tiempo restante exacto de cualquier archivo de video que se esté reproduciendo actualmente en la pantalla principal. |
| **Countdown** | Temporizador regresivo general configurable para controlar la duración de intervenciones, prédicas o tiempos de transición. |
| **Alert** | Bloque dedicado para mensajes de texto urgentes enviados desde la cabina técnica hacia el escenario (ej. *"Quedan 2 minutos"*, *"Ajustar micrófono 2"*), invisibles para la audiencia. |
| **Current** | Muestra el contenido de la diapositiva que se está proyectando **actualmente** al público. |
| **Next** | Muestra una vista previa de la **siguiente** diapositiva en cola, permitiendo a cantantes y oradores anticipar la siguiente frase o transición. |

### 3.3. Controles de Manipulación del Lienzo
* **Posicionamiento:** Clic sostenido y arrastre (*Click and drag*) sobre cualquier bloque para reubicarlo libremente en cualquier coordenada de la pantalla.
* **Redimensionamiento:** Pasar el cursor sobre los bordes o esquinas de un cuadro y arrastrar para ajustar su ancho y alto.
* **Menú Contextual (Clic Derecho sobre cada bloque):**
  * **Eliminar bloque:** Permite quitar elementos innecesarios de la vista de escenario.
  * **Tamaño de fuente (*Font size*):** Permite fijar un tamaño de letra específico o seleccionar el modo **`auto`**. En modo `auto`, el motor de renderizado calcula dinámicamente el tamaño óptimo de la tipografía en función de la cantidad de caracteres presentes en la diapositiva actual o siguiente, maximizando la legibilidad a distancia.

### 3.4. Reglas de Renderizado de Contenido (*Foreground Display Rules*)
En la sección inferior de la pantalla de configuración de *Stage Display* se definen tres reglas críticas que determinan cómo se visualiza cada tipo de elemento en el monitor de escenario:

1. **Song Lyrics / Scripture Foreground (Primer plano de Letras y Escrituras):**
   * *Configuración predeterminada:* **`Display Full Slide`** (Mostrar diapositiva completa). Renderiza la diapositiva tal como está estructurada para las letras o pasajes bíblicos.
2. **Slides Foreground (Primer plano de Diapositivas personalizadas):**
   * *Configuración predeterminada:* **`Display Just Text`** (Mostrar solo texto). Extrae únicamente el contenido textual de las diapositivas de presentación o sermón, omitiendo gráficos complejos o fondos para facilitar la lectura rápida del orador.
3. **No Foreground (Elementos sin primer plano / solo fondo multimedia):**
   * *Configuración predeterminada:* **`Nothing`** (Nada). Cuando se proyecta un video o imagen sin texto superpuesto, el bloque de escenario permanece limpio/vacío.

---

## 4. Resumen de los Demás Módulos de la Plataforma

### 4.1. Planning (Planificación y Logística)
* **Songs:** Catálogo musical compartido con metadatos (tonalidad, BPM, compás, autoría).
* **Services:** Construcción de cronogramas detallados con tiempos estimados por bloque.
* **People:** Directorio de voluntarios, matriz de disponibilidad, asignación de roles y envío automático de invitaciones/recordatorios de servicio.

### 4.2. Charts (Partituras y Acordes)
* **View Options:** Personalización de visualización para músicos (tamaño de fuente, visualización de acordes sobre letra, columnas).
* **ChordPro®:** Soporte completo para archivos en formato estándar `.cho` / `.chordpro`, permitiendo transposición instantánea de tonalidad con un clic sin alterar la alineación de los acordes.
* **Videos:** Vinculación de referencias audiovisuales directamente dentro de la hoja de acordes.

### 4.3. Community & Rehearse
* **Community:** Muros de comunicación por ministerio, intercambio de archivos y notificaciones centralizadas.
* **Rehearse:** Herramienta de práctica previa al servicio donde los músicos pueden escuchar sus partes, ver los *Charts* sincronizados y repasar el repertorio asignado en *Planning*.

---

## 5. Buenas Prácticas de Configuración para Stage Display

1. **Prioridad Visual:** Asignar al menos el **45% - 50%** del área superior/central al bloque **Current** y un **30% - 35%** al bloque **Next**, manteniendo los relojes (**Current Time**, **Countdown**) y **Alert** en una franja superior compacta (15% - 20% de altura).
2. **Uso de `Font size: auto`:** Mantener habilitado `auto` en *Current* y *Next* evita el desbordamiento de texto en versículos bíblicos extensos o coros largos.
3. **Optimización de Lectura para Oradores:** Mantener **Slides Foreground** en **`Display Just Text`** garantiza que los predicadores o presentadores lean sus notas en alto contraste (texto claro sobre fondo negro) sin distracciones visuales de las diapositivas gráficas proyectadas al público.
