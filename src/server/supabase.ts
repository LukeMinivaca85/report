import { createClient } from "@supabase/supabase-js";
import type { Env } from "@/server/security";

export function serviceSupabase(env: Env) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function userSupabase(env: Env, token: string) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
}

export async function getAuthorizedAdmin(env: Env, request: Request, allowedRoles: string[]) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!token) return { error: "Missing admin session.", status: 401 as const };
  const authClient = userSupabase(env, token);
  const { data: userData, error: userError } = await authClient.auth.getUser(token);
  if (userError || !userData.user) return { error: "Invalid admin session.", status: 401 as const };

  const adminClient = serviceSupabase(env);
  const { data: admin, error } = await adminClient
    .from("admin_users")
    .select("user_id, role, active")
    .eq("user_id", userData.user.id)
    .eq("active", true)
    .maybeSingle();

  if (error || !admin) return { error: "This account is not authorized for SpeakUp.", status: 403 as const };
  if (!allowedRoles.includes(admin.role)) return { error: "Your SpeakUp role cannot perform this action.", status: 403 as const };
  return { user: userData.user, admin };
}
