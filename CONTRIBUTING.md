# Guía para futuras implementaciones

Lee [ARCHITECTURE.MD](ARCHITECTURE.MD) antes de modificar Taller 3D. La finalidad es añadir funcionalidad sin volver a concentrar estado, interfaz, cálculos y exportación en un único archivo.

## 1. Preparar el entorno

1. Abrir PaginaWeb en VS Code y comprobar git status; no sobrescribir modificaciones ajenas.
2. Instalar dependencias del lockfile con npm ci --ignore-scripts. Si necesitas ejecutar E2E por primera vez, npm run test:e2e:install. No instalar pnpm sin autorización; no es necesario en el stack actual.
3. Ejecutar npm run dev. Antes de empezar, npm test para conocer el estado inicial.
4. Definir criterios verificables: entradas, resultado, errores, persistencia, accesibilidad y, si aplica, exportación 3MF.

## 2. Elegir la ubicación

| Cambio | Lugar |
| --- | --- |
| Nuevo cálculo | features/calculator/services/pricing.ts o un servicio específico |
| Nuevo campo/perfil | calculator/types.ts, services/profiles.ts, componente correspondiente |
| Cambio de factura | features/invoice/types.ts, services/invoice.ts, componentes |
| Nuevo modelo/parametrización | features/models/types.ts, services/registry.ts, motor geométrico y assets |
| Control de cámara | models/components/Viewer3D.tsx y services/viewer-engine.js |
| Componente reutilizable | shared/components/ |
| Función de formato/almacenamiento común | shared/services/ |
| Funcionalidad nueva e independiente | src/features/<feature>/ |

Para una feature nueva crea esta estructura mínima:

```text
src/features/<feature>/
  <Feature>Feature.tsx
  types.ts
  components/
  services/
  <feature>.css
  assets/          # solo si hay recursos
```

No crear directorios vacíos ni abstraer por anticipado. La raíz orquesta estado y servicios; componentes pequeños reciben props y callbacks; servicios implementan reglas reutilizables. Integra la feature en App, añade el contrato Tab y Nav solo si requiere una pestaña nueva. No introduzcas Redux o un router sin una necesidad concreta y análisis de coste.

## 3. Implementar por capas

1. Definir tipos y restricciones en types.ts. No usar any para eludir errores; validar entradas externas antes de convertirlas a un contrato. Para cambios persistentes, diseñar la migración.
2. Crear primero un servicio puro (entrada -> resultado) siempre que sea posible. Escribir pruebas unitarias del caso normal, límites, errores y datos antiguos.
3. Crear componentes controlados, con etiquetas asociadas a los campos, semántica HTML y estados de carga/error claros. Usar Button, Fieldset, CopyButton y utilidades existentes.
4. Conectar en el componente raíz. Mantener el estado tan local como sea posible; subirlo a App solo si debe compartirse entre features. Derivar cálculos en vez de guardar copias desincronizadas.
5. Gestionar efectos con limpieza; evitar peticiones, listeners u observadores durante el render. No modificar el DOM que React administra, salvo dentro del host de motores imperativos.
6. Escribir integración de componentes con los servicios reales. Simular únicamente fronteras no disponibles (WebGL, descarga, navegador).
7. Escribir E2E de los flujos críticos y comprobar la página compilada. Actualizar los documentos si cambian contratos, rutas, dependencias o persistencia.

## 4. Ejemplo: añadir un modelo 3D

- Asignar un identificador estable, por ejemplo 'llavero-estrella'. Añadirlo a modelIds en models/types.ts y revisar ModelId, ParamKey y ModelConfig. En registry.ts actualizar ALL, KT (si corresponde al generador por capas), NOMBRES, DESC, TAGS, DEF, PARAMS y UI. Mantener el mismo orden del registro y los tipos. No reutilizar IDs de modelos eliminados.
- Si el modelo lleva una referencia, conservar el 3MF enviado dentro de public/ y las mallas necesarias dentro de models/assets/. Verificar unidades, dimensiones, color por pieza, agujero, base y relieve. No buscar ni recuperar archivos fuera de PaginaWeb al publicar.
- Implementar la geometría dentro de services (hoy geometry-engine.js). Extraer un generador dedicado si crece. Conectar explícitamente la rama adecuada de piezasK/generarK o el generador que corresponda; no caer accidentalmente en la rama de bola. Conservar diseño original con parámetros por defecto cuando corresponda.
- Registrar valores por defecto y límites físicos en mm. Actualizar el contrato GeometryEngine si cambian sus datos. Generar vista previa y 3MF desde las mismas partes geométricas. No duplicar geometría dentro de un componente React.
- Comprobar texto con tildes/ñ, selección de fuentes, múltiples nombres, cambios de color, tamaños extremos, cama de impresora, agujero y restauración. Mantener el botón de referencia solo cuando exista el archivo.
- Actualizar los tests parametrizados de catálogo (número de modelos, IDs y filtros) y E2E de modelos; añadir comprobaciones específicas de dimensiones y contenido 3MF. No modificar expectativas simplemente para hacer pasar una regresión.
- Abrir un 3MF personalizado en el laminador y revisar piezas, colores, primera capa y soportes. ZIP/XML válidos no garantizan la impresión.

