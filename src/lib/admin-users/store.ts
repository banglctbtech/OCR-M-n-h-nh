import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import {
  isAdminRole,
  normalizeUsername,
  type AdminRole,
  type AdminUser,
} from "@/lib/admin-users/types";
import { hasDatabase, sql } from "@/lib/db";
import { hashPassword } from "@/lib/password";

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_PATH = path.join(DATA_DIR, "admin-users.json");

type FileStore = { users: AdminUser[] };

type DbRow = {
  id: string;
  username: string;
  display_name: string;
  role: string;
  password_hash: string;
  active: boolean;
  session_version: number;
  created_at: Date | string;
  updated_at: Date | string;
};

function toIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function rowToUser(row: DbRow): AdminUser {
  if (!isAdminRole(row.role)) {
    throw new Error(`Invalid role in admin_users: ${row.role}`);
  }
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    passwordHash: row.password_hash,
    active: Boolean(row.active),
    sessionVersion: Number(row.session_version) || 1,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function readFileStore(): Promise<FileStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(USERS_PATH, "utf8");
    const parsed = JSON.parse(raw) as FileStore;
    if (!parsed || !Array.isArray(parsed.users)) return { users: [] };
    return {
      users: parsed.users.map((u) => ({
        ...u,
        active: Boolean(u.active),
        sessionVersion: Number(u.sessionVersion) || 1,
      })),
    };
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: string }).code)
        : "";
    if (code === "ENOENT") return { users: [] };
    throw err;
  }
}

async function writeFileStore(store: FileStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.writeFile(USERS_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: string }).code)
        : "";
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        "Môi trường này không cho ghi file. Cần DATABASE_URL để lưu tài khoản.",
      );
    }
    throw err;
  }
}

async function listUsersDb(): Promise<AdminUser[]> {
  const rows = await sql<DbRow>(
    `select id, username, display_name, role, password_hash, active,
            session_version, created_at, updated_at
     from admin_users
     order by created_at asc`,
  );
  return rows.map(rowToUser);
}

async function getUserByIdDb(id: string): Promise<AdminUser | null> {
  const rows = await sql<DbRow>(
    `select id, username, display_name, role, password_hash, active,
            session_version, created_at, updated_at
     from admin_users where id = $1`,
    [id],
  );
  return rows[0] ? rowToUser(rows[0]) : null;
}

async function getUserByUsernameDb(username: string): Promise<AdminUser | null> {
  const rows = await sql<DbRow>(
    `select id, username, display_name, role, password_hash, active,
            session_version, created_at, updated_at
     from admin_users where username = $1`,
    [username],
  );
  return rows[0] ? rowToUser(rows[0]) : null;
}

async function insertUserDb(user: AdminUser): Promise<AdminUser> {
  await sql(
    `insert into admin_users
      (id, username, display_name, role, password_hash, active, session_version, created_at, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz)`,
    [
      user.id,
      user.username,
      user.displayName,
      user.role,
      user.passwordHash,
      user.active,
      user.sessionVersion,
      user.createdAt,
      user.updatedAt,
    ],
  );
  return user;
}

async function updateUserDb(user: AdminUser): Promise<AdminUser> {
  const rows = await sql<DbRow>(
    `update admin_users set
       display_name = $2,
       role = $3,
       password_hash = $4,
       active = $5,
       session_version = $6,
       updated_at = $7::timestamptz
     where id = $1
     returning id, username, display_name, role, password_hash, active,
               session_version, created_at, updated_at`,
    [
      user.id,
      user.displayName,
      user.role,
      user.passwordHash,
      user.active,
      user.sessionVersion,
      user.updatedAt,
    ],
  );
  if (!rows[0]) throw new Error("User not found");
  return rowToUser(rows[0]);
}

