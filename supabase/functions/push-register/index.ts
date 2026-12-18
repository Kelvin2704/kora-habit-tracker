import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RegisterPayload {
  action?: "upsert" | "delete";
  clientToken?: string;
  subscription?: {
    endpoint?: string;
    p256dh?: string;
    auth?: string;
  };
  displayName?: string;
  language?: "vi" | "en";
  timezoneOffsetMinutes?: number;
  notificationsEnabled?: boolean;
  reminders?: unknown[];
  completedTodayDate?: string;
  completedSlotKeys?: string[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const body = (await req.json()) as RegisterPayload;
    const action = body.action === "delete" ? "delete" : "upsert";
    const clientToken = typeof body.clientToken === "string" ? body.clientToken.trim() : "";
    const endpoint = typeof body.subscription?.endpoint === "string" ? body.subscription.endpoint.trim() : "";

    if (!clientToken || !endpoint.startsWith("https://")) {
      return new Response(JSON.stringify({ error: "Invalid subscription or clientToken" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract optional authenticated user from JWT if present
    let authedUserId: string | null = null;
    const authHeader = req.headers.get("authorization") ?? "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (bearer && bearer.split(".").length === 3) {
      const { data: userData } = await supabaseAdmin.auth.getUser(bearer);
      if (userData?.user?.id) {
        authedUserId = userData.user.id;
      }
    }

    const { data: existing } = await supabaseAdmin
      .from("kora_push_subscriptions")
      .select("endpoint, client_token, user_id")
      .eq("endpoint", endpoint)
      .maybeSingle();

    if (
      existing &&
      existing.client_token !== clientToken &&
      (!authedUserId || existing.user_id !== authedUserId)
    ) {
      return new Response(JSON.stringify({ error: "Unauthorized subscription update" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      if (existing) {
        await supabaseAdmin
          .from("kora_push_subscriptions")
          .delete()
          .eq("endpoint", endpoint);
      }
      return new Response(JSON.stringify({ ok: true, deleted: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const p256dh = typeof body.subscription?.p256dh === "string" ? body.subscription.p256dh.trim() : "";
    const auth = typeof body.subscription?.auth === "string" ? body.subscription.auth.trim() : "";
    if (!p256dh || !auth) {
      return new Response(JSON.stringify({ error: "Missing Web Push encryption keys" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: upsertErr } = await supabaseAdmin
      .from("kora_push_subscriptions")
      .upsert(
        {
          endpoint,
          client_token: clientToken,
          user_id: authedUserId ?? existing?.user_id ?? null,
          p256dh,
          auth,
          display_name: typeof body.displayName === "string" ? body.displayName.trim().slice(0, 60) : "",
          language: body.language === "en" ? "en" : "vi",
          timezone_offset_minutes:
            typeof body.timezoneOffsetMinutes === "number" ? body.timezoneOffsetMinutes : -420,
          notifications_enabled: body.notificationsEnabled !== false,
          reminders_json: Array.isArray(body.reminders) ? body.reminders.slice(0, 60) : [],
          completed_today_date:
            typeof body.completedTodayDate === "string" ? body.completedTodayDate : null,
          completed_slot_keys: Array.isArray(body.completedSlotKeys)
            ? body.completedSlotKeys.slice(0, 120)
            : [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" }
      );

    if (upsertErr) {
      return new Response(JSON.stringify({ error: upsertErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
