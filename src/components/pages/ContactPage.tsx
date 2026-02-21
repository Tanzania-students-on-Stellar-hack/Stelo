"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Search, ChevronRight, Plus, Pencil, Trash2, X, SendHorizonal } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import {
  getContacts,
  createContact,
  updateContact,
  deleteContact,
  type DbContact,
} from "@/lib/supabase";
import { stellarHelper } from "@/lib/stellar";
import * as StellarSdk from "@stellar/stellar-sdk";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const AVATAR_COLORS = [
  "bg-violet-200 text-violet-700",
  "bg-emerald-200 text-emerald-700",
  "bg-sky-200 text-sky-700",
  "bg-rose-200 text-rose-700",
  "bg-amber-200 text-amber-700",
  "bg-pink-200 text-pink-700",
];

function Initials({ name, className }: { name: string; className?: string }) {
  const parts = name.trim().split(" ");
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return (
    <span className={`font-bold uppercase select-none ${className ?? ""}`}>
      {letters.toUpperCase()}
    </span>
  );
}

const EMPTY_FORM = { name: "", phone: "", stellar_address: "" };

export default function ContactPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { contacts, setContacts, addContact, updateContact: storeUpdate, removeContact } = useAppStore();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DbContact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Resolve current user's email (stable identifier for contacts)
  const users = useAppStore((s) => s.users);
  const currentEmail = users.find(
    (u) => u.accountId === stellarHelper.getPublicKey()
  )?.email ?? "";

  // Load contacts from Supabase on mount
  useEffect(() => {
    if (!currentEmail) return;
    setLoading(true);
    getContacts(currentEmail)
      .then(setContacts)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [currentEmail, setContacts]);

  const filtered = useMemo(() => {
    if (!search.trim()) return contacts;
    const q = search.toLowerCase();
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        c.stellar_address.toLowerCase().includes(q)
    );
  }, [contacts, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(c: DbContact, e: React.MouseEvent) {
    e.stopPropagation();
    setEditing(c);
    setForm({ name: c.name, phone: c.phone ?? "", stellar_address: c.stellar_address });
    setModalOpen(true);
  }

  async function handleDelete(c: DbContact, e: React.MouseEvent) {
    e.stopPropagation();
    if (!c.id) return;
    try {
      await deleteContact(c.id);
      removeContact(c.id);
      toast.success(`${c.name} deleted`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleSave() {
    if (!form.name.trim() || !form.stellar_address.trim()) {
      toast.error("Name and Stellar address are required");
      return;
    }
    if (!currentEmail) {
      toast.error("Cannot identify current user — please log in again");
      return;
    }
    setSaving(true);
    try {
      if (editing?.id) {
        const updated = await updateContact(editing.id, {
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          stellar_address: form.stellar_address.trim(),
        });
        storeUpdate(editing.id, updated);
        toast.success("Contact updated");
      } else {
        const created = await createContact({
          owner_email: currentEmail,
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          stellar_address: form.stellar_address.trim(),
        });
        addContact(created);
        toast.success("Contact added");
      }
      setModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function handleSelect(c: DbContact) {
    navigate("send-money", {
      name: c.name,
      avatar: "",
      qrData: c.stellar_address,
    });
  }

  return (
    <div className="min-h-screen pb-10">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("home")}
            className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-lg font-semibold">👥 Contacts</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("send-money", { name: "", avatar: "", qrData: "" })}
            className="flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            <SendHorizonal size={15} />
            Send to address
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-1 px-3 py-2 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            <Plus size={16} />
            Add
          </button>
        </div>
      </div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-5 mb-6"
      >
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search contacts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>
      </motion.div>

      {/* Circle — recent contacts */}
      {filtered.length > 0 && (
        <div className="px-5 mb-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-center"
          >
            <div className="relative w-64 h-64 rounded-full border border-gray-200 flex items-center justify-center">
              {filtered.slice(0, 6).map((c, i) => {
                const angle = (i / 6) * 2 * Math.PI - Math.PI / 2;
                const x = Math.cos(angle) * 100;
                const y = Math.sin(angle) * 100;
                const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
                return (
                  <motion.button
                    key={c.id ?? i}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    onClick={() => handleSelect(c)}
                    className={`absolute w-14 h-14 rounded-full border-2 border-white shadow flex items-center justify-center text-sm ${color}`}
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                  >
                    <Initials name={c.name} />
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* Most Recent — horizontal scroll */}
      {filtered.length > 0 && (
        <div className="px-5 mb-6">
          <p className="text-sm font-medium text-gray-700 mb-3">🕐 Most Recent</p>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {filtered.slice(0, 6).map((c, i) => {
              const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
              return (
                <motion.button
                  key={c.id ?? i}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => handleSelect(c)}
                  className="flex flex-col items-center gap-2 min-w-[70px]"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold ${color}`}>
                    <Initials name={c.name} />
                  </div>
                  <span className="text-xs font-medium text-gray-700 truncate max-w-[70px]">
                    {c.name.split(" ")[0]}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* All Contacts — vertical list */}
      <div className="px-5">
        <p className="text-sm font-medium text-gray-700 mb-3">📋 All Contacts</p>

        {loading && (
          <p className="text-sm text-gray-400 text-center py-8">⏳ Loading…</p>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-10">
            <p className="text-4xl mb-3">🙈</p>
            <p className="text-sm text-gray-400">
              No contacts yet. Tap <strong>+ Add</strong> to create one.
            </p>
          </div>
        )}

        <div className="space-y-2">
          {filtered.map((c, i) => (
            <motion.div
              key={c.id ?? i}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between w-full py-2"
            >
              <button
                onClick={() => handleSelect(c)}
                className="flex items-center gap-3 flex-1 text-left"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm shrink-0 ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                  <Initials name={c.name} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{c.name}</p>
                  {c.phone && <p className="text-xs text-gray-400">{c.phone}</p>}
                </div>
              </button>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => openEdit(c, e)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={(e) => handleDelete(c, e)}
                  className="p-2 rounded-lg hover:bg-red-50 transition-colors text-red-400"
                >
                  <Trash2 size={15} />
                </button>
                <ChevronRight size={16} className="text-gray-300 ml-1" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/40"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-3xl"
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-gray-300" />
              </div>

              <div className="px-6 pt-3 pb-8">
                {/* Title row */}
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-bold">
                  {editing ? "✏️ Edit Contact" : "➕ New Contact"}
                </h2>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="p-1.5 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Fields */}
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1.5 block">👤 Name *</label>
                    <input
                      type="text"
                      placeholder="Full name"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1.5 block">📞 Phone</label>
                    <input
                      type="tel"
                      placeholder="+255 ..."
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-gray-500">🌟 Stellar Address *</label>
                      <button
                        type="button"
                        onClick={() => {
                          const kp = StellarSdk.Keypair.random();
                          setForm((f) => ({ ...f, stellar_address: kp.publicKey() }));
                        }}
                        className="text-xs text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
                      >
                        Generate test address
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="G..."
                      value={form.stellar_address}
                      onChange={(e) => setForm((f) => ({ ...f, stellar_address: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                {/* Save button */}
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="mt-6 w-full py-3.5 bg-black text-white rounded-xl font-semibold text-sm hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving…" : editing ? "Save Changes" : "Add Contact"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
