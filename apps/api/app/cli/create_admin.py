from getpass import getpass

from sqlalchemy import func, select

from app.db import SessionLocal
from app.models import User
from app.permissions import assign_role, seed_roles
from app.security import hash_password


def main() -> None:
    email = input("CEO email: ").strip().lower()
    full_name = input("Full name: ").strip()
    password = getpass("Password (minimum 14 characters): ")
    confirmation = getpass("Confirm password: ")
    if len(password) < 14:
        raise SystemExit("Password must contain at least 14 characters.")
    if password != confirmation:
        raise SystemExit("Passwords did not match.")
    if "@" not in email or len(email) > 320:
        raise SystemExit("Enter a valid email address.")
    if not full_name or len(full_name) > 160:
        raise SystemExit("Enter a valid full name.")

    with SessionLocal() as db:
        if (db.scalar(select(func.count(User.id))) or 0) != 0:
            raise SystemExit("CEO bootstrap is available only while the users table is empty.")
        seed_roles(db)
        user = User(email=email, full_name=full_name, password_hash=hash_password(password))
        assign_role(db, user, "CEO")
        db.add(user)
        db.commit()
    print("CEO account created. Sign in through the SCAR OS login page.")


if __name__ == "__main__":
    main()
