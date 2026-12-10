# Comentarios del encantador

`Encantador` utiliza el mismo `SpeechBubble` compartido que el herrero y el
orfebre. Al abrir el taller muestra una bienvenida aleatoria. Cada globo dura
10 segundos y su punta se orienta al NPC, sin interceptar clics ni cubrir
el panel de bonus.

Al seleccionar equipo o iniciar un intento se retira el comentario anterior.
Cuando el equipo termina de colocarse, muestra una frase aleatoria propia de
su rareza: Común, Mágico, Raro, Épico, Único o Ancestral. Espera que la consulta
de bonus termine correctamente; si falla o se cancela, no anuncia la colocación.

Si añadir o cambiar bonus devuelve éxito y cambia `item.rarity`, se elige una
frase para la nueva rareza. Las bajadas de rareza reconocen la pérdida de poder.
El globo se monta después del revelado, cuando termina `isPending`, para que
sus 10 segundos no se consuman durante la animación.

Colocar otro ítem usa las frases de colocación, sin anunciar que cambió su
rareza. No comenta al conservar la rareza tras un intento, fallar el intento
o colocar un equipo sin `rarity`. No infiere categorías desde `weight`.
Los hooks devuelven el resultado confirmado solo mientras la vista está montada.
La posición se configura en `encantador.css` y las frases en
`encantador-comments.ts`, siguiendo el patrón de los otros talleres.

Pruebas con Node con soporte de TypeScript nativo:

```sh
node --test src/features/encantador/encantador-comments.test.mjs
```