## 5. Convenciones de pruebas

Unitarias: tests/unit/<servicio>.test.ts. Vitest en Node. Casos deterministas, sin DOM ni red; usar toBeCloseTo para decimales. Ejemplo:

```ts
import {it, expect} from 'vitest';
import {calculate, defaultProfile, defaultPiece} from '../../src/features/calculator/services/pricing';

it('no añade IVA cuando está desactivado', () => {
  const r = calculate({...defaultProfile, iva: false}, defaultPiece);
  expect(r.iva).toBe(0);
  expect(r.unidad).toBe(r.sinIva);
});
```

Integración: tests/integration/<feature>.test.tsx (o .test.ts), encabezado // @vitest-environment jsdom. Usar render, screen, within, userEvent y cleanup. Limpiar localStorage y restablecer mocks entre casos. Comprobar resultados observables; no depender de estados internos de React. Usar fireEvent solo cuando convenga simular valores directos.

E2E: tests/e2e/<flujo>.spec.ts. Importar test/expect de ./fixtures (bloqueo de fuentes externas y detección de errores no capturados). Usar getByRole/getByLabel, expect con autoespera y contextos independientes. Evitar waitForTimeout, orden entre tests, servicios externos y depender de un usuario previo. Para 3MF reutilizar openEditor, waitPreview y downloadModel. Cuando sea indispensable comprobar una regresión de cámara, leer su estado interno documentado como excepción. No afirmar que una captura verifica colores si no se hace comparación visual.

```ts
import {test, expect, openEditor} from './fixtures';

test('la matrícula abre con las medidas originales', async ({page}) => {
  await openEditor(page, 'matricula');
  await expect(page.locator('#v-measure')).toContainText('88');
});
```

Un fallo de pruebas es información: distinguir una expectativa equivocada de un bug real; reproducir primero y corregir la causa. Mantener retries=0 por defecto para no ocultar flakiness. Revisar la traza de Playwright si falla.

## 6. Comandos de desarrollo

| Comando | Propósito |
| --- | --- |
| npm run dev | Servidor de desarrollo |
| npm run typecheck | Tipado de aplicación |
| npm run typecheck:tests | Tipado de pruebas y configuraciones |
| npm run test:unit | Unitarias |
| npm run test:integration | Integración |
| npm test | Ambos niveles rápidos |
| npm run test:coverage | Cobertura V8 (HTML y JSON) |
| npm run test:e2e:install | Instalar Chromium de Playwright |
| npm run test:e2e | Build y pruebas E2E |
| npm run test:e2e:ui | Build e interfaz gráfica de Playwright |
| npm run test:all | Tipado, unitarias, integración, build y E2E |
| npm run build | Compilar a dist/ |
| npm audit | Revisar alertas de dependencias |

En PowerShell usa npm.cmd si npm.ps1 está bloqueado. Si cambias la configuración de Playwright, conservar el puerto estricto y el build previo. No usar un sitio publicado como entorno E2E por defecto.

## 7. Definition of Done

- [ ] Criterios de aceptación definidos y verificados.
- [ ] Tipos estrictos y responsabilidades respetadas; sin dependencias cíclicas nuevas.
- [ ] Unitarias e integración relevantes, sin pruebas omitidas o exclusivas.
- [ ] E2E para flujos críticos y regresiones del visor/exportación.
- [ ] npm run test:all correcto; revisar cobertura y npm audit cuando cambien dependencias.
- [ ] Comprobación manual de responsive, teclado y colores; laminado si se modifica una malla.
- [ ] Persistencia retrocompatible o migrada explícitamente.
- [ ] README/ARCHITECTURE.MD y guía actualizados si procede.
- [ ] git status y diff revisados: no incluir dist/, node_modules/, informes, copias de seguridad ni secretos.
- [ ] Cambios guardados en PaginaWeb. No hacer commit/publicación sin la instrucción acordada. Cuando se solicite PUSH, utilizar solo los archivos de PaginaWeb y verificar la rama remota.

Si una comprobación no se puede ejecutar, indicar qué falta y por qué; no marcarla como superada.
