# Animaciones del encantador

## Aura de las seis rarezas

`EncantadorRarityAura` es el aura usada actualmente por `Encantador`. Envuelve
la representación del equipo con halo y partículas: gris, verde, azul, ámbar,
rojo y turquesa, aumentando la intensidad y los detalles en cada rareza.
Recibe `item.rarity`; si está ausente no aplica ningún efecto. Comparte el
movimiento del contenedor de levitación y conserva las interacciones del ítem.

Ver [API, ejemplo y progresión visual](./item-rarity-aura/README.md).

## Revelado de filas de bonus

`EncantadorBonusReveal` reproduce el efecto aprobado sobre el contenido completo
de una fila: una esfera luminosa recorre de izquierda a derecha y descubre a su
paso el tier, el nombre y el valor, con partículas que se apagan en la estela.
El recorrido dura aproximadamente 803 ms (`1900 / (1.4 * 1.3 * 1.3)`): un 30 % más
rápido que la versión anterior de 1044 ms. El apagado final dura 430 ms.
El texto queda visible.

```tsx
import { EncantadorBonusReveal } from "./shared/animations";

<EncantadorBonusReveal
    key={`${attemptId}-${rowIndex}`}
    tier={bonus.category.type === "generic" ? bonus.category.tier : undefined}
    onComplete={finishVisual}
>
    <span>T3</span>
    <span>Fuerza contra monstruos +12 %</span>
</EncantadorBonusReveal>
```

| Tier | Color Tailwind | Partículas por recorrido | Intensidad |
| --- | --- | --- | --- |
| 1 | `text-green-300` | 22 | Esfera pequeña y halo suave. |
| 2 | `text-blue-300` | 48 | Mayor núcleo y estela. |
| 3 | `text-amber-300` | 92 | Halo intenso y más destellos. |
| 4 | `text-red-300` | 160 | Mayor núcleo, halo y densidad de brillos. |

Los colores usan los valores OKLCH de Tailwind 4. En el encantador todas las filas mantienen 24 px de
alto, con o sin bonus y durante todo el revelado. Su capa animada se posiciona
de forma absoluta dentro de la fila para no modificar la distribución.

El tamaño del halo se adapta a la altura de la fila. Los bonus 6/7 no tienen tier en el contrato: omitir
`tier` usa un efecto blanco de intensidad moderada, sin asignarles un tier.
El efecto no cambia los colores existentes del texto del bonus.

| Propiedad | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `children` | `ReactNode` | Obligatorio | Todo el contenido que se descubre junto, incluido el tier. |
| `tier` | `BonusTierLv` | `undefined` | Configura color e intensidad; ausente usa blanco. |
| `paused` | `boolean` | `false` | Congela y reanuda el recorrido. |
| `onComplete` | `() => void` | — | Final del apagado, o revelado inmediato si no se puede animar. |
| `className` | `string` | `""` | Clases del contenedor. |
| `style` | `CSSProperties` | — | Estilos del contenedor. |

Se reproduce una vez al montar; usar una nueva `key` para otro resultado.
Ocultar la pestaña suspende el reloj. El canvas se adapta al tamaño y DPR
(máximo 2). Limpia observadores y frames al desmontarse. Con movimiento
reducido o sin canvas 2D revela el contenido y completa inmediatamente.
Las filas fuera del área de scroll completan su reloj igualmente, para no
dejar bloqueada la interacción esperando un elemento que no sea visible.

### Integración con las acciones reales

Los hooks `useAddEnchantBonus` y `useChangeEnchantBonus` crean un evento visual
solo tras una respuesta exitosa del servidor. La sesión aplica el resultado
autoritativo inmediatamente; el efecto controla únicamente su presentación.

- Añadir: anima solo los índices nuevos, incluido el quinto bonus y las nuevas
  filas 6/7. Si una adición incorpora dos bonus, revela ambos.
- Cambiar: anima todas las filas del grupo reemplazado simultáneamente, incluso
  si el sorteo repite exactamente los valores anteriores.
- Fallos y errores: no crean un evento de revelado.

