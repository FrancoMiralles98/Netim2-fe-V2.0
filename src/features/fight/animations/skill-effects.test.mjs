import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getSkillEffect } from "./skill-effects.ts";
import { getAuraEffect } from "./aura-effects.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const sprites = path.join(root, "public/spritesheets");

test("todos los spritesheets disponibles están registrados y sus rutas existen", () => {
    const files = fs.readdirSync(sprites, { recursive: true })
        .filter(file => /\.(png|webp)$/i.test(file))
        .map(file => "/spritesheets/" + file.replaceAll(path.sep, "/"));
    const registered = [];
    for (let id = 1; id <= 44; id++) for (const sheet of [getSkillEffect(id), getAuraEffect(id)]) {
        if (!sheet) continue;
        registered.push(sheet.src);
        const file = path.join(root, "public", sheet.src);
        assert.ok(fs.existsSync(file), `No existe ${sheet.src}`);
        assert.ok(sheet.frameCount <= sheet.columns * sheet.rows);
        if (sheet.src.endsWith(".png")) {
            const png = fs.readFileSync(file);
            assert.equal(png.readUInt32BE(16) % sheet.columns, 0);
            assert.equal(png.readUInt32BE(20) % sheet.rows, 0);
        }
    }
    assert.deepEqual(new Set(registered), new Set(files));
    assert.equal(new Set(registered).size, registered.length, "Cada spritesheet pertenece a una skill");
});

test("las skills nuevas coinciden con los IDs oficiales de netim2-shared", () => {
    const shared = fs.readFileSync(path.join(root, "node_modules/netim2-shared/dist/skills/unique-id-skill.enum.d.ts"), "utf8");
    const skills = [
        [1, "GOLPE_OSCURO", "sura/golpe-oscuro-24-v2.png"],
        [2, "ESPIRITU_DE_LA_LLAMA", "sura/espiritu-llama-24.png"],
        [3, "GOLPE_ESPIRITUAL", "sura/golpe-espiritual-24.png"],
        [4, "GOLPE_DE_LLAMA", "sura/golpe-llama-24.png"],
        [5, "ORBE_OSCURO", "sura/orbe-oscuro-24.png"],
        [7, "GOLPE_DE_DEDO", "sura/golpe-dedo-24-v2.png"],
        [8, "REMOLINO_DRAGON", "sura/remolino-dragon-24.png"],
        [9, "ANULAR_MAGIA", "sura/anular-magia-24-v2.png"],
        [23, "EMBOSCADA", "ninja/emboscada-24.png"],
        [24, "DAGA_RODANTE", "ninja/daga-rodante-24-v4.png"],
        [25, "NUBE_TOXICA", "ninja/nube-toxica-24.png"],
        [26, "ATAQUE_RAPIDO", "ninja/ataque-rapido-24-v2.png"],
        [28, "DISPARO_REPETIDO", "ninja/tiro-repetido-24-v2.png"],
        [30, "FLECHA_VENENOSA", "ninja/flecha-veneno-24.png"],
        [31, "LLUVIA_DE_FLECHAS", "ninja/lluvia-flechas-24.png"],
        [33, "LLAMADA_RELAMPAGO", "chaman/llamada-relampago-24-v2.png"],
        [34, "TIRO_RELAMPAGO", "chaman/tiro-relampago-proyectil-24.png"],
        [35, "GARRA_RELAMPAGO", "chaman/garra-relampago-24-v2.png"],
    ];
    for (const [id, name, file] of skills) {
        assert.ok(shared.includes(`${name} = ${id},`));
        const sheet = getSkillEffect(id);
        assert.equal(sheet.src, "/spritesheets/" + file);
        assert.equal(sheet.frameCount, 24);
        assert.equal(sheet.fps, 16);
        assert.equal(sheet.originalDirection, "right");
        assert.ok(Number.isFinite(sheet.scalePercent) && sheet.scalePercent >= 0);
        assert.ok(sheet.hitTimings.every(percent => percent >= 1 && percent <= 100));
    }
    assert.equal(getSkillEffect(21).scalePercent, 70);
    assert.equal(getSkillEffect(29).scalePercent, 60);
});
