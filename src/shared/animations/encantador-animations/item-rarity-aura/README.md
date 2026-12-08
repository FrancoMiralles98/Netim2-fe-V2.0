# Aura del equipo según su rareza

`EncantadorRarityAura` envuelve la representación existente del equipo y dibuja
el aura animada aprobada en la vista previa. No contiene imagen de arma,
escenario, pedestal ni controles de selección. Se exporta junto con sus tipos
desde `src/shared/animations/index.ts`.

## Uso

```tsx
import { EncantadorItemLevitation, EncantadorRarityAura } from "./shared/animations";

<div style={{ width: 48, height: 112 }}>
    <EncantadorItemLevitation>
        <EncantadorRarityAura rarity={item.rarity}>
            <img src={item.img} alt={item.name} className="h-full w-full object-contain" />
        </EncantadorRarityAura>
    </EncantadorItemLevitation>
</div>
```

El consumidor define el tamaño del ítem. El componente ocupa ese ancho y alto,
manteniendo el aura centrada, con fondo transparente y desbordamiento visible.
No intercepta clics. El canvas toma una altura de referencia fija de 112 px,
igual al tamaño máximo de las armas altas del pedestal, y la multiplica por
3,12. Su alto es de 349,44 px y su ancho de 291,2 px (proporción 5:6).
De esta forma mantiene el tamaño de referencia de la lanza aunque se coloque
un arma corta o un accesorio. La imagen conserva su tamaño original.
El aumento del 30 % respecto al diseño inicial se mantiene.
La levitación corresponde al contenedor externo: aura e imagen flotan juntas.

En `Encantador.tsx` se monta dentro del botón del equipo seleccionado,
envolviendo `InventoryItemVisual`. Conserva los efectos propios del objeto,
el tooltip y el botón para retirar el equipo. Sustituye al aura gris anterior
en esta pantalla.

## Progresión visual

| `rarity` | Color | Partículas | Detalles |
| --- | --- | --- | --- |
| `Comun` | `gray-400` | 10 | Halo tenue y dos filamentos suaves. |
| `Magico` | `green-400` | 20 | Resplandor verde y tres hilos ascendentes. |
| `Raro` | `blue-400` | 32 | Mayor intensidad, cuatro filamentos y un arco orbital. |
| `Epico` | `amber-400` | 48 | Espirales ámbar y destellos de mayor tamaño. |
| `Unico` | `red-400` | 66 | Núcleo intenso, arcos eléctricos y chispas. |
| `Ancestral` | `teal-300` | 90 | Hélices, varios arcos y tres estrellas orbitales. |

Los colores se reutilizan de `src/shared/colors/item-rarity-colors.ts`, cuya
propiedad `color` expone el valor OKLCH además de las clases de Tailwind.
`rarity-aura.config.ts` contiene intensidad, extensión y cantidad de partículas.
`rarity-aura-renderer.ts` dibuja filamentos, halo, partículas y estrellas;
el brillo de la silueta se aplica al contenido mediante CSS.

Se conserva la cantidad y el movimiento de todos los efectos. La intensidad
base se multiplica por 1,6 (hasta un máximo de 1), el canvas aumenta la
saturación a 1,35 y el brillo de la silueta tiene mayor opacidad. Solo el aura
recibe este refuerzo de saturación; los colores de la imagen del equipo se
conservan.

## Propiedades

| Propiedad | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `rarity` | `ItemWeightRarity` | `undefined` | Selecciona la apariencia. Ausente muestra solo `children`, sin aura. |
| `children` | `ReactNode` | Obligatorio | Imagen o componente visual del ítem. |
| `paused` | `boolean` | `false` | Congela la animación y reanuda conservando su fase. |
| `referenceHeight` | `number` | `112` | Altura de referencia fija en px CSS. No debe calcularse con el tamaño del ítem. Valores inválidos usan 112. |
| `className` | `string` | `""` | Clases del contenedor cuando existe aura. |
| `style` | `CSSProperties` | — | Estilos del contenedor cuando existe aura. |

Los cambios de `rarity` actualizan color e intensidad conservando el reloj.
No calcula rareza a partir de `weight` ni asigna una rareza por defecto.
Sin rareza no monta canvas, observers ni filtros sobre el contenido.

## Rendimiento y accesibilidad

- Pinta a un máximo de 30 FPS y limita el DPR a 2.
- `ResizeObserver` adapta la resolución al tamaño visible.
- `IntersectionObserver` y la visibilidad de la pestaña suspenden el reloj
  cuando el efecto no está visible. `paused` también lo suspende.
- Con movimiento reducido conserva un fotograma estático; la levitación
  externa también respeta esa preferencia.
- Al desmontar, cancela frames y retira observers y listeners.
- El canvas es decorativo (`aria-hidden`) y no reemplaza el texto alternativo
  ni la accesibilidad del contenido proporcionado.

No requiere dependencias adicionales ni realiza operaciones sobre el equipo.