Mientras se revela, `isPending` mantiene bloqueadas las demás acciones del
taller. La última fila completa el evento y libera la interacción. Cada intento
tiene un identificador nuevo; el evento se retira al finalizar, de modo que
volver a una sección no reproduce resultados anteriores.

El selector puro de índices vive en
`src/features/encantador/utils/enchant-bonus-reveal.ts`. Sus pruebas se ejecutan
con Node 22.18 o posterior, con soporte de TypeScript sin transformación:

```sh
node --test src/features/encantador/utils/enchant-bonus-reveal.test.mjs
```

## Canalización del material y del botón

`EncantadorChanneling` coordina el brillo pulsante del material y el barrido
dorado sobre el botón del diseño «Sello arcano». Se controla con `active`:
la etiqueta `Canalizando…` y el bloqueo de la acción pertenecen al consumidor.

```tsx
import { EncantadorChanneling } from "./shared/animations";

<EncantadorChanneling active={isChanneling}>
    <div data-channeling="material">
        <img src={material.img} alt={material.name} />
    </div>
    <span data-channeling="connector" aria-hidden="true">✧</span>
    <button data-channeling="button" disabled={isChanneling}>
        {isChanneling ? "Canalizando…" : "Añadir bonus"}
    </button>
</EncantadorChanneling>
```

| Propiedad | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `active` | `boolean` | Obligatorio | Activa ambos efectos y el brillo del conector. |
| `children` | `ReactNode` | Obligatorio | Contenido que incluye los elementos marcados. |
| `paused` | `boolean` | `false` | Congela los efectos en su fase actual. |
| `className` | `string` | `""` | Clases del contenedor. |
| `style` | `CSSProperties` | — | Estilos del contenedor. |

Los ciclos duran 1250 ms y se repiten mientras `active` sea verdadero. El
material alcanza un brillo de 1,5 con halo verde suave al 45 % del ciclo;
el botón recibe un barrido dorado de izquierda a derecha. La capa del barrido
no intercepta clics. `data-channeling="material"` se coloca únicamente sobre
la imagen o su contenedor visual, para no iluminar nombre, cantidad o tooltip.
El botón debe reservar su pseudoelemento `::after` para el barrido.

No ejecuta operaciones, no consume ítems y no calcula resultados. Usa CSS,
sin temporizadores ni dependencias adicionales. Al desactivar o desmontar
el componente, se retiran los efectos. Con movimiento reducido muestra
un brillo leve estático en el material y oculta el barrido.

## Aura de rareza Común

`EncantadorItemAura` conserva la primera propuesta gris, disponible como efecto
independiente. El encantador usa ahora `EncantadorRarityAura` para las seis rarezas.
El componente anterior reproduce un aura gris tenue
de forma ovalada alrededor del equipo, con halo difuso, filamentos suaves y
nueve motas ascendentes. Tiene fondo transparente y no incluye el ítem.

```tsx
import { EncantadorItemAura, EncantadorItemLevitation } from "./shared/animations";
import type { EquipType } from "netim2-shared";

// Equipo seleccionado recibido del backend; rarity es opcional.
declare const item: EquipType;

<div style={{ width: 48, height: 112 }}>
    <EncantadorItemLevitation>
        <EncantadorItemAura rarity={item.rarity} />
        <img
            src="/items/100.png"
            alt="Arma sobre el pedestal"
            className="block h-full w-full object-contain"
        />
    </EncantadorItemLevitation>
</div>
```

| Propiedad | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `rarity` | `ItemWeightRarity` | `undefined` | Solo `"Comun"` monta el aura gris. Sin rareza o con otra rareza no se monta el efecto. |
| `paused` | `boolean` | `false` | Congela y reanuda conservando el tiempo transcurrido. |
| `className` | `string` | `""` | Clases del canvas. |
| `style` | `CSSProperties` | — | Estilos del canvas. |

El contenedor debe ser relativo, tener tamaño y aislar sus capas (`isolation:
isolate`), como hace el interior de `EncantadorItemLevitation`. El canvas queda
detrás del contenido, no intercepta clics y se extiende fuera del ítem. Su alto
es el 234 % de la altura del contenido y su proporción es 5:8. Mantener el
desbordamiento visible para no recortar el halo. Al colocarlo dentro de la
levitación, ambos se desplazan juntos.

El renderer está separado en `common-item-aura-renderer.ts`. El canvas ajusta
su resolución al tamaño visible y al DPR, limitado a 2. Suspende el reloj con
pausa, pestaña oculta o componente fuera de pantalla. Con movimiento reducido
conserva un fotograma estático. Limpia observadores, listeners y el ciclo al
desmontarse. No requiere dependencias adicionales.

`netim2-shared` 0.5.9 incorpora `EquipType.rarity?: ItemWeightRarity`.
El consumidor pasa directamente `item.rarity`, sin calcular rarezas a
partir de `weight` ni asignar una categoría predeterminada. Si `rarity` está
ausente, no se monta el canvas ni sus observadores o ciclo de animación.
El cambio de rareza del mismo equipo se refleja sin volver a seleccionarlo.

## Levitación del equipo

`EncantadorItemLevitation` envuelve el contenido del ítem y lo mueve suavemente
hacia arriba y abajo sobre el pedestal, como en la vista previa aprobada.
El ciclo dura 3400 ms con `ease-in-out`, sin giros ni movimiento horizontal.
El desplazamiento es de ±5 % de la altura del contenido: con un equipo de
112 px de alto, recorre 11,2 px entre ambos extremos.

## Uso

Se exporta junto con sus tipos desde `src/shared/animations/index.ts`.
El consumidor define la posición sobre el pedestal y las dimensiones del ítem.
El componente ocupa el 100 % del ancho y alto disponibles, tiene fondo
transparente y no incluye la imagen, el escenario ni el pedestal.

```tsx
import { EncantadorItemLevitation } from "./shared/animations";

<div style={{ width: 48, height: 112 }}>
    <EncantadorItemLevitation>
        <img
            src="/items/100.png"
            alt="Arma sobre el pedestal"
            className="block h-full w-full object-contain"
            draggable={false}
        />
    </EncantadorItemLevitation>
</div>
```

También puede envolver un botón, un tooltip y `InventoryItemVisual` para
conservar los brillos del equipo y sus interacciones. El elemento que recibe
la transformación es interno; el consumidor puede posicionar el contenedor
externo sin que su `transform` compita con la animación.

## Propiedades

| Propiedad | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `children` | `ReactNode` | Obligatorio | Imagen o contenido interactivo del equipo. |
| `duration` | `number` | `3400` | Milisegundos de una oscilación completa. Debe ser finito y positivo. |
| `amplitude` | `number` | `5` | Desplazamiento en cada dirección como porcentaje de la altura. Admite cero. |
| `paused` | `boolean` | `false` | Congela en la posición actual; al reanudar conserva la fase. |
| `className` | `string` | `""` | Clases del contenedor externo. |
| `style` | `CSSProperties` | — | Estilos del contenedor externo. |

Duraciones inválidas usan 3400 ms; amplitudes negativas o no finitas usan 5 %.
La animación se repite mientras el componente esté montado. Con preferencia
de movimiento reducido, el contenido queda estático en su posición central
y sigue siendo interactivo. No usa canvas, temporizadores ni dependencias
adicionales. Al desmontarse, el navegador elimina la animación CSS.

## Integración

`src/features/encantador/Encantador.tsx` lo utiliza para el equipo seleccionado
del pedestal. Conserva el tamaño calculado por el consumidor, el tooltip,
los efectos propios de `InventoryItemVisual` y el botón para retirar el equipo.
No modifica el inventario ni ejecuta operaciones de encantamiento.
La levitación no añade partículas ni resplandores por sí sola. Se compone con
`EncantadorRarityAura` para mostrar el aura correspondiente a `item.rarity`.
Dejar espacio libre alrededor y evitar `overflow: hidden` en los ancestros
inmediatos del ítem para no cortar los extremos del movimiento.
