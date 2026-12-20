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
  const authorization = request.headers.get("Authorization");
  const anonKey = request.headers.get("apikey");
  if (!supabaseUrl || !serviceRoleKey || !authorization || !anonKey) {
    return respond(500, { error: "Supabase function configuration is incomplete." });
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user: parent }, error: authError } = await userClient.auth.getUser();
  if (authError || !parent) {
    return respond(401, { error: "Sign in with the official company account to create the data operator." });
  }
  if (parent.app_metadata?.role === "data_operator") {
    return respond(403, { error: "Data operators cannot create other accounts." });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return respond(400, { error: "Request body must be valid JSON." });
  }
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return respond(400, { error: "Request body is invalid." });
  }

  const body = rawBody as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const hasPassword = password.length > 0;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(400, { error: "Enter a valid data operator email." });
  }
  if (email === parent.email?.trim().toLowerCase()) {
    return respond(400, { error: "The data operator must use an email different from the official account." });
  }
  if (hasPassword && password.length < 6) {
    return respond(400, { error: "The data operator password must be at least 6 characters." });
  }
  if (!name) {
    return respond(400, { error: "Enter the data operator's name." });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: company, error: companyError } = await admin
    .from("companies")
    .select("data_operator_email, data_operator_name, data_operator_user_id")
    .eq("user_id", parent.id)
    .maybeSingle();
  if (companyError) {
    return respond(500, { error: "Could not verify the company registration." });
  }
  if (!company) {
    return respond(403, { error: "Register the company before creating a data operator account." });
  }
  if (company.data_operator_user_id) {
    const { data: existingUser, error: lookupError } = await admin.auth.admin
      .getUserById(company.data_operator_user_id);
    if (lookupError || !existingUser.user) {
      return respond(500, { error: "The existing data operator account could not be verified." });
    }
    if (
      existingUser.user.app_metadata?.role !== "data_operator"
      || existingUser.user.app_metadata?.parent_user_id !== parent.id
    ) {
      return respond(409, { error: "The existing data operator account is linked to a different company." });
    }

    const { data: updatedCompany, error: companyUpdateError } = await admin
      .from("companies")
      .update({ data_operator_email: email, data_operator_name: name })
      .eq("user_id", parent.id)
      .select("user_id")
      .maybeSingle();
    if (companyUpdateError || !updatedCompany) {
      return respond(500, { error: companyUpdateError?.message ?? "Could not update the data operator details." });
    }

    const { data: updatedUser, error: updateError } = await admin.auth.admin
      .updateUserById(company.data_operator_user_id, {
        email,
        ...(hasPassword ? { password } : {}),
        email_confirm: true,
        user_metadata: { full_name: name },
      });
    if (updateError || !updatedUser.user) {
      const { error: rollbackError } = await admin
        .from("companies")
        .update({
          data_operator_email: company.data_operator_email,
          data_operator_name: company.data_operator_name,
        })
        .eq("user_id", parent.id);
      if (rollbackError) {
        return respond(500, { error: "The operator account update failed and the company details could not be restored. Contact support." });
      }
      return respond(400, { error: updateError?.message ?? "Could not update the data operator account." });
    }
  } else {
    if (!hasPassword) {
      return respond(400, { error: "A password is required to create the data operator account." });
    }

    const { data: createdUser, error: createError } = await admin.auth.admin
      .createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
        app_metadata: {
          role: "data_operator",
          parent_user_id: parent.id,
        },
      });
    if (createError || !createdUser.user) {
      return respond(400, { error: createError?.message ?? "Could not create the data operator account." });
    }

    const { data: linkedCompany, error: linkError } = await admin
      .from("companies")
      .update({
        data_operator_user_id: createdUser.user.id,
        data_operator_email: email,
        data_operator_name: name,
      })
      .eq("user_id", parent.id)
      .select("user_id")
      .maybeSingle();
    if (linkError || !linkedCompany) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(createdUser.user.id);
      if (deleteError) {
        return respond(500, { error: "The data operator account was created but could not be linked or cleaned up. Contact support." });
      }
      return respond(500, { error: "Could not link the data operator account to the company." });
    }
  }

  return respond(200, { success: true });
});
