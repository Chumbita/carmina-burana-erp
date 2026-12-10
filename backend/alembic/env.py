from logging.config import fileConfig
from sqlalchemy import engine_from_config, create_engine
from sqlalchemy import pool
from alembic import context

from src.infrastructure.config.settings import settings
from src.infrastructure.database.base import Base

# Importar todos los modelos aquí debajo
from src.infrastructure.database.models import UserModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.product_model import ProductModel
from src.infrastructure.database.models.product_type_model import ProductTypeModel
from src.infrastructure.database.models.item_type_model import ItemTypeModel
from src.infrastructure.database.models.brand_model import BrandModel
from src.infrastructure.database.models.uom_model import UomModel
from src.infrastructure.database.models.supply_model import SupplyModel
from src.infrastructure.database.models.supplier_model import SupplierModel
from src.infrastructure.database.models.supply_entry_order_model import SupplyEntryOrderModel
from src.infrastructure.database.models.supply_entry_line_model import SupplyEntryLineModel
from src.infrastructure.database.models.inventory_lot_model import InventoryLotModel
from src.infrastructure.database.models.inventory_balance_model import InventoryBalanceModel
from src.infrastructure.database.models.inventory_transaction_model import InventoryTransactionModel
from src.infrastructure.database.models.packaging_supply_model import PackagingSupplyModel
from src.infrastructure.database.models.bom_model import BomModel
from src.infrastructure.database.models.bom_line_model import BomLineModel
from src.infrastructure.database.models.beer_model import BeerModel
from src.infrastructure.database.models.recipe_model import RecipeModel
from src.infrastructure.database.models.recipe_ingredient_model import RecipeIngredientModel
from src.infrastructure.database.models.recipe_measurement_model import RecipeMeasurementModel
from src.infrastructure.database.models.audit_log_model import AuditLogModel
from src.infrastructure.database.models.production_order_model import ProductionOrderModel, ProductionConsumptionModel, ProductionOutputModel
from src.infrastructure.database.models.refresh_token_model import RefreshTokenModel
from src.infrastructure.database.models.keg_model import KegStateModel, KegLocationModel, KegCapacityModel, KegModel, KegFillModel

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.

config = context.config

# Crear URL síncrona para Alembic - manejar ambos casos
database_url = settings.DATABASE_URL
if "+asyncpg" in database_url:
    sync_url = database_url.replace("+asyncpg", "+psycopg2")
elif "+psycopg2" not in database_url:
    sync_url = database_url.replace("postgresql://", "postgresql+psycopg2://")
else:
    sync_url = database_url

# Corregir host y puerto para Docker
if "localhost:5433" in sync_url:
    sync_url = sync_url.replace("localhost:5433", "db:5432")
elif "127.0.0.1:5433" in sync_url:
    sync_url = sync_url.replace("127.0.0.1:5433", "db:5432")

config.set_main_option("sqlalchemy.url", sync_url)

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# add your model's MetaData object here
# for 'autogenerate' support
# from myapp import mymodel
# target_metadata = mymodel.Base.metadata
target_metadata = Base.metadata

# other values from the config, defined by the needs of env.py,
# can be acquired:
# my_important_option = config.get_main_option("my_important_option")
# ... etc.


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """

    connectable = engine_from_config(
        config.get_section(config.config_ini_section),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
