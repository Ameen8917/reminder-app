import { getDb } from "./database";
import { hashPassword, verifyPassword } from "../utils/crypto";

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_color: string;
  created_at: string;
}

// ─── Register ─────────────────────────────────────────────────────────────────

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  try {
    const db = await getDb();
    const hashed = await hashPassword(password);

    const result = await db.runAsync(
      `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`,
      [name.trim(), email.trim().toLowerCase(), hashed]
    );

    // Auto-create default reminder settings for new user
    await db.runAsync(
      `INSERT INTO reminder_settings (user_id, message, interval_minutes, is_active)
       VALUES (?, '', 30, 0)`,
      [result.lastInsertRowId]
    );

    const user = await getUserById(result.lastInsertRowId);
    return { success: true, user: user! };
  } catch (e: any) {
    if (e?.message?.includes("UNIQUE")) {
      return { success: false, error: "Email already registered." };
    }
    return { success: false, error: "Registration failed. Please try again." };
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function loginUser(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  try {
    const db = await getDb();
    const row = await db.getFirstAsync<{
      id: number;
      name: string;
      email: string;
      password: string;
      avatar_color: string;
      created_at: string;
    }>(
      `SELECT * FROM users WHERE email = ? COLLATE NOCASE`,
      [email.trim().toLowerCase()]
    );

    if (!row) return { success: false, error: "No account found with that email." };

    const valid = await verifyPassword(password, row.password);
    if (!valid) return { success: false, error: "Incorrect password." };

    const { password: _, ...user } = row;
    return { success: true, user };
  } catch {
    return { success: false, error: "Login failed. Please try again." };
  }
}

// ─── Get User ─────────────────────────────────────────────────────────────────

export async function getUserById(id: number): Promise<User | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<User>(
    `SELECT id, name, email, avatar_color, created_at FROM users WHERE id = ?`,
    [id]
  );
  return row ?? null;
}

// ─── Update Profile ───────────────────────────────────────────────────────────

export async function updateUserProfile(
  id: number,
  name: string,
  avatarColor: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = await getDb();
    await db.runAsync(
      `UPDATE users SET name = ?, avatar_color = ? WHERE id = ?`,
      [name.trim(), avatarColor, id]
    );
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update profile." };
  }
}

// ─── Update Password ──────────────────────────────────────────────────────────

export async function updatePassword(
  id: number,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = await getDb();
    const row = await db.getFirstAsync<{ password: string }>(
      `SELECT password FROM users WHERE id = ?`, [id]
    );
    if (!row) return { success: false, error: "User not found." };

    const valid = await verifyPassword(currentPassword, row.password);
    if (!valid) return { success: false, error: "Current password is incorrect." };

    const hashed = await hashPassword(newPassword);
    await db.runAsync(`UPDATE users SET password = ? WHERE id = ?`, [hashed, id]);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update password." };
  }
}