import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-kora-cron-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DEFAULT_VAPID_PUBLIC_KEY =
  "BAj3HzoRx_yzpiF-Pp2o-xUUQIkM9CZrPJSYGHL8HVIMtBw4NG1Om9QVrq76yfAThpBi4Wdbe1Q6yqvAA0gJSdM";

interface ReminderItem {
  habitId: string;
  habitName: string;
  slots: string[];
  detail: string;
  days: number[];
  createdAt?: string;
}

interface PushSubRow {
  endpoint: string;
  client_token: string;
  user_id: string | null;
  p256dh: string;
  auth: string;
  display_name: string;
  language: "vi" | "en";
  timezone_offset_minutes: number;
  notifications_enabled: boolean;
  reminders_json: ReminderItem[];
  completed_today_date: string | null;
  completed_slot_keys: string[];
  last_sent_date: string | null;
  last_sent_keys: string[];
}

function getLocalClock(timezoneOffsetMinutes: number) {
  const utcMs = Date.now();
  const localMs = utcMs - timezoneOffsetMinutes * 60_000;
  const local = new Date(localMs);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, "0");
  const day = String(local.getUTCDate()).padStart(2, "0");
  const hh = local.getUTCHours();
  const mm = local.getUTCMinutes();
  return {
    dateKey: `${year}-${month}-${day}`,
    dow: local.getUTCDay(),
    nowMinutes: hh * 60 + mm,
  };
}

