import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return respond(405, { error: "Method not allowed." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = request.headers.get("apikey");
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return respond(500, { error: "Supabase function configuration is incomplete." });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return respond(400, { error: "Invalid username or password." });
  }
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return respond(400, { error: "Invalid username or password." });
  }

  const body = rawBody as Record<string, unknown>;
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return respond(400, { error: "Invalid username or password." });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const escapedUsername = username.replace(/[\\%_]/g, "\\$&");
  const { data: companies, error: companyError } = await admin
    .from("companies")
    .select("email")
    .ilike("username", escapedUsername)
    .limit(2);
  if (companyError || companies?.length !== 1 || !companies[0]?.email) {
    return respond(401, { error: "Invalid username or password." });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({
    email: companies[0].email,
    password,
  });
  if (error || !data.session) {
    return respond(401, { error: "Invalid username or password." });
  }

  return respond(200, {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
