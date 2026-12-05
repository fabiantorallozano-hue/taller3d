# Taller 3D

Aplicación web estática de personalización de modelos 3D, cálculo de precios y facturas. Funciona en el navegador; no necesita servidor de datos ni API propia.

## Desarrollo

Requisitos del proyecto: Node.js 22.12+ (rama 22), 24+ (rama 24) o 26+. Se ha utilizado Node 24.18.0 y npm 11.16.0. pnpm no es necesario.

```sh
npm ci --ignore-scripts
npm run dev
npm run typecheck
npm test
npm run build
npm run preview
```

En Windows PowerShell, usa `npm.cmd` si la política de ejecución bloquea `npm.ps1`. No abras el HTML directamente con `file://`: Vite sirve los módulos durante el desarrollo. El build genera `dist/`, que se puede servir como sitio estático. Para publicar en Vercel, selecciona Vite, comando `npm run build` y salida `dist`. Si utilizas GitHub Pages, configura un flujo de compilación y publicación del contenido de `dist` (no el HTML fuente en la raíz). La configuración `base: './'` permite desplegar bajo un subdirectorio. No se ha modificado la configuración remota de alojamiento.

## Pruebas

La piramide de pruebas tiene tres niveles: Vitest (unitarias), Vitest + Testing Library + jsdom (integracion) y Playwright (E2E sobre el build real).

```sh
npm run test:unit
npm run test:integration
npm run test:coverage
npm run test:e2e:install
npm run test:e2e
npm run test:all
```

npm test ejecuta los dos niveles rapidos; test:all incluye el tipado de pruebas, build y E2E. Chromium se instala explicitamente con test:e2e:install. Para abrir el informe de cobertura: coverage/index.html. Informe E2E: playwright-report/index.html. npm run test:e2e:ui permite inspeccionar y ejecutar escenarios de Playwright. La prueba CDP historica sigue disponible en test:browser y test:browser:fallback (Chrome instalado); no es la suite E2E principal.

Consulta [ARCHITECTURE.MD](ARCHITECTURE.MD) para conocer contratos, flujos y decisiones y [CONTRIBUTING.md](CONTRIBUTING.md) para implementar nuevas funcionalidades.

## Arquitectura

```
src/
  App.tsx                     # navegación, estado compartido precio/factura
  main.tsx                    # entrada React
  features/
    models/
      ModelsFeature.tsx        # raíz: catálogo/editor, impresora, persistencia
      types.ts                 # contratos de modelos, parámetros, mallas
      components/              # catálogo, tarjetas, visor, configuración y descargas
      services/                # catálogo, fuentes, generación, visor, 3MF
      assets/                  # mallas de referencia e imagen del adorno
    calculator/
      CalculatorFeature.tsx
      types.ts
      components/              # perfiles, pieza, desglose
      services/                # fórmulas puras y perfiles
    invoice/
      InvoiceFeature.tsx
      types.ts
      components/              # edición de líneas y documento
      services/                # totales y numeración
  shared/
    components/                # Header, Nav, Footer, Button, Fieldset, CopyButton
    services/                  # persistencia, formato, descarga
    styles/                    # base y apariencia común
public/                        # archivos 3MF de referencia descargables
tests/                         # cálculo, factura y prueba en navegador
```

Los componentes React son dueños del DOM y del estado de formularios. El visor usa un ref y un motor imperativo con ciclo de vida explícito; la geometría y los cálculos no dependen de IDs de la interfaz. El módulo pesado de modelos se carga bajo demanda. Los estilos CSS se conservan para reducir regresiones visuales.

## Compatibilidad y decisiones de migración

| Paquete | Versión fijada | Motivo / compatibilidad |
| --- | --- | --- |
| react / react-dom | 19.3.1 | Mismo nivel de versión y peer compatible. |
| @types/react / @types/react-dom | 19.3.3 / 19.3.0 | Tipos para React 19. |
| TypeScript | 5.9.3 | Compilador estable, modo strict para TS/TSX; moduleResolution Bundler. |
| Vite | 8.4.1 | Motor de build y servidor local, compatible con Node 24. |
| @vitejs/plugin-react | 6.3.1 | Peer Vite ^8; React Fast Refresh, sin React Compiler adicional. |
| Three.js | 0.128.0 | Misma versión del HTML de origen; conserva outputEncoding, materiales y comportamiento de las mallas. |

El instalador npm mantiene package-lock.json con integridad y versiones transitivas resueltas. `npm ci --ignore-scripts` evita ejecutar scripts de instalación de dependencias. Ejecuta `npm audit` al actualizar; una auditoría sin alertas no garantiza ausencia de riesgos. No se usaron flags de peer dependencies forzados. No se instaló pnpm ni se alteró la configuración global de npm.

Se eligió React frente a Solid por la facilidad de migrar las interfaces existentes, el ecosistema y la separación natural de componentes, estado y efectos. Three.js sigue siendo independiente de React; no se necesita react-three-fiber. Se conserva temporalmente el motor geométrico y renderizador en JS con contratos TypeScript declarados; reescribir y actualizar Three simultáneamente aumentaría el riesgo de modificar la geometría. La actualización de Three y el tipado interno de algoritmos deben abordarse con pruebas de regresión específicas.

Se conservan los nombres de las claves de localStorage (`t3d-modelos3`, `t3d-adorno`, `t3d-impresora`, `t3d-perfiles`, `t3d-factura`) y las URLs `?m=...` / `#calculadora` / `#factura`. El 3MF original de matrícula no estaba en el repositorio y no se recupera: el editor conserva su generación paramétrica y el botón de referencia se oculta. Los 3MF personalizados siguen siendo geometría y colores, no perfiles de laminado. Las fuentes Google son una dependencia de red ya existente; si no están disponibles se utiliza una fuente de reserva. No se requiere backend.

Las copias de seguridad de migración quedan en .vscode, fuera del repositorio. El directorio node_modules y dist no se versionan. El despliegue no se ha ejecutado.

## Verificación de la migración

- Instalación reproducible con npm ci y auditoría sin vulnerabilidades detectadas.
- TypeScript estricto y build de producción correctos; las pruebas originales quedaron ampliadas por la nueva suite de tres niveles.
- Prueba en Chrome de los seis editores, descargas 3MF, filtros, perfil de impresión, factura, letras con tildes y ñ, código de país, restauración y desplazamiento a zoom máximo; también se comprobó el modo CSS sin WebGL.
- El build advierte que el chunk de modelos supera 500 kB sin comprimir; incluye Three.js y las mallas. Se carga solo al visitar el catálogo o editor. Los archivos 3MF se comprobaron en cuanto a estructura ZIP/XML, no se laminan ni imprimen automáticamente.


### Referencias de compatibilidad

- Vite: https://vite.dev/guide/ (requisitos Node y build).
- npm: https://docs.npmjs.com/cli/commands/npm-ci/ (instalación reproducible).
- Three.js: https://github.com/mrdoob/three.js/wiki/Migration-Guide (r151 a r152 cambia outputEncoding por outputColorSpace y la gestión de color; se mantiene r128 deliberadamente).


### Código QR personalizable

Nuevo modelo en Utilidades: placa de 62 x 62 x 2,4 mm por defecto, enlace o texto UTF-8, corrección de errores, medidas y dos colores. Generación local, sin peticiones a un servicio QR. Consulta la sección 9 de ARCHITECTURE.MD.
