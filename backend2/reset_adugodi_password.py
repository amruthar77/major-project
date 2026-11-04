from werkzeug.security import generate_password_hash
from db import get_connection


EMAIL = "adugodi@gmail.com"
NEW_PASSWORD = "adugodi123"


conn = get_connection()

if conn is None:
    print("Database connection failed.")
    exit()


cursor = conn.cursor()

password_hash = generate_password_hash(NEW_PASSWORD)


cursor.execute(
    """
    UPDATE users
    SET password_hash = %s
    WHERE email = %s
      AND role = 'POLICE'
      AND police_station = 'Adugodi PS'
    """,
    (
        password_hash,
        EMAIL
    )
)


if cursor.rowcount == 0:

    print("❌ Adugodi PS account was not found.")

else:

    conn.commit()

    print("✅ Adugodi PS password reset successfully.")
    print()
    print("Email    :", EMAIL)
    print("Password :", NEW_PASSWORD)


cursor.close()
conn.close()