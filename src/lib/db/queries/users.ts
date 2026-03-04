import { db } from "..";
import { users } from "../schema";
import { eq } from "drizzle-orm";
import { readConfig } from "../../../config";

// ================= إنشاء مستخدم =================
export async function createUser(name: string) {
  const [result] = await db
    .insert(users)
    .values({ name })
    .returning();

  return result;
}

// ================= جلب مستخدم حسب الاسم =================
export async function getUserByName(name: string) {
  const [result] = await db
    .select()
    .from(users)
    .where(eq(users.name, name));

  return result;
}

// ================= جلب المستخدم الحالي =================
export async function getCurrentUser() {
  const config = readConfig();
  const username = config.currentUserName;

  if (!username) {
    throw new Error("No current user set");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.name, username));

  if (!user) {
    throw new Error("Current user not found in database");
  }

  return user;
}

// ================= مسح كل المستخدمين =================
export async function resetUsers() {
  await db.delete(users).execute();
  console.log("All users deleted from the database");
}

// ================= جلب كل المستخدمين =================
export async function getUsers() {
  const result = await db.select().from(users);
  return result;
}

