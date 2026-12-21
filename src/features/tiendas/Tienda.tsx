import type { CharacterSession, NpcShopId } from "netim2-shared";
import { SHOP_MISSION_OWNERS, tiendas } from "./tiendas.config";
import { NpcMissionsButton } from "../game/components/missions/NpcMissionsButton";
import { Inventory } from "../inventory/Inventory";
import { VentaRapida } from "./components/VentaRapida";
import { useShopItems } from "./hooks/useShopItems";
import { ShopCatalog } from "./components/ShopCatalog";
import { useState } from "react";
import { ShopPurchasePanel } from "./components/ShopPurchasePanel";
import type { ShopItemOffer } from "netim2-shared";
import { useShopPurchase } from "./hooks/useShopPurchase";
import { useShopSale } from "./hooks/useShopSale";
import { getQuickSaleSelection, updateQuickSaleQuantity } from "./quick-sale-selection";

interface TiendaProps {
    character: CharacterSession;
    tipo: NpcShopId;
}

const TiendaPanel = ({ character, tipo }: TiendaProps) => {
    const missionOwner = tipo in SHOP_MISSION_OWNERS ? SHOP_MISSION_OWNERS[tipo as keyof typeof SHOP_MISSION_OWNERS] : undefined;
    const { items, isLoading, error, retry } = useShopItems(tipo);
    const [selectedOffer, setSelectedOffer] = useState<ShopItemOffer | null>(null);
    const { buy, isPending: isBuying } = useShopPurchase(tipo);
    const { sell, sellMany, isPending: isSelling } = useShopSale(tipo);
    const [quickSale, setQuickSale] = useState(false);
    const [saleQuantities, setSaleQuantities] = useState<Record<string,number>>({});
    const sale = getQuickSaleSelection(character.inventario, saleQuantities);
    const sellSelection = async () => {
        if (!quickSale || isSelling || isBuying) return;
        const response = await sellMany(sale.entries);
        if (!response) return;
        setSaleQuantities(current => Object.fromEntries(Object.entries(current).filter(([id]) => !response.some(entry => entry.itemId === id))));
    };

    return (
    <section
        aria-label={tiendas[tipo].nombre}
        aria-busy={isLoading}
        className="relative aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: character.reino ? `url('/game/modal-${character.reino}-rectangular.png')` : undefined }}
    >
        <div className="absolute inset-[5%] grid place-items-center">
            <div className="relative w-full">
                <img
                    src="/tiendas/tienda.png"
                    alt={`Panel de ${tiendas[tipo].nombre}`}
                    className="block h-auto w-full"
                />
                <h2
                    className="absolute top-[0.8%] left-[33%] flex h-[5.5%] w-[34%] items-center justify-center text-center font-serif text-[24px] font-normal leading-none text-[#f5e7cb] [text-shadow:0_2px_2px_#160700,0_0_4px_#000]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                    {tiendas[tipo].nombre}
                </h2>
                <img
                    src={tiendas[tipo].icono}
                    alt={`Comerciante de ${tiendas[tipo].nombre}`}
                    className="absolute top-[9%] left-[1.5%] h-[48%] w-[29%] object-contain"
                />
                <VentaRapida activada={quickSale} isPending={isSelling || isBuying} selectedCount={sale.entries.length} total={sale.total} onSell={() => { void sellSelection(); }} onChange={active => { setQuickSale(active); setSaleQuantities({}); }} />
                {missionOwner && <NpcMissionsButton character={character} owner={missionOwner} npcName={tiendas[tipo].nombre} disabled={isSelling || isBuying} />}
                <ShopCatalog key={tipo} shopId={tipo} offers={items} character={character}
                    isLoading={isLoading} error={error} onRetry={retry} onSelect={setSelectedOffer} />
                {selectedOffer && <ShopPurchasePanel key={`${selectedOffer.idItem}:${selectedOffer.upgradeLv ?? 0}`} offer={selectedOffer} isPending={isBuying} onBuy={quantity => buy(selectedOffer, quantity)} />}
                <div
                    role="region"
                    aria-label="Inventario del personaje"
                    className="absolute top-[65%] left-[11%] flex h-[32%] w-[81%] items-center justify-center font-sans"
                >
                    <Inventory items={character.inventario} character={character} onSell={sell} quickSale={quickSale} saleQuantities={sale.quantities} onSelectSale={(item,quantity) => {
                        if (isSelling || isBuying) return;
                        setSaleQuantities(current => updateQuickSaleQuantity(current,item.id,quantity));
                    }} isShopPending={isSelling || isBuying} />
                </div>
            </div>
        </div>
    </section>
    );
};

export const Tienda = (props: TiendaProps) => <TiendaPanel key={`${props.character.id}:${props.tipo}`} {...props} />;
