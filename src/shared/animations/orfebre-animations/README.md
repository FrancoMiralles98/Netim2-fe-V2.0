# Hilos de energía

## Unión de una piedra con el equipo

`StoneInsertionAnimation` reproduce el intento real de inserción sobre la misma
curva que los hilos. Se monta con la `key` del intento y recibe `slots`,
`slotIndex`, `origin`, `result`, `onComplete` y `onUnavailable`.

- Con `result="pending"`, viaja desde la ranura hasta el centro en 900 ms y
  espera avanzando y retrocediendo. El hilo alterna rojo y dorado.
- Al recibir `success` o `failure`, conserva la oscilación durante otros 900 ms,
  vibra y aumenta progresivamente los destellos.
- El éxito completa el recorrido hacia el ítem y emite un destello dorado.
- El fallo dispersa destellos rojizos en el punto de espera.
- `onComplete` libera la vista previa; `onUnavailable` permite terminar el flujo
  con la respuesta real si el canvas no está disponible.

Durante el intento, el consumidor oculta la piedra pendiente y el hilo estático
correspondiente (`hiddenSlots`). La respuesta HTTP se aplica al personaje aunque
el usuario salga de la pantalla; la vista local conserva una copia hasta el final.
Los slots pendientes se redistribuyen según las ranuras finales del servidor.
Un error HTTP restaura la selección y muestra el modal de error, sin simular rotura.
Respeta reducción de movimiento, visibilidad de pestaña y del canvas.

## Entrada de los hilos y aparición de ranuras

`OrfebreThreadConnections` se usa en el orfebre al colocar equipo. Montarlo con
`key={item.id}`: cada hilo crece desde el centro del ítem durante 900 ms, con
160 ms de preparación y 100 ms de desfase entre hilos. Al llegar, emite un
destello y revela el contenido de `renderSlot(index)` en 230 ms.

La secuencia y el renderizado comparten el reloj del canvas. Pausa, visibilidad
y reducción de movimiento se respetan también durante la entrada. Los cambios
de color, las piedras añadidas y el redimensionado no reinician la transición.
Con movimiento reducido, todos los hilos y slots aparecen inmediatamente.

Los slots se mantienen ocultos e inactivos hasta que llega su hilo. La lógica
de colores y las piedras del equipo siguen siendo responsabilidad del consumidor.

```tsx
<OrfebreThreadConnections
    key={item.id}
    slots={item.slot}
    states={threadStates}
    origin={itemCenter}
    renderSlot={index => <StoneSlot index={index} />}
/>
```

`OrfebreEnergyThreads` dibuja únicamente los hilos sobre un canvas transparente:
3 píxeles CSS de grosor, núcleo dorado claro, halo suave y partículas en movimiento.
Sin círculos al final, fondo ni imágenes de ítems.

```tsx
import { OrfebreEnergyThreads } from "./OrfebreEnergyThreads";

// Dentro de un contenedor position: relative que cubra la escena del orfebre.
<OrfebreEnergyThreads slots={6} />
```

`slots` admite de 0 a 6; cero oculta el efecto. Los valores mayores se limitan a 6.
Las distribuciones de 1 a 6 conservan la apertura hacia la derecha del boceto.
Las posiciones están expresadas en una escena de referencia de 1003 × 410 y
se adaptan al tamaño del contenedor. El grosor permanece en 3 px CSS al redimensionar.
El origen predeterminado es `{ x: 374, y: 246 }`; `origin` permite alinearlo con el
ítem si cambia la distribución del escenario. El componente no posiciona el ítem.

`paused` congela la animación. También respeta reducción de movimiento y detiene
la animación si la pestaña o el efecto no están visibles. Limpia los observadores
y el ciclo de animación al desmontarse. Está integrado en `Orfebre`: aparece al
colocar equipo y dibuja un hilo por ranura (`item.slot`). El origen sigue el
centro del ítem y la capa ocupa únicamente la escena superior del taller.

## Extracción de piedras

`StoneExtractionAnimation` recibe `origin`, `imageSrc`, `result`, `onComplete` y
`onUnavailable`. El brillo se eleva durante 1,05 segundos y atrae destellos mientras
`result` sea `pending`. Al recibir `success` o `failure`, concentra energía durante
0,75 segundos antes de mostrar la piedra recuperada o destruir el brillo con el
mismo estilo de destellos de la inserción fallida. Una respuesta temprana espera
el final del ascenso. La animación respeta reducción de movimiento y pausa al
ocultarse; si el canvas no está disponible, `onUnavailable` permite terminar el
flujo cuando llega la respuesta HTTP.

El orfebre conserva una instantánea visual durante la extracción, aplica la
respuesta autoritativa inmediatamente a la sesión y libera la interacción al
terminar el efecto. La limpieza de piedras mantiene su flujo independiente.
