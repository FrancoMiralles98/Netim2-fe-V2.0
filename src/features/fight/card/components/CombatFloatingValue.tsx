import type { FightAnimationState } from "../../animations/animations.types";
import { getStatusEffectDamageColor } from "../../animations/utils/animation-utils";
import { COMBAT_VISUAL_ICON_CONFIG, getStatusEffectDamageIcon } from "../../utils/status-effect-display-config";
import { CombatColoredIcon } from "./icons/CombatColorIcon";

export type CombatFloatingAnimation = Extract<
    FightAnimationState,
    {
        type:
        | 'damage'
        | 'healing'
        | 'resource_changed'
        | 'status_effect_damage';
    }
>;
interface CombatFloatingValueProps {
    animation: CombatFloatingAnimation;
    paused?: boolean;
}

export const CombatFloatingValue = ({
    animation,
    paused = false,
}: CombatFloatingValueProps) => {

    const getVisualConfig = () => {

        switch (animation.type) {

            /*
             * Daño directo.
             */
            case 'damage': {
                return {
                    amount: animation.amount,
                    sign: '-',
                    icon:
                        COMBAT_VISUAL_ICON_CONFIG[
                            animation.damageType
                        ].icon,

                    colorClass: COMBAT_VISUAL_ICON_CONFIG[animation.damageType].color,

                    critical: animation.critical,
                    penetrating: animation.penetrating,

                    animationClass:
                        'animate-[fight-damage-number_var(--fight-damage-duration)_linear_forwards]',
                };
            }

            /*
             * Curación.
             */
            case 'healing': {
                return {
                    amount: animation.amount,
                    sign: '+',
                    icon:
                        COMBAT_VISUAL_ICON_CONFIG.heal.icon,

                    colorClass:
                        COMBAT_VISUAL_ICON_CONFIG
                            .heal.color,

                    critical: false,
                    penetrating: false,

                    animationClass:
                        'animate-[fight-damage-number_var(--fight-damage-duration)_linear_forwards]',
                };
            }

            /*
             * Cambio de recursos.
             */
            case 'resource_changed': {

                const isHp =
                    animation.resource === 'hp';

                return {
                    amount: animation.amount,

                    sign:
                        animation.increased
                            ? '+'
                            : '-',

                    icon: isHp
                        ? COMBAT_VISUAL_ICON_CONFIG.heal.icon
                        : COMBAT_VISUAL_ICON_CONFIG.mana.icon,

                    colorClass: isHp
                        ? COMBAT_VISUAL_ICON_CONFIG.heal.color
                        : COMBAT_VISUAL_ICON_CONFIG.mana.color,

                    critical: animation.critical,
                    penetrating: false,

                    animationClass:
                        'animate-[fight-resource-number_var(--fight-resource-duration)_linear_forwards]'
                };
            }

            /*
             * Daño producido por un estado.
             */
            case 'status_effect_damage': {
                return {
                    amount: animation.amount,
                    sign: '-',

                    icon:
                        getStatusEffectDamageIcon(
                            animation.effectId
                        ),

                    colorClass:
                        getStatusEffectDamageColor(
                            animation.effectId
                        ),

                    critical: false,
                    penetrating: false,

                    animationClass:
                        'animate-[fight-damage-number_var(--fight-damage-duration)_linear_forwards]',
                };
            }
        }
    };

    const config = getVisualConfig();

    return (
        <div
            style={{ animationPlayState: paused ? "paused" : "running" }}
            className={`
                pointer-events-none
                absolute
                left-1/2
                top-1/2
                z-[70]

                flex
                items-center
                gap-1

                whitespace-nowrap
                font-black
                drop-shadow-lg

                ${config.animationClass}
                ${config.colorClass}

                ${config.critical
                    ? 'text-2xl'
                    : 'text-xl'
                }
            `}
        >
            {/* Icono del tipo de daño/recurso */}
            <CombatColoredIcon
                src={config.icon}
                critical={config.critical}
            />

            {/* Valor */}
            <span className="[text-shadow:0_2px_3px_rgba(0,0,0,0.9),0_0_2px_#000]">
                {config.sign}
                {config.amount}
            </span>
            {animation.type === "damage" && animation.reflected && <span className="text-xs">Reflejado</span>}

            {/* Indicador crítico adicional */}
            {config.critical && (
                <img
                    src={
                        COMBAT_VISUAL_ICON_CONFIG
                            .critico.icon
                    }
                    alt=""
                    className="
                        h-5
                        w-5
                        object-contain
                    "
                />
            )}

            {/* Indicador de golpe penetrante */}
            {config.penetrating && (
                <img
                    src={
                        COMBAT_VISUAL_ICON_CONFIG
                            .penetracion.icon
                    }
                    alt=""
                    className="
                        h-5
                        w-5
                        object-contain
                    "
                />
            )}
            {animation.type === "damage" && animation.statusNotice && (
                <span className={`ml-2 text-sm font-bold ${animation.statusNotice.colorClass}`}>
                    {animation.statusNotice.text}
                </span>
            )}
        </div>
    );
};
