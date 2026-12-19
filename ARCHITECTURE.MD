# Arquitectura de Taller 3D

Este documento describe la arquitectura que existe en el repositorio, sus contratos y las reglas para ampliarla. Para la incorporación de una nueva funcionalidad, consulta [CONTRIBUTING.md](CONTRIBUTING.md).

## 1. Contexto y decisiones

Taller 3D es una SPA estática: catálogo de nueve modelos, edición paramétrica, renderizado 3D, exportación 3MF, cálculo de precios y facturas. Los datos se procesan en el navegador; actualmente no hay backend, autenticación, base de datos ni API propia. El usuario puede usar fuentes de Google o cargar temporalmente las suyas.

| Tecnología | Versión fijada | Decisión |
| --- | --- | --- |
| React / React DOM | 19.3.1 | Componentes declarativos, estado local y efectos. |
| TypeScript | 5.9.3 | Contratos de features y strict en TS/TSX. |
| Vite / plugin React | 8.4.1 / 6.3.1 | Desarrollo y build estático; carga diferida del módulo pesado de modelos. |
| Three.js | 0.128.0 | Conserva iluminación, cámara, colores y APIs del motor original. |
| Vitest / coverage-v8 | 5.1.2 / 5.1.2 | Unitarias e integración, aprovechando las transformaciones de Vite. |
| React Testing Library / DOM | 16.3.3 / 10.4.2 | Interacción con componentes según su comportamiento observable. |
| user-event / jsdom | 14.6.14 / 26.1.0 | Eventos de usuario y DOM simulado para integración. |
| Playwright Test | 1.65.2 | E2E sobre el build real y Chromium controlado. |

La instalación utiliza npm 11.16.0 y package-lock.json. No se requiere pnpm. La matriz probada es Node 24.18.0 / Windows. Vitest 5 requiere Node 22.12+, 24+ o 26+ según sus ramas soportadas; jsdom 26 permite Node >=18, Playwright >=20 y Vite admite Node >=22.12. Las ramas impares de Node no forman parte de la matriz probada. El archivo package.json es la fuente de las versiones exactas.

## 2. Organización

```text
PaginaWeb/
  index.html                    # raíz HTML, entrada del bundle
  src/
    main.tsx                    # montaje React y estilos
    App.tsx                     # navegación, composición, estado de precio
    features/
      calculator/
        CalculatorFeature.tsx    # raíz de la calculadora
        types.ts
        calculator.css
        components/
          ProfileEditor.tsx
          PieceEditor.tsx
          PriceBreakdown.tsx
        services/
          pricing.ts
          profiles.ts
      invoice/
        InvoiceFeature.tsx       # raíz de facturación
        types.ts
        invoice.css
        components/
          InvoiceDocument.tsx
          InvoiceLines.tsx
        services/invoice.ts
      models/
        ModelsFeature.tsx        # raíz: catálogo/editor/impresora
        types.ts
        models.css
        components/
          ModelCatalog.tsx
          ModelCard.tsx
          ModelThumbnail.tsx
          ModelEditor.tsx
          ModelParameters.tsx
          ModelSettings.tsx
          QrSettings.tsx
          Viewer3D.tsx
          PrinterSelect.tsx
          DownloadControls.tsx
          Recommendations.tsx
        services/
          registry.ts
          qr.ts                    # codificación y geometría QR analítica
          catalog.ts
          fonts.ts
          model-runtime.ts
          geometry-engine.js
          geometry-engine.d.ts
          viewer-engine.js
          viewer-engine.d.ts
          three-mf.js
        assets/                  # mallas JSON originales y marco.png
    shared/
      types.ts
      components/                # Header, Nav, Footer, Button, Fieldset, CopyButton
      services/                  # storage, format, download
      styles/                    # base.css y appearance.css
  public/                        # archivos 3MF de referencia descargables
  tests/
    unit/                        # funciones/contratos aislados
    integration/                 # componentes y servicios conectados, jsdom
    e2e/                         # Playwright: navegador real
    helpers/                     # verificador de ZIP almacenado
    browser-smoke.mjs            # prueba histórica CDP, opcional
  vitest.config.ts
  playwright.config.ts
  tsconfig.json
  tsconfig.tests.json
  vite.config.ts
  package.json
  package-lock.json
  README.md
  ARCHITECTURE.MD
  CONTRIBUTING.md
```

