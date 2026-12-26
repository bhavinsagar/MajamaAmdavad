import nodemailer from "nodemailer";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

const recentRequests = new Map<string, number[]>();

type ContactPayload = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

function json(status: number, success: boolean, message: string) {
  return Response.json({ success, message }, { status });
}

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function isRateLimited(ip: string) {
  const now = Date.now();
  const stamps = (recentRequests.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (stamps.length >= MAX_REQUESTS) {
    recentRequests.set(ip, stamps);
    return true;
  }
  stamps.push(now);
  recentRequests.set(ip, stamps);
  return false;
}

function asText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim().slice(0, max);
}

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parsePayload(body: unknown): ContactPayload | null {
  if (!body || typeof body !== "object") return null;
  const data = body as Record<string, unknown>;
  return {
    name: asText(data.name, 100),
    email: asText(data.email, 200),
    phone: asText(data.phone, 30),
    subject: asText(data.subject, 200),
    message: asText(data.message, 5000),
  };
}

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return json(429, false, "Please wait a few minutes before sending another message.");
  }

  let payload: ContactPayload | null;
  try {
    payload = parsePayload(await request.json());
  } catch {
    return json(400, false, "Please check the form and try again.");
  }

  if (!payload) {
    return json(400, false, "Please check the form and try again.");
  }

  if (!payload.name || !payload.email || !payload.phone || !payload.subject || !payload.message) {
    return json(400, false, "Name, email, phone, subject, and message are required.");
  }

  if (!isEmail(payload.email)) {
    return json(400, false, "Please enter a valid email address.");
  }

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const to = process.env.CONTACT_EMAIL;

  if (!user || !pass || !to) {
    console.error("Contact email is not configured. Set GMAIL_USER, GMAIL_APP_PASSWORD, and CONTACT_EMAIL.");
    return json(500, false, "Unable to send your message. Please try again.");
  }

  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safePhone = escapeHtml(payload.phone);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessage = escapeHtml(payload.message).replace(/\n/g, "<br />");

  const html = `
    <div style="font-family:Georgia,serif;color:#111;line-height:1.5;">
      <p style="margin:0 0 16px;font-size:20px;">New contact message</p>
      <table style="border-collapse:collapse;width:100%;max-width:560px;">
        <tr><td style="padding:8px 12px 8px 0;color:#666;">Name</td><td style="padding:8px 0;">${safeName}</td></tr>
        <tr><td style="padding:8px 12px 8px 0;color:#666;">Email</td><td style="padding:8px 0;">${safeEmail}</td></tr>
        <tr><td style="padding:8px 12px 8px 0;color:#666;">Phone</td><td style="padding:8px 0;">${safePhone}</td></tr>
        <tr><td style="padding:8px 12px 8px 0;color:#666;">Subject</td><td style="padding:8px 0;">${safeSubject}</td></tr>
      </table>
      <p style="margin:20px 0 8px;color:#666;">Message</p>
      <p style="margin:0;">${safeMessage}</p>
    </div>
  `;

  const text = [
    "New contact message",
    "",
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Phone: ${payload.phone}`,
    `Subject: ${payload.subject}`,
    "",
    payload.message,
  ].join("\n");

  try {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });

    await transport.sendMail({
      from: `"Rebikon Website" <${user}>`,
      to,
      replyTo: payload.email,
      subject: `New Contact Us Message - ${oneLine(payload.name)}`,
      text,
      html,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown mail error";
    console.error("Contact email failed:", detail);
    return json(500, false, "Unable to send your message. Please try again.");
  }

  return json(200, true, "Your message has been sent successfully.");
}
