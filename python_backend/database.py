"""
Fresh Tracker AI - SQLite Database Module
Implements the Review 2 ER Diagram:
  USER (User_ID PK, Name, Email, Password_Hash, Role, Created_At)
  FOOD_ITEM (Item_ID PK, Item_Name, Category, Image_Path, Created_At)
  PREDICTION (Prediction_ID PK, User_ID FK, Item_ID FK, Result, Confidence, Date_Time)
"""

import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

DB_PATH = Path(__file__).resolve().parent / "fresh_tracker.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Create database tables if they do not already exist."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS USER (
                User_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                Name TEXT NOT NULL,
                Email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                Password_Hash TEXT NOT NULL,
                Role TEXT NOT NULL DEFAULT 'Student / Researcher',
                Created_At TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS FOOD_ITEM (
                Item_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                Item_Name TEXT NOT NULL,
                Category TEXT NOT NULL,
                Image_Path TEXT NOT NULL,
                Created_At TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS PREDICTION (
                Prediction_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                User_ID INTEGER NOT NULL,
                Item_ID INTEGER NOT NULL,
                Result TEXT NOT NULL CHECK(Result IN ('Fresh', 'Moderately Fresh', 'Spoiled')),
                Confidence REAL NOT NULL,
                Guidance TEXT NOT NULL DEFAULT '',
                Date_Time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (User_ID) REFERENCES USER(User_ID) ON DELETE CASCADE,
                FOREIGN KEY (Item_ID) REFERENCES FOOD_ITEM(Item_ID) ON DELETE CASCADE
            );
            """
        )


def create_user(name: str, email: str, password_hash: str, role: str = "Student / Researcher") -> Dict[str, Any]:
    with get_connection() as conn:
        cur = conn.execute(
            "INSERT INTO USER (Name, Email, Password_Hash, Role) VALUES (?, ?, ?, ?)",
            (name.strip(), email.strip().lower(), password_hash, role.strip()),
        )
        row = conn.execute(
            "SELECT User_ID, Name, Email, Role, Created_At FROM USER WHERE User_ID = ?",
            (cur.lastrowid,),
        ).fetchone()
        return dict(row)


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM USER WHERE Email = ? LIMIT 1",
            (email.strip().lower(),),
        ).fetchone()
        return dict(row) if row else None


def insert_prediction(
    user_id: int,
    item_name: str,
    category: str,
    image_path: str,
    result: str,
    confidence: float,
    guidance: str,
) -> Dict[str, Any]:
    with get_connection() as conn:
        item_cur = conn.execute(
            "INSERT INTO FOOD_ITEM (Item_Name, Category, Image_Path) VALUES (?, ?, ?)",
            (item_name, category, image_path),
        )
        item_id = item_cur.lastrowid

        pred_cur = conn.execute(
            """
            INSERT INTO PREDICTION (User_ID, Item_ID, Result, Confidence, Guidance)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, item_id, result, float(confidence), guidance),
        )
        row = conn.execute(
            """
            SELECT p.Prediction_ID, p.User_ID, p.Item_ID, f.Item_Name, f.Category,
                   f.Image_Path, p.Result, p.Confidence, p.Guidance, p.Date_Time
            FROM PREDICTION p
            INNER JOIN FOOD_ITEM f ON p.Item_ID = f.Item_ID
            WHERE p.Prediction_ID = ?
            """,
            (pred_cur.lastrowid,),
        ).fetchone()
        return dict(row)


def get_user_predictions(user_id: int) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT p.Prediction_ID, p.User_ID, p.Item_ID, f.Item_Name, f.Category,
                   f.Image_Path, p.Result, p.Confidence, p.Guidance, p.Date_Time
            FROM PREDICTION p
            INNER JOIN FOOD_ITEM f ON p.Item_ID = f.Item_ID
            WHERE p.User_ID = ?
            ORDER BY p.Prediction_ID DESC
            """,
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


if __name__ == "__main__":
    init_db()
    print(f"Initialized Fresh Tracker AI SQLite database at {DB_PATH}")
