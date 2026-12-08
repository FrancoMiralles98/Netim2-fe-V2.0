import assert from "node:assert/strict";
import test from "node:test";
import { getEncantadorPlacementComment, getEncantadorRarityChangeComment, getEncantadorWelcomeComment } from "./encantador-comments.ts";

test("al colocar equipo comenta las seis rarezas sin anunciar un cambio", () => {
    const rarities = { Comun: "Común", Magico: "Mágico", Raro: "Raro", Epico: "Épico", Unico: "Único", Ancestral: "Ancestral" };
    for (const [rarity, name] of Object.entries(rarities)) {
        const comment = getEncantadorPlacementComment(rarity);
        assert.ok(comment.includes(name));
        assert.doesNotMatch(comment, /ahora es|retrocedió|Perdió/);
    }
});

test("al colocar un equipo sin rareza no inventa una categoría", () => {
    assert.equal(getEncantadorPlacementComment(undefined), null);
});

test("la bienvenida tiene un mensaje para la entrada al taller", () => {
    assert.ok(getEncantadorWelcomeComment().trim().length > 0);
});

test("mantener la rareza no genera comentarios repetidos", () => {
    for (const rarity of [undefined, "Comun", "Magico", "Raro", "Epico", "Unico", "Ancestral"]) {
        assert.equal(getEncantadorRarityChangeComment(rarity, rarity), null);
    }
});

test("una respuesta sin rareza no anuncia una clasificación inventada", () => {
    assert.equal(getEncantadorRarityChangeComment("Raro", undefined), null);
});

test("las seis rarezas tienen comentarios que identifican el nuevo resultado", () => {
    const rarities = { Comun: "Común", Magico: "Mágico", Raro: "Raro", Epico: "Épico", Unico: "Único", Ancestral: "Ancestral" };
    for (const [rarity, name] of Object.entries(rarities)) {
        assert.ok(getEncantadorRarityChangeComment(undefined, rarity).includes(name));
    }
});

test("al mejorar celebra la rareza nueva", () => {
    assert.ok(getEncantadorRarityChangeComment("Magico", "Epico").includes("Épico"));
});

test("al bajar de rareza reconoce la pérdida de poder", () => {
    const comment = getEncantadorRarityChangeComment("Ancestral", "Comun");
    assert.ok(comment.includes("Común"));
    assert.match(comment, /retrocedió|Perdió/);
});
