"""
Seed de datos mínimos para desarrollo.
Inserta brand, item_type, uom, supplier, item + supply.

Uso: python -m scripts.seed_dev_data
"""

import asyncio
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infrastructure.database.session import AsyncSessionLocal
from src.infrastructure.database.models.brand_model import BrandModel
from src.infrastructure.database.models.item_type_model import ItemTypeModel
from src.infrastructure.database.models.uom_model import UomModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.supply_model import SupplyModel
from src.infrastructure.database.models.supplier_model import SupplierModel
from src.infrastructure.database.models.supply_entry_order_model import SupplyEntryOrderModel
from src.infrastructure.database.models.supply_entry_line_model import SupplyEntryLineModel
from src.infrastructure.database.models.inventory_lot_model import InventoryLotModel
from src.infrastructure.database.models.inventory_balance_model import InventoryBalanceModel
from src.infrastructure.database.models.inventory_transaction_model import InventoryTransactionModel
from src.infrastructure.database.models.beer_model import BeerModel


SEED_DATA = {
    "brands": [
        {"name": "Carmina Burana"},
    ],
    "item_types": [
        {"code": "supply"},
        {"code": "beer"},
    ],
    "uoms": [
        {"name": "Kilogramo", "symbol": "kg", "uom_type": "MASS", "is_base": True, "factor_to_base": Decimal("1")},
        {"name": "Unidad", "symbol": "un", "uom_type": "UNIT", "is_base": True, "factor_to_base": None},
        {"name": "Litro", "symbol": "L", "uom_type": "VOLUME", "is_base": True, "factor_to_base": Decimal("1")},
    ],
    "suppliers": [
        {"name": "MaltCo", "status": "ACTIVE"},
        {"name": "HopSupply", "status": "ACTIVE"},
        {"name": "YeastLab", "status": "ACTIVE"},
    ],
    "items": [
        {
            "name": "Malta Pilsen",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "kg",
            "supply_category": "Malta",
        },
        {
            "name": "Lúpulo Cascade",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "kg",
            "supply_category": "Lúpulos",
        },
        {
            "name": "Levadura US-05",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "un",
            "supply_category": "Levadura",
        },
        {
            "name": "Clarificador",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "L",
            "supply_category": "Clarificante",
        },
        {
            "name": "CO₂",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "un",
            "supply_category": "Gas",
        },
        {
            "name": "Metabisulfito de sodio",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "kg",
            "supply_category": "Conservantes",
        },
        {
            "name": "Ácido ascórbico",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "kg",
            "supply_category": "Conservantes",
        },
        {
            "name": "Extracto de vainilla",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "L",
            "supply_category": "Sabores",
        },
        {
            "name": "Cáscara de naranja deshidratada",
            "item_type_code": "supply",
            "brand_name": "Carmina Burana",
            "uom_symbol": "kg",
            "supply_category": "Sabores",
        },
    ],
    "beers": [
        {
            "name": "Golden Ale de prueba",
            "item_type_code": "beer",
            "brand_name": "Carmina Burana",
            "uom_symbol": "L",
            "style": "American Blonde Ale",
            "abv": 5.0,
            "ibu": 20,
            "fermentation_days": 14,
            "conditioning_days": 7,
        },
        {
            "name": "Porter de prueba",
            "item_type_code": "beer",
            "brand_name": "Carmina Burana",
            "uom_symbol": "L",
            "style": "Porter",
            "abv": 5.5,
            "ibu": 28,
            "fermentation_days": 14,
            "conditioning_days": 14,
        },
    ],
}


