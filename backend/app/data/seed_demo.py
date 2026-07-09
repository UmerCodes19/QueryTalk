"""Seed the demo SQLite database with realistic e-commerce data.

Run: python -m app.data.seed_demo
"""

from __future__ import annotations

import os
import random
import sqlite3
from datetime import datetime, timedelta
from pathlib import Path


def seed():
    """Create and populate the demo database."""
    data_dir = Path(__file__).parent
    data_dir.mkdir(parents=True, exist_ok=True)
    db_path = data_dir / "demo.db"

    # Remove existing demo DB
    if db_path.exists():
        os.remove(db_path)

    conn = sqlite3.connect(str(db_path))
    cur = conn.cursor()

    # ── Create tables ──────────────────────────────────────────────────

    cur.executescript("""
        CREATE TABLE customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            city TEXT NOT NULL,
            country TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            stock_quantity INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NOT NULL,
            order_date TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            total_amount REAL NOT NULL DEFAULT 0,
            FOREIGN KEY (customer_id) REFERENCES customers(id)
        );

        CREATE TABLE order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            unit_price REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        );
    """)

    # ── Seed data ──────────────────────────────────────────────────────

    random.seed(42)  # Reproducible

    # Customers
    first_names = [
        "Emma", "Liam", "Olivia", "Noah", "Ava", "Ethan", "Sophia", "Mason",
        "Isabella", "William", "Mia", "James", "Charlotte", "Benjamin", "Amelia",
        "Lucas", "Harper", "Henry", "Evelyn", "Alexander", "Aria", "Daniel",
        "Chloe", "Matthew", "Luna", "Sebastian", "Ella", "Jack", "Grace", "Aiden",
        "Nora", "Owen", "Zoey", "Samuel", "Lily", "Ryan", "Hannah", "Nathan",
        "Layla", "Caleb", "Riley", "Leo", "Penelope", "Miles", "Scarlett",
        "Oscar", "Victoria", "Elijah", "Madison", "Thomas",
    ]
    last_names = [
        "Smith", "Johnson", "Williams", "Brown", "Jones", "García", "Miller",
        "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez",
        "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
        "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark",
        "Ramirez", "Lewis", "Robinson", "Walker", "Young", "Allen", "King",
        "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores", "Green",
        "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell",
        "Carter", "Roberts",
    ]
    cities_countries = [
        ("New York", "USA"), ("Los Angeles", "USA"), ("Chicago", "USA"),
        ("Houston", "USA"), ("San Francisco", "USA"), ("London", "UK"),
        ("Manchester", "UK"), ("Toronto", "Canada"), ("Vancouver", "Canada"),
        ("Berlin", "Germany"), ("Munich", "Germany"), ("Paris", "France"),
        ("Lyon", "France"), ("Tokyo", "Japan"), ("Sydney", "Australia"),
        ("Melbourne", "Australia"), ("Amsterdam", "Netherlands"),
        ("Stockholm", "Sweden"), ("Dublin", "Ireland"), ("Singapore", "Singapore"),
    ]

    customers = []
    base_date = datetime(2023, 1, 1)
    for i in range(50):
        fn = first_names[i]
        ln = last_names[i]
        city, country = random.choice(cities_countries)
        created = base_date + timedelta(days=random.randint(0, 365))
        email = f"{fn.lower()}.{ln.lower()}@example.com"
        customers.append((fn + " " + ln, email, city, country, created.isoformat()))

    cur.executemany(
        "INSERT INTO customers (name, email, city, country, created_at) VALUES (?, ?, ?, ?, ?)",
        customers,
    )

    # Products
    products_data = [
        ("Wireless Mouse", "Electronics", 29.99, 150),
        ("Mechanical Keyboard", "Electronics", 89.99, 75),
        ("USB-C Hub", "Electronics", 49.99, 200),
        ("27\" Monitor", "Electronics", 349.99, 30),
        ("Webcam HD", "Electronics", 69.99, 100),
        ("Laptop Stand", "Accessories", 39.99, 120),
        ("Desk Lamp LED", "Accessories", 24.99, 80),
        ("Cable Organizer", "Accessories", 12.99, 300),
        ("Mouse Pad XL", "Accessories", 19.99, 250),
        ("Headphone Stand", "Accessories", 15.99, 90),
        ("Python Crash Course", "Books", 35.99, 60),
        ("Clean Code", "Books", 29.99, 45),
        ("Designing Data Apps", "Books", 42.99, 35),
        ("The Pragmatic Programmer", "Books", 39.99, 50),
        ("SQL Performance Explained", "Books", 34.99, 40),
        ("Ergonomic Chair", "Furniture", 599.99, 15),
        ("Standing Desk", "Furniture", 449.99, 20),
        ("Monitor Arm", "Furniture", 79.99, 55),
        ("Filing Cabinet", "Furniture", 149.99, 25),
        ("Bookshelf", "Furniture", 199.99, 18),
        ("Noise Cancelling Headphones", "Audio", 249.99, 40),
        ("Bluetooth Speaker", "Audio", 79.99, 65),
        ("Microphone USB", "Audio", 119.99, 35),
        ("Earbuds Wireless", "Audio", 59.99, 110),
        ("DAC Amplifier", "Audio", 159.99, 20),
        ("Notebook A5", "Stationery", 8.99, 500),
        ("Fountain Pen", "Stationery", 24.99, 70),
        ("Sticky Notes", "Stationery", 5.99, 800),
        ("Whiteboard Markers", "Stationery", 9.99, 400),
        ("Planner 2024", "Stationery", 14.99, 200),
    ]

    cur.executemany(
        "INSERT INTO products (name, category, price, stock_quantity) VALUES (?, ?, ?, ?)",
        products_data,
    )

    # Orders
    statuses = ["completed", "completed", "completed", "shipped", "pending", "cancelled"]

    for order_id in range(1, 201):
        customer_id = random.randint(1, 50)
        order_date = base_date + timedelta(days=random.randint(0, 540))
        status = random.choice(statuses)

        # Generate 1–5 items per order
        num_items = random.randint(1, 5)
        product_ids = random.sample(range(1, 31), num_items)
        total = 0.0

        items = []
        for pid in product_ids:
            qty = random.randint(1, 3)
            price = products_data[pid - 1][2]
            total += qty * price
            items.append((order_id, pid, qty, price))

        cur.execute(
            "INSERT INTO orders (customer_id, order_date, status, total_amount) VALUES (?, ?, ?, ?)",
            (customer_id, order_date.isoformat(), status, round(total, 2)),
        )
        cur.executemany(
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
            items,
        )

    conn.commit()

    # Verify
    cur.execute("SELECT COUNT(*) FROM customers")
    n_customers = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM products")
    n_products = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM orders")
    n_orders = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM order_items")
    n_items = cur.fetchone()[0]

    conn.close()

    print(f"[OK] Demo database created at {db_path}")
    print(f"     {n_customers} customers, {n_products} products, {n_orders} orders, {n_items} order items")


if __name__ == "__main__":
    seed()
