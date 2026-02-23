import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const authDir = path.join(__dirname, "..", "data", "wa-auth");
fs.mkdirSync(authDir, { recursive: true });

function clearAuthDir() {
  try {
    const files = fs.readdirSync(authDir);
    for (const f of files) {
      fs.unlinkSync(path.join(authDir, f));
    }
    console.log("[wa] Сессия сброшена, при следующем подключении появится QR");
  } catch (e) {
    console.error("[wa] Ошибка сброса сессии:", e.message);
  }
}

function getTextFromMessage(msg) {
  if (!msg?.message) return "";
  const m = msg.message;
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    ""
  ).trim();
}

async function updateSession({ qr = null, status }) {
  await supabase
    .from("whatsapp_session")
    .update({ qr, status, updated_at: new Date().toISOString() })
    .eq("id", 1);
}

async function saveIncomingMessage(fromJid, fromName, text) {
  if (!text) return;
  await supabase.from("whatsapp_messages").insert({
    from_jid: fromJid,
    from_name: fromName || null,
    text,
  });
}

let currentSock = null;
let connectionState = "disconnected";

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
  });

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (connection) connectionState = connection;
    if (qr) {
      connectionState = "connecting";
      await updateSession({ qr, status: "qr" });
      console.log("[wa] QR обновлён");
    }
    if (connection === "open") {
      await updateSession({ qr: null, status: "connected" });
      console.log("[wa] Подключено");
    }
    if (connection === "close") {
      const statusCode = (lastDisconnect?.error instanceof Boom)
        ? lastDisconnect.error.output?.statusCode
        : null;
      await updateSession({ qr: null, status: "disconnected" });
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      const sessionInvalid = statusCode === 401 || statusCode === 428;
      console.log("[wa] Отключено, loggedOut:", loggedOut, "statusCode:", statusCode);
      if (loggedOut || sessionInvalid) {
        clearAuthDir();
      }
      setTimeout(connect, 3000);
    }
  });

  sock.ev.on("creds.update", saveCreds);

  const baseUrl = process.env.CRON_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const m of messages) {
      if (m.key.fromMe) continue;
      const fromJid = m.key.remoteJid;
      if (!fromJid) continue;
      const text = getTextFromMessage(m);
      const fromName = m.pushName || null;
      await saveIncomingMessage(fromJid, fromName, text);
      if (text) {
        fetch(`${baseUrl}/api/whatsapp/auto-reply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ from_jid: fromJid, from_name: fromName, text }),
        }).catch((e) => console.error("[wa] auto-reply request error:", e.message));
      }
    }
  });

  currentSock = sock;
  return sock;
}

// Обработка запросов кода привязки (когда показывается QR или подключение)
setInterval(async () => {
  if (currentSock === null) return;
  const canPair = connectionState === "connecting";
  if (!canPair) {
    const { data: session } = await supabase
      .from("whatsapp_session")
      .select("status")
      .eq("id", 1)
      .single();
    if (session?.status !== "qr") return;
  }
  const { data: row } = await supabase
    .from("whatsapp_pairing_request")
    .select("id, phone")
    .is("code", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!row?.phone) return;
  try {
    const phone = String(row.phone).replace(/\D/g, "");
    if (phone.length < 10) return;
    const code = await currentSock.requestPairingCode(phone);
    await supabase
      .from("whatsapp_pairing_request")
      .update({ code })
      .eq("id", row.id);
    console.log("[wa] Код привязки выдан для", phone);
  } catch (e) {
    console.error("[wa] requestPairingCode error:", e.message);
  }
}, 3000);

// Отправка из outbox каждые 2 сек — только при активном соединении
setInterval(async () => {
  if (currentSock === null || connectionState !== "open") return;
  const { data: rows } = await supabase
    .from("whatsapp_outbox")
    .select("id, to_jid, text")
    .is("sent_at", null)
    .order("created_at", { ascending: true })
    .limit(10);
  if (!rows?.length) return;
  for (const row of rows) {
    try {
      await currentSock.sendMessage(row.to_jid, { text: row.text });
      await supabase
        .from("whatsapp_outbox")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", row.id);
      console.log("[wa] Отправлено:", row.to_jid);
    } catch (e) {
      console.error("[wa] send error:", e.message, "to_jid:", row.to_jid);
    }
  }
}, 2000);

// Напоминание в консоль, если не подключено (раз в 20 сек)
let lastLog = 0;
setInterval(() => {
  if (connectionState === "open") return;
  const now = Date.now();
  if (now - lastLog < 20000) return;
  lastLog = now;
  console.log("[wa] Ожидание подключения. Откройте в браузере: Чаты → WhatsApp, отсканируйте QR или введите код привязки.");
}, 5000);

(async () => {
  console.log("[wa] Запуск воркера, auth dir:", authDir);
  await connect();
})();