async def seed() -> None:
    session: AsyncSession
    async with AsyncSessionLocal() as session:
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        # ── Brands ─────────────────────────────────────────────
        brands = {}
        for b in SEED_DATA["brands"]:
            existing = await session.execute(
                select(BrandModel).where(BrandModel.name == b["name"])
            )
            if existing.scalar_one_or_none():
                print(f"  SKIP brand: {b['name']} (already exists)")
                continue
            model = BrandModel(name=b["name"], created_at=now)
            session.add(model)
            await session.flush()
            brands[b["name"]] = model
            print(f"  OK brand: {b['name']} (id={model.id})")
        await session.flush()

        # ── Item Types ─────────────────────────────────────────
        item_types = {}
        for it in SEED_DATA["item_types"]:
            existing = await session.execute(
                select(ItemTypeModel).where(ItemTypeModel.code == it["code"])
            )
            if existing.scalar_one_or_none():
                print(f"  SKIP item_type: {it['code']} (already exists)")
                continue
            model = ItemTypeModel(code=it["code"])
            session.add(model)
            await session.flush()
            item_types[it["code"]] = model
            print(f"  OK item_type: {it['code']} (id={model.id})")
        await session.flush()

        # ── UOMs ───────────────────────────────────────────────
        uoms = {}
        for u in SEED_DATA["uoms"]:
            existing = await session.execute(
                select(UomModel).where(UomModel.name == u["name"])
            )
            if existing.scalar_one_or_none():
                print(f"  SKIP uom: {u['name']} (already exists)")
                continue
            model = UomModel(
                name=u["name"],
                symbol=u["symbol"],
                uom_type=u["uom_type"],
                is_base=u["is_base"],
                factor_to_base=u["factor_to_base"],
            )
            session.add(model)
            await session.flush()
            uoms[u["name"]] = model
            print(f"  OK uom: {u['name']} (id={model.id})")
        await session.flush()

        # ── Suppliers ──────────────────────────────────────────
        suppliers = {}
        for s in SEED_DATA["suppliers"]:
            existing = await session.execute(
                select(SupplierModel).where(SupplierModel.name == s["name"])
            )
            existing_model = existing.scalar_one_or_none()
            if existing_model is not None:
                suppliers[s["name"]] = existing_model
                print(f"  SKIP supplier: {s['name']} (already exists)")
                continue
            model = SupplierModel(name=s["name"], status=s["status"], created_at=now, updated_at=now)
            session.add(model)
            await session.flush()
            suppliers[s["name"]] = model
            print(f"  OK supplier: {s['name']} (id={model.id})")
        await session.flush()

        # ── Items + Supplies ───────────────────────────────────
        for item_data in SEED_DATA["items"]:
            existing = await session.execute(
                select(ItemModel).where(ItemModel.name == item_data["name"])
            )
            if existing.scalar_one_or_none():
                print(f"  SKIP item: {item_data['name']} (already exists)")
                continue

            item_type = item_types.get(item_data["item_type_code"]) or (
                await session.execute(
                    select(ItemTypeModel).where(ItemTypeModel.code == item_data["item_type_code"])
                )
            ).scalar_one()

            brand = brands.get(item_data["brand_name"]) or (
                await session.execute(
                    select(BrandModel).where(BrandModel.name == item_data["brand_name"])
                )
            ).scalar_one()

            uom = uoms.get(item_data["uom_symbol"]) or (
                await session.execute(
                    select(UomModel).where(UomModel.symbol == item_data["uom_symbol"])
                )
            ).scalar_one()

            item = ItemModel(
                name=item_data["name"],
                item_type_id=item_type.id,
                brand_id=brand.id,
                base_uom_id=uom.id,
                is_stockable=True,
                is_batch_tracked=True,
                min_stock_level=Decimal("0"),
                is_manufacturable=False,
                is_purchasable=True,
                is_sellable=False,
                status="ACTIVE",
                created_at=now,
            )
            session.add(item)
            await session.flush()

            supply = SupplyModel(
                item_id=item.id,
                supply_category=item_data["supply_category"],
                created_at=now,
            )
            session.add(supply)
            await session.flush()

            print(f"  OK item+supply: {item_data['name']} (item_id={item.id})")

        # ── Beers ───────────────────────────────────────────────
        for beer_data in SEED_DATA["beers"]:
            existing_item = await session.execute(
                select(ItemModel).where(ItemModel.name == beer_data["name"])
            )
            item = existing_item.scalar_one_or_none()
            if item is None:
                item_type = item_types.get(beer_data["item_type_code"]) or (
                    await session.execute(
                        select(ItemTypeModel).where(ItemTypeModel.code == beer_data["item_type_code"])
                    )
                ).scalar_one()
                brand = brands.get(beer_data["brand_name"]) or (
                    await session.execute(
                        select(BrandModel).where(BrandModel.name == beer_data["brand_name"])
                    )
                ).scalar_one()
                uom = (
                    await session.execute(
                        select(UomModel).where(UomModel.symbol == beer_data["uom_symbol"])
                    )
                ).scalar_one()
                item = ItemModel(
                    name=beer_data["name"],
                    item_type_id=item_type.id,
                    brand_id=brand.id,
                    base_uom_id=uom.id,
                    is_stockable=True,
                    is_batch_tracked=True,
                    min_stock_level=Decimal("0"),
                    is_manufacturable=True,
                    is_purchasable=False,
                    is_sellable=True,
                    status="ACTIVE",
                    created_at=now,
                )
                session.add(item)
                await session.flush()

            existing_beer = await session.execute(
                select(BeerModel).where(BeerModel.item_id == item.id)
            )
            if existing_beer.scalar_one_or_none():
                print(f"  SKIP beer: {beer_data['name']} (already exists)")
                continue

            session.add(
                BeerModel(
                    item_id=item.id,
                    style=beer_data["style"],
                    abv=beer_data["abv"],
                    ibu=beer_data["ibu"],
                    fermentation_days=beer_data["fermentation_days"],
                    conditioning_days=beer_data["conditioning_days"],
                    created_at=now,
                )
            )
            await session.flush()
            print(f"  OK beer: {beer_data['name']} (item_id={item.id})")

        # ── Supply Entries ───────────────────────────────────────
        entry = SupplyEntryOrderModel(
            supplier_id=suppliers["MaltCo"].id,
            document_number=f"RCP-{now.strftime('%Y%m%d%H%M%S')}",
            entry_date=now,
            description="Recepción de prueba: maltas y lúpulos",
            status="CONFIRMED",
            created_at=now,
        )
        session.add(entry)
        await session.flush()

        entry_lines = [
            {"item_name": "Malta Pilsen", "quantity": Decimal("100"), "unit_cost": Decimal("2.50"), "lot_code": f"LOT-{now.strftime('%Y%m%d')}-{entry.id}-malta"},
            {"item_name": "Lúpulo Cascade", "quantity": Decimal("50"), "unit_cost": Decimal("5.00"), "lot_code": f"LOT-{now.strftime('%Y%m%d')}-{entry.id}-lupulo"},
        ]
        items_by_name = {item_data["name"]: item_data for item_data in SEED_DATA["items"]}

        for line_data in entry_lines:
            item = await session.execute(
                select(ItemModel).where(ItemModel.name == line_data["item_name"])
            )
            item_model = item.scalar_one()

            lot = InventoryLotModel(
                item_id=item_model.id,
                lot_code=line_data["lot_code"],
                unit_cost=line_data["unit_cost"],
                expiration_date=datetime(now.year + 1, now.month, now.day),
                created_at=now,
            )
            session.add(lot)
            await session.flush()

            balance = InventoryBalanceModel(
                item_id=item_model.id,
                lot_id=lot.id,
                quantity=line_data["quantity"],
                reserved_quantity=Decimal("0"),
                updated_at=now,
            )
            session.add(balance)

            txn = InventoryTransactionModel(
                item_id=item_model.id,
                lot_id=lot.id,
                quantity=line_data["quantity"],
                transaction_type="PURCHASE",
                reference_type="supply_entry",
                reference_id=entry.id,
                created_at=now,
            )
            session.add(txn)

            line = SupplyEntryLineModel(
                supply_entry_id=entry.id,
                item_id=item_model.id,
                quantity=line_data["quantity"],
                unit_cost=line_data["unit_cost"],
                expiration_date=datetime(now.year + 1, now.month, now.day),
                lot_code=line_data["lot_code"],
            )
            session.add(line)
            await session.flush()

        print(f"  OK supply_entry: {entry.document_number} (id={entry.id}) with {len(entry_lines)} lines")

        await session.commit()
        print("\n✅ Seed completado.")


if __name__ == "__main__":
    asyncio.run(seed())
