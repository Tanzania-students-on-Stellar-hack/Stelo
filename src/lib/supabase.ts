import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (_supabase) return _supabase;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY env vars"
    );
  }
  _supabase = createClient(url, key);
  return _supabase;
}

export interface DbUser {
  id?: string;
  email: string;
  phone: string;
  account_id: string;
  created_at?: string;
}

export interface DbContact {
  id?: string;
  owner_email: string;
  name: string;
  phone?: string;
  stellar_address: string;
  created_at?: string;
  updated_at?: string;
}

export async function getContacts(ownerEmail: string): Promise<DbContact[]> {
  const { data, error } = await getSupabase()
    .from("contacts")
    .select("*")
    .eq("owner_email", ownerEmail)
    .order("name");
  if (error) {
    // Column doesn't exist yet — migration not run. Return empty list gracefully.
    if (error.message.includes("owner_email") || error.code === "42703") return [];
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createContact(contact: Omit<DbContact, "id" | "created_at" | "updated_at">): Promise<DbContact> {
  const { data, error } = await getSupabase()
    .from("contacts")
    .insert(contact)
    .select()
    .single();
  if (error) {
    if (error.message.includes("owner_email") || error.code === "42703") {
      throw new Error("Database migration required: run supabase/migrate_full.sql in your Supabase SQL editor first.");
    }
    throw new Error(error.message);
  }
  return data;
}

export async function updateContact(id: string, updates: Partial<Pick<DbContact, "name" | "phone" | "stellar_address">>): Promise<DbContact> {
  const { data, error } = await getSupabase()
    .from("contacts")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteContact(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from("contacts")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);
}