### 2.1 Dirección de dependencias

```text
main.tsx -> App.tsx -> Feature raíz -> Componentes -> Servicios
                 |          |              |          |
                 +----------+--------------+----------+-> shared
                                       servicios de modelos -> assets
                                      geometry-engine -> three-mf / Three.js
                                      viewer-engine   -> Three.js
```

- App compone las features, las demás capas no importan App.
- Los componentes deben delegar reglas de negocio y serialización a servicios.
- Los servicios de negocio no deben depender de componentes React ni de IDs HTML.
- shared no importa ninguna feature. Solo se mueven allí piezas genuinamente genéricas.
- Entre features se intercambian contratos y valores tipados; no se importa la UI interna de otra feature. Hoy InvoiceFeature recibe Piece y PriceResult de calculator/types.ts por props de App.
- Los tipos y el registro de modelos están en TypeScript. Los dos motores JS conservan contratos .d.ts; checkJs está desactivado por decisión de migración, no porque estén completamente tipados. Al modificarlos, mantener el contrato y cubrir regresiones.

## 3. Flujos de datos

### Navegación

App lee location.hash (#modelos, #calculadora, #factura) y escucha hashchange. Las rutas de editor usan ?m=<id> validado con isModelId. ModelCard navega mediante location.href y EditorHeader vuelve a location.pathname. No se utiliza React Router. La navegación a otro editor recarga la página; la navegación entre pestañas de la portada mantiene los componentes ya montados. La feature de modelos se importa mediante React.lazy/Suspense y no se monta al entrar directamente en la calculadora o la factura hasta visitar el catálogo.

### Calculadora y facturas

```text
ProfileEditor / PieceEditor
  -> cambios de props -> estado de App
  -> calculate(profile, piece) -> PriceResult
  -> PriceBreakdown (precio, desglose, copia)
  -> InvoiceFeature (línea automática con sinIva y uds)
  -> totals(líneas, IVA de factura) -> InvoiceDocument
```

calculate es pura: material, electricidad, desgaste, trabajo y extras; añade fallos, luego beneficio, después IVA opcional del 21 %. No redondear prematuramente. La factura mantiene su propio porcentaje IVA y utiliza el precio de unidad antes de IVA para evitar duplicarlo. Editar manualmente una línea desactiva su actualización automática. Los datos de cabecera persisten; las líneas y la fecha no persisten en el diseño actual.

### Catálogo, editor y exportación

```text
registry.ts + catálogo persistido -> createModel / loadModels
  -> ModelsFeature (modelos, impresora, persistencia)
  -> ModelEditor -> ModelSettings / ModelParameters -> patch tipado
  -> createRuntime(bed) -> geometry.preview(config) -> MeshPart[]
  -> Viewer3D -> viewer.show(host, parts) -> Three.js / fallback CSS

DownloadControls -> geometry.export3mf(config)
  -> meshXML / zipMulti -> Uint8Array
  -> compatible3mf -> metadatos de filamentos y perfil A2L
  -> download3mf -> descarga local del navegador
```

registry.ts centraliza IDs, nombres, descripciones, etiquetas, parámetros, valores por defecto, controles UI e impresoras. El catálogo genera miniaturas por defecto y el runtime mantiene una caché por modelo/impresora. La geometría está aislada por dimensiones de cama. Viewer3D utiliza refs y eventos; Three.js administra escena, cámara, materiales y recursos WebGL. Un debounce de 150 ms y una bandera de cancelación descartan resultados obsoletos. El desmontaje elimina observadores, eventos, frames y recursos gráficos. El modo sin WebGL dibuja capas CSS. Mantener el modo Mover separado de la rotación, también a zoom máximo y con gestos táctiles.

Las coordenadas 3MF se expresan en mm, z es la altura; el visor transforma a (x,z,-y). El 3MF contiene un ZIP con [Content_Types].xml, _rels/.rels y 3D/3dmodel.model. Se mantienen materiales/colores, índices, objetos y componentes. La descarga personalizada añade Metadata/model_settings.config y Metadata/project_settings.config mediante compatible3mf (services/creality-3mf.ts). Conserva materiales y mallas, asigna un filamento por color, utiliza el perfil Bambu Lab A2L de 0,4 mm con PLA Basic y capa de 0,20 mm, y centra la geometría en su cama. Se mantiene una sola descarga para Bambu Studio y Creality Print. Revisar la impresora y los parámetros en el laminador antes de imprimir. Las mallas de referencia JSON conservan la forma original de matrícula y Vicky; public/llavero-vicky.3mf conserva el archivo original. La referencia de matrícula no está en el repositorio: no recrear ni recuperar ese archivo automáticamente. Las fuentes Original 3MF usan Rubik o Pacifico cuando se edita el texto. FontPicker muestra la vista previa de todas las tipografías antes de seleccionarlas; DOWNLOAD_TITLES centraliza las etiquetas abreviadas de los archivos y fileName añade el primer nombre y la cantidad restante.

## 4. Persistencia y compatibilidad

| Clave localStorage | Contenido | Propietario |
| --- | --- | --- |
| t3d-modelos3 | Configuración de modelos | models/catalog.ts |
| t3d-adorno | Configuración antigua del disco, solo lectura de migración | models/catalog.ts |
| t3d-impresora | Índice de impresora como texto numérico | models/catalog.ts |
| t3d-perfiles | Perfiles de cálculo por nombre | calculator/profiles.ts |
| t3d-factura | Emisor, cliente, número e IVA | InvoiceFeature / storage.ts |

Los servicios load/save toleran errores del navegador. La matrícula requiere versionMatricula=2 para conservar configuraciones de ese esquema; si no coincide se restaura el valor por defecto. Los perfiles importados se normalizan y validan; por ejemplo, 0.30 puede pasar a 0.3. Al migrar un esquema, conservar su clave o añadir una migración explícita, cubrir datos válidos, antiguos, corruptos y desconocidos. No guardar secretos en localStorage ni introducir HTML arbitrario en la interfaz.

## 5. Pirámide de pruebas

```text
                    /\
                   /E2E\            Playwright + Chromium
                  /______\           flujos reales, build, archivos 3MF
                 /Integr. \         Vitest + RTL + jsdom
                /__________\        componentes, estado, almacenamiento
               / Unitarias  \       Vitest / Node
              /______________\      cálculos, validación, registro y ZIP
```

Principio: comprobar cada comportamiento en el nivel más bajo que pueda demostrarlo de forma fiable. Las unitarias son numerosas y rápidas. La integración usa UI y servicios reales donde es posible. E2E cubre recorridos críticos que requieren navegador y renderizado real. No fijar una proporción por obligación; priorizar cobertura de riesgos y evitar duplicar cada caso en los tres niveles.

| Nivel | Herramientas y entorno | Casos | Comando |
| --- | --- | --- | --- |
| Unitario | Vitest, Node | Fórmulas, IVA, numeración, nombres, parámetros, perfiles, formato, CRC y XML | npm run test:unit |
| Integración | Vitest, RTL, user-event, jsdom | Calculadora→factura, perfiles, almacenamiento, formulario de modelo y frontera de descarga | npm run test:integration |
| E2E | Playwright, Chromium real en headless | Filtros, navegación, perfiles, factura, seis exportaciones, país, nombre, persistencia, pan y fallback | npm run test:e2e |

El límite del DOM simulado es deliberado: jsdom no certifica Canvas, fuentes, WebGL ni el comportamiento de descarga del navegador. En integración se simulan las fronteras de exportación y descarga, no las fórmulas. Playwright ejecuta Vite preview sobre dist/ en 127.0.0.1:4173; el puerto es estricto y no reutiliza un servidor ajeno. Cada test recibe un contexto aislado. Las fuentes remotas se bloquean en las pruebas para reproducibilidad; se comprueba la fuente de reserva. Los escenarios E2E validan CRC32, directorio ZIP, XML, coordenadas finitas, índices de vértices, referencias de objetos y colores. El test de referencia verifica SHA-256 del 3MF Vicky. No equivale a certificar que una malla sea manifold o imprimible ni a probar Bambu Studio. La simulación sin WebGL tiene proyecto propio. Se ejecuta con un worker para evitar competir por memoria/GPU.

## 6. Ejecución y calidad

```sh
npm ci --ignore-scripts
npm run test:e2e:install
npm run typecheck
npm run typecheck:tests
npm test
npm run test:coverage
npm run test:e2e
npm run test:all
```

npm test ejecuta unitarias e integración; test:all añade comprobación de tipos y E2E (que compila dist antes de probar). El informe de cobertura V8 se genera en coverage/index.html y coverage/coverage-summary.json. Cubre unitarias e integración, no suma la ejecución de Playwright. Incluye los motores JS aunque no se ejecuten en jsdom: por ello no se interpreta la cifra global como cobertura funcional total. No se ha impuesto un umbral global inicial que oculte esta deuda; los módulos nuevos deben cubrir ramas relevantes y mantener o mejorar su cobertura. El informe de Playwright está en playwright-report/index.html, con trazas y capturas si falla. Los informes, node_modules y dist no se versionan.

La prueba histórica tests/browser-smoke.mjs se conserva como diagnóstico opcional, no es un cuarto nivel de la pirámide. Los nuevos flujos se escriben en Playwright.

## 7. Build, despliegue y riesgos

- Vite produce dist/ con base relativa, útil también para un subdirectorio. Usar npm run dev durante desarrollo; no abrir index.html con file://.
- Un despliegue estático debe compilar y publicar dist/, no la raíz fuente. No se ha cambiado el alojamiento remoto.
- Se conserva Three r128 por compatibilidad de color, cámara y materiales. Su actualización debe realizarse en un cambio independiente (outputEncoding/outputColorSpace, cambios de iluminación, WebGL, perfiles y comparación visual).
- El bundle diferido de modelos es grande. Medir antes de optimizar y evitar importarlo desde shared.
- Las fuentes remotas, distintos controladores gráficos, navegadores y laminadores requieren pruebas complementarias. La suite predeterminada comprueba Chromium, no Firefox ni Safari ni un móvil físico.
- npm ci, versiones exactas y .npmrc ignore-scripts=true reducen riesgos de instalación; ejecutar npm audit al actualizar. La ausencia de alertas no demuestra seguridad absoluta.
- Nunca publicar automáticamente: únicamente actualizar GitHub bajo instrucción explícita o palabra PUSH. La fuente de publicación es PaginaWeb, sin recuperar archivos de otras ubicaciones.

## 8. Resultado de la primera ejecucion

La suite completa contiene 77 casos: 52 unitarios, 14 de integracion y 11 E2E. Todos pasaron en Node 24.18.0, Windows y Chromium de Playwright, incluyendo el proyecto sin WebGL. TypeScript de aplicacion y pruebas y build pasaron.

Cobertura V8 (unitarias + integracion, excluye la ejecucion E2E): 14,53 % de sentencias, 15,14 % de ramas, 25,84 % de funciones y 17,20 % de lineas. pricing.ts, invoice.ts y three-mf.js alcanzan 100 % de lineas; catalog.ts y profiles.ts tambien alcanzan 100 % de lineas en esta ejecucion. Los motores 3D de gran tamano no son ejecutados por jsdom. Para aumentar la cobertura de forma util, extraer algoritmos puros, tipar sus contratos y probar casos limite; no excluir el motor del informe solo para mejorar el porcentaje. El informe es una linea base, no una garantia de ausencia de defectos.

## 9. Modelo de código QR personalizable

El identificador estable es `qrcode`, categoría Utilidades, con etiquetas QR, Multicolor y Relieve. El archivo proporcionado de MakerWorld (autor indicado Mike33D, Standard Digital File License) sirve como referencia dimensional: 62 x 62 x 2,4 mm, base de 1,6 mm y relieve de 0,8 mm. No se incorpora su fichero ni su malla al repositorio; el modelo se genera de forma independiente, con cuatro módulos de margen y colores blanco/negro por defecto.

- `types.ts` y `registry.ts`: contrato de contenido, tamaño, corrección L/M/Q/H, base, relieve y colores.
- `components/QrSettings.tsx`: formulario lateral específico, sin controles de tipografía.
- `services/qr.ts`: servicio sin DOM, `qrcode@1.5.4` (MIT) para codificar UTF-8 y generar placa y módulos; geometría de rectángulos exactos con microchaflán exclusivamente en contactos diagonales. No suavizar estos bordes como texto. Exporta dos piezas mediante el serializador 3MF común. El motor lo invoca explícitamente en vista previa y exportación; el fallback CSS utiliza la misma matriz.
- Valida contenido no vacío y hasta 500 bytes UTF-8, tamaño de módulo mínimo de 0,8 mm al exportar y volumen de impresora. El contenido se guarda en localStorage, no se envía a servicios externos; no introducir datos privados. El archivo de salida no guarda el texto como metadata, pero el QR sí codifica ese texto.
- `@types/qrcode@1.5.6` y `jsqr@1.4.0` son dependencias de desarrollo. Las pruebas unitarias rasterizan las caras superiores de las mallas reales y decodifican con jsQR; comprueban orientación y aristas cerradas, ZIP y límites. Integración y Playwright cubren menú, persistencia, descarga y fallback. No sustituye una prueba de lectura de la pieza física.

### Soporte modular para mandos

`stand-figures.ts` define regiones de color anidadas y nombres del selector visual. `stand.ts` conserva la geometría de referencia y genera insertos enrasados, de malla cerrada, sin superposición volumétrica: los huecos de la región padre coinciden con el contorno de sus hijas. El fondo continuo mantiene el encaje triangular original. El visor muestra la cara decorativa hacia arriba; la exportación la orienta hacia la cama y mantiene soporte y figura separados. `StandSettings.tsx` dibuja el SVG desde los mismos contornos (Spider-Man se proyecta desde su malla real), muestra un selector por color y guarda las paletas individuales en `figureColors`. También ofrece tamaño y grosor en las figuras nuevas. El exportador común `compatible3mf` asigna filamentos y perfil A2L. La malla de referencia se extrajo del 3MF proporcionado y se incluye en `public/stand-reference.json` con la autorización de su propietario, confirmada por el usuario. Se carga automáticamente en desarrollo y producción, sin importación manual. Se mantiene la atribución Fatto3D indicada en el archivo original. Las pruebas unitarias validan mallas cerradas, volumen total, encaje fijo y contención de insertos en las escalas permitidas; el encaje físico no está validado con una impresión real.

### Plantilla Llavero Bubble

La plantilla usa la tipografía local Bagel Fat One, una base de silueta, anilla integrada y altura de relieve progresiva calculada desde la distancia al contorno. El servicio bubble.ts genera superficies cerradas con una malla indexada para la vista previa; el exportador multicolor utiliza la misma geometría. El 3MF original queda disponible como referencia en public/models/maria.3mf.
