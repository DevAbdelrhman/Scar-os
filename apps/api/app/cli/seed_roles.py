from app.db import SessionLocal
from app.permissions import seed_roles


def main() -> None:
    with SessionLocal() as db:
        seed_roles(db)
    print("Built-in roles and permissions are ready.")


if __name__ == "__main__":
    main()