async function deleteUserDb(id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from admin_users where id = $1 returning id`,
    [id],
  );
  return rows.length > 0;
}

function nowIso() {
  return new Date().toISOString();
}

function buildUser(input: {
  username: string;
  displayName: string;
  role: AdminRole;
  password: string;
  active?: boolean;
}): AdminUser {
  const ts = nowIso();
  return {
    id: randomUUID(),
    username: normalizeUsername(input.username),
    displayName: input.displayName.trim(),
    role: input.role,
    passwordHash: hashPassword(input.password),
    active: input.active ?? true,
    sessionVersion: 1,
    createdAt: ts,
    updatedAt: ts,
  };
}

/** Ensure bootstrap admin exists when store is empty and ADMIN_PASSWORD is set. */
export async function ensureAdminUsersBootstrapped(): Promise<{
  ready: boolean;
  reason?: string;
}> {
  const users = await listUsers();
  if (users.length > 0) return { ready: true };

  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!password) {
    return {
      ready: false,
      reason:
        "Chưa có tài khoản admin và chưa cấu hình ADMIN_PASSWORD. Đặt ADMIN_PASSWORD để tự tạo tài khoản admin ban đầu.",
    };
  }

  const admin = buildUser({
    username: "admin",
    displayName: "Quản trị viên",
    role: "admin",
    password,
  });

  if (hasDatabase()) {
    await insertUserDb(admin);
  } else {
    await writeFileStore({ users: [admin] });
  }
  return { ready: true };
}

export async function listUsers(): Promise<AdminUser[]> {
  if (hasDatabase()) return listUsersDb();
  return (await readFileStore()).users;
}

export async function getUserById(id: string): Promise<AdminUser | null> {
  if (hasDatabase()) return getUserByIdDb(id);
  const store = await readFileStore();
  return store.users.find((u) => u.id === id) ?? null;
}

export async function getUserByUsername(
  username: string,
): Promise<AdminUser | null> {
  const key = normalizeUsername(username);
  if (hasDatabase()) return getUserByUsernameDb(key);
  const store = await readFileStore();
  return store.users.find((u) => u.username === key) ?? null;
}

export async function countActiveAdmins(
  exceptUserId?: string,
): Promise<number> {
  const users = await listUsers();
  return users.filter(
    (u) =>
      u.role === "admin" &&
      u.active &&
      (exceptUserId ? u.id !== exceptUserId : true),
  ).length;
}

export async function createUser(input: {
  username: string;
  displayName: string;
  role: AdminRole;
  password: string;
}): Promise<AdminUser> {
  const existing = await getUserByUsername(input.username);
  if (existing) {
    throw new Error("Tên đăng nhập đã tồn tại.");
  }
  const user = buildUser(input);
  if (hasDatabase()) return insertUserDb(user);
  const store = await readFileStore();
  store.users.push(user);
  await writeFileStore(store);
  return user;
}

export async function saveUser(user: AdminUser): Promise<AdminUser> {
  const next = { ...user, updatedAt: nowIso() };
  if (hasDatabase()) return updateUserDb(next);
  const store = await readFileStore();
  const idx = store.users.findIndex((u) => u.id === next.id);
  if (idx < 0) throw new Error("User not found");
  store.users[idx] = next;
  await writeFileStore(store);
  return next;
}

export async function deleteUser(id: string): Promise<boolean> {
  if (hasDatabase()) return deleteUserDb(id);
  const store = await readFileStore();
  const next = store.users.filter((u) => u.id !== id);
  if (next.length === store.users.length) return false;
  await writeFileStore({ users: next });
  return true;
}

export async function bumpSessionVersion(userId: string): Promise<AdminUser | null> {
  const user = await getUserById(userId);
  if (!user) return null;
  return saveUser({
    ...user,
    sessionVersion: user.sessionVersion + 1,
  });
}

export async function setUserPassword(
  userId: string,
  password: string,
  options?: { bumpSession?: boolean },
): Promise<AdminUser | null> {
  const user = await getUserById(userId);
  if (!user) return null;
  const bump = options?.bumpSession !== false;
  return saveUser({
    ...user,
    passwordHash: hashPassword(password),
    sessionVersion: bump ? user.sessionVersion + 1 : user.sessionVersion,
  });
}