function parseSlotMinutes(slot: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(slot);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function buildWarmCopy(
  lang: "vi" | "en",
  userName: string,
  habitName: string,
  slot: string,
  detail: string
) {
  const n = userName.trim();
  if (lang === "en") {
    return {
      title: n ? `Hey ${n}, time for ${habitName}` : `Gentle nudge: ${habitName}`,
      body: n
        ? `It's ${slot}${detail ? ` · ${detail}` : ""}. Take a calm moment for yourself, ${n} — one small step keeps your rhythm glowing.`
        : `Scheduled at ${slot}${detail ? ` · ${detail}` : ""}. Take a gentle moment for yourself today!`,
    };
  }
  return {
    title: n ? `${n} ơi, tới giờ "${habitName}" rồi nè` : `Nhắc nhẹ: đến giờ "${habitName}" rồi`,
    body: n
      ? `Mốc ${slot}${detail ? ` · ${detail}` : ""} đã tới. ${n} dành vài phút chăm chút cho bản thân nhé — Kora luôn cổ vũ bạn!`
      : `Mốc ${slot}${detail ? ` · ${detail}` : ""} đã tới. Dành vài phút cho bản thân nhé — Kora luôn tin bạn làm được!`,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") || DEFAULT_VAPID_PUBLIC_KEY;
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";

    if (!vapidPrivateKey) {
      return new Response(
        JSON.stringify({ error: "Missing VAPID_PRIVATE_KEY secret in Supabase Edge Function" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    webpush.setVapidDetails(
      "mailto:hello@kora-habit-tracker.vercel.app",
      vapidPublicKey,
      vapidPrivateKey
    );

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json().catch(() => ({}));

    // 1. User-triggered Background Push Test
    if (body?.mode === "test") {
      const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim() : "";
      const clientToken = typeof body.clientToken === "string" ? body.clientToken.trim() : "";
      if (!endpoint || !clientToken) {
        return new Response(JSON.stringify({ error: "Missing endpoint or clientToken" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: sub } = await supabaseAdmin
        .from("kora_push_subscriptions")
        .select("*")
        .eq("endpoint", endpoint)
        .eq("client_token", clientToken)
        .maybeSingle();

      if (!sub) {
        return new Response(JSON.stringify({ error: "Subscription not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const row = sub as PushSubRow;
      const name = row.display_name?.trim() ?? "";
      const title =
        row.language === "en"
          ? name
            ? `${name}, background reminders are live!`
            : "Kora background reminders are live!"
          : name
          ? `${name} ơi, thông báo nền Kora đã sẵn sàng!`
          : "Thông báo nền Kora đã sẵn sàng!";
      const msgBody =
        row.language === "en"
          ? "Even when you close this tab, I'll gently nudge you right on schedule."
          : "Kể cả khi bạn đóng hẳn trình duyệt, tới giờ tập mình vẫn sẽ nhẹ nhàng ghé nhắc bạn giữ nhịp nhé.";

      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify({ title, body: msgBody, url: "/", tag: "kora-test-push" })
      );

      return new Response(JSON.stringify({ ok: true, sent: 1 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1b. Pod Cheer / Note Background Web Push (authenticated pod members only)
    if (body?.mode === "pod_cheer" || body?.mode === "pod_note") {
      const authHeader = req.headers.get("authorization") ?? "";
      const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
      if (!bearer || bearer.split(".").length !== 3) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: callerData } = await supabaseAdmin.auth.getUser(bearer);
      const senderId = callerData?.user?.id;
      const podId = typeof body.podId === "string" ? body.podId.trim() : "";
      if (!senderId || !podId) {
        return new Response(JSON.stringify({ error: "Missing podId or auth" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: podMembers } = await supabaseAdmin
        .from("kora_pod_members")
        .select("user_id, display_name")
        .eq("pod_id", podId);

      const membersList = (podMembers ?? []) as Array<{
        user_id: string;
        display_name: string | null;
      }>;
      const senderMember = membersList.find((m) => m.user_id === senderId);
      if (!senderMember) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: podInfo } = await supabaseAdmin
        .from("kora_pods")
        .select("title, habit_name")
        .eq("id", podId)
        .maybeSingle();
      const podTitle =
        (podInfo as { title?: string | null; habit_name?: string | null } | null)
          ?.title?.trim() ||
        (podInfo as { habit_name?: string | null } | null)?.habit_name?.trim() ||
        "Kora Pod";
      const senderName =
        (typeof body.senderName === "string" && body.senderName.trim()) ||
        senderMember.display_name?.trim() ||
        "Teammate";

      let recipientIds: string[] = [];
      if (body.mode === "pod_cheer") {
        const targetUserId =
          typeof body.targetUserId === "string" ? body.targetUserId.trim() : "";
        if (!targetUserId || !membersList.some((m) => m.user_id === targetUserId)) {
          return new Response(JSON.stringify({ ok: true, sentCount: 0 }), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        recipientIds = [targetUserId];
      } else {
        recipientIds = membersList
          .filter((m) => m.user_id !== senderId)
          .map((m) => m.user_id);
      }

      if (recipientIds.length === 0) {
        return new Response(JSON.stringify({ ok: true, sentCount: 0 }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: targetSubs } = await supabaseAdmin
        .from("kora_push_subscriptions")
        .select("endpoint, p256dh, auth, display_name, language")
        .in("user_id", recipientIds)
        .eq("notifications_enabled", true);

      let podSent = 0;
      const emoji = typeof body.emoji === "string" ? body.emoji : "👏";
      const notePreview =
        typeof body.notePreview === "string"
          ? body.notePreview.trim().slice(0, 110)
          : "";

      for (const s of (targetSubs ?? []) as Array<{
        endpoint: string;
        p256dh: string;
        auth: string;
        display_name: string | null;
        language: string | null;
      }>) {
        const isEn = s.language === "en";
        const targetName = s.display_name?.trim() ?? "";
        let title = "";
        let msgBody = "";

        if (body.mode === "pod_cheer") {
          if (emoji === "👋") {
            title = isEn
              ? `${senderName} nudged you in "${podTitle}"`
              : `${senderName} vừa nhắc nhẹ bạn trong "${podTitle}"`;
            msgBody = isEn
              ? targetName
                ? `Hey ${targetName}, your pod is cheering you on for today's check-in!`
                : `Your pod is rooting for your check-in today!`
              : targetName
              ? `${targetName} ơi, đồng đội đang chờ bạn giữ trọn nhịp hôm nay nhé!`
              : `Đồng đội đang chờ bạn check-in một bước nhỏ hôm nay đó!`;
          } else {
            title = isEn
              ? `${senderName} sent ${emoji} cheer in "${podTitle}"`
              : `${senderName} vừa gửi ${emoji} cổ vũ trong "${podTitle}"`;
            msgBody = isEn
              ? `Keep shining${targetName ? `, ${targetName}` : ""} — your consistency inspires the pod!`
              : `Giữ nhịp đều nhé${targetName ? ` ${targetName}` : ""} — sự kỷ luật của bạn truyền cảm hứng cho cả nhóm!`;
          }
        } else {
          title = isEn
            ? `${senderName} shared an update in "${podTitle}"`
            : `${senderName} vừa chia sẻ trong "${podTitle}"`;
          msgBody =
            notePreview ||
            (isEn
              ? "Open Kora to see your teammate's check-in note."
              : "Mở Kora để xem chia sẻ mới nhất từ đồng đội.");
        }

        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({
              title,
              body: msgBody,
              url: "/",
              tag: `kora-${body.mode}-${podId}`,
            })
          );
          podSent += 1;
        } catch (pushErr: unknown) {
          const statusCode =
            typeof pushErr === "object" && pushErr !== null && "statusCode" in pushErr
              ? Number((pushErr as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await supabaseAdmin
              .from("kora_push_subscriptions")
              .delete()
              .eq("endpoint", s.endpoint);
          }
        }
      }

      return new Response(JSON.stringify({ ok: true, sentCount: podSent }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Scheduled Cron Dispatch
    const authHeader = req.headers.get("authorization") ?? "";
    const cronSecret = Deno.env.get("CRON_SECRET") ?? "";
    const headerCronKey = req.headers.get("x-kora-cron-key") ?? "";
    const bearerToken = authHeader.replace(/^Bearer\s+/i, "").trim();

    let authorized =
      (serviceRoleKey && bearerToken === serviceRoleKey) ||
      (cronSecret && headerCronKey === cronSecret);

    if (!authorized && headerCronKey) {
      const { data: verified } = await supabaseAdmin.rpc("verify_kora_cron", {
        candidate: headerCronKey,
      });
      authorized = Boolean(verified);
    }

    if (!authorized) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: subs, error: fetchErr } = await supabaseAdmin
      .from("kora_push_subscriptions")
      .select("*")
      .eq("notifications_enabled", true);

    if (fetchErr) {
      return new Response(JSON.stringify({ error: fetchErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let sentCount = 0;
    let removedCount = 0;

    for (const raw of subs ?? []) {
      const row = raw as PushSubRow;
      const clock = getLocalClock(row.timezone_offset_minutes ?? -420);
      const sentToday =
        row.last_sent_date === clock.dateKey ? new Set(row.last_sent_keys ?? []) : new Set<string>();
      const completedToday =
        row.completed_today_date === clock.dateKey
          ? new Set(row.completed_slot_keys ?? [])
          : new Set<string>();

      const dueItems: Array<{ key: string; title: string; body: string }> = [];

      for (const item of row.reminders_json ?? []) {
        if (!Array.isArray(item.days) || !item.days.includes(clock.dow)) continue;
        if (item.createdAt && clock.dateKey < item.createdAt) continue;

        for (const slot of item.slots ?? []) {
          const slotKey = `${item.habitId}:${slot}`;
          if (completedToday.has(slotKey) || sentToday.has(slotKey)) continue;

          const slotMins = parseSlotMinutes(slot);
          if (slotMins === null) continue;
          const diff = clock.nowMinutes - slotMins;
          if (diff >= 0 && diff <= 4) {
            const copy = buildWarmCopy(
              row.language === "en" ? "en" : "vi",
              row.display_name ?? "",
              item.habitName,
              slot,
              item.detail ?? ""
            );
            dueItems.push({ key: slotKey, ...copy });
          }
        }
      }

      if (dueItems.length === 0) continue;

      let subscriptionGone = false;
      for (const due of dueItems) {
        try {
          await webpush.sendNotification(
            { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
            JSON.stringify({
              title: due.title,
              body: due.body,
              url: "/",
              tag: `kora-${due.key}`,
            })
          );
          sentToday.add(due.key);
          sentCount += 1;
        } catch (pushErr: unknown) {
          const statusCode =
            typeof pushErr === "object" && pushErr !== null && "statusCode" in pushErr
              ? Number((pushErr as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            subscriptionGone = true;
            break;
          }
        }
      }

      if (subscriptionGone) {
        await supabaseAdmin
          .from("kora_push_subscriptions")
          .delete()
          .eq("endpoint", row.endpoint);
        removedCount += 1;
      } else {
        await supabaseAdmin
          .from("kora_push_subscriptions")
          .update({
            last_sent_date: clock.dateKey,
            last_sent_keys: Array.from(sentToday),
          })
          .eq("endpoint", row.endpoint);
      }
    }

    return new Response(
      JSON.stringify({ ok: true, sentCount, removedCount }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Dispatch error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
