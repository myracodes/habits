import { SupabaseProject } from "./supabase-auth";

/**
 * The Supabase project whose users may sign in (Supabase dashboard: Project Settings, API Keys).
 * Public values, sent to every browser: they may be committed. Never put a secret key here.
 */
export const supabaseProject: SupabaseProject = {
    url: "https://wrauevlvweylsuiidsut.supabase.co",
    publishableKey: "sb_publishable_ShgLQPl_5Zlc2XaSLVA09w_wFAChnd_",
};
