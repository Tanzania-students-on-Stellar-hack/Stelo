-- Migration: add secret_key column to users table for cross-device keypair persistence
-- Run this once against your existing Supabase database.

ALTER TABLE users ADD COLUMN IF NOT EXISTS secret_key text;
