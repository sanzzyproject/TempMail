// Client-side API functions

export interface EmailData {
  address: string;
  expire: number; // timestamp or minute countdown
  remainingTime: number;
  remainingMinutes: number;
  remainingHours: number;
  visitorId: string;
}

export interface MessageData {
  id: string;
  from: string;
  fromAddress: string;
  fromName: string;
  to: string;
  subject: string;
  preview: string;
  content: string;
  date: string;
  isRead: boolean;
  timestamp: number;
}

export async function generateEmail(visitorId: string, refresh = false): Promise<EmailData> {
  const params = new URLSearchParams({ refresh: String(refresh), expire: "1440" });
  const res = await fetch(`/api/mail/address?${params.toString()}`, {
    headers: {
      "visitor-id": visitorId,
    },
  });

  if (!res.ok) {
    throw new Error("Failed to generate email");
  }

  const data = await res.json();
  if (data.error) throw new Error(data.error);

  return {
    address: data.address,
    expire: data.expire,
    remainingTime: data.remainingTime,
    remainingMinutes: Math.round(data.remainingTime / 60),
    remainingHours: Math.round(data.remainingTime / 3600),
    visitorId: visitorId,
  };
}

export async function getMessageList(visitorId: string): Promise<MessageData[]> {
  const res = await fetch("/api/mail/list", {
    headers: {
      "visitor-id": visitorId,
    },
  });

  if (!res.ok) {
    throw new Error("Failed to get messages");
  }

  const data = await res.json();
  if (data.error) throw new Error(data.error);

  const messages = data.message || [];

  return messages.map((msg: any) => ({
    id: msg.id,
    from: msg.from || "",
    fromAddress: msg.fromAddress || "",
    fromName: msg.fromName || "",
    to: msg.to || "",
    subject: msg.subject || "(no subject)",
    preview: msg.preview || "",
    content: msg.content || "",
    date: msg.date || "",
    isRead: msg.isRead || false,
    timestamp: new Date(msg.date).getTime()
  }));
}

export async function deleteMessage(visitorId: string, messageId: string): Promise<boolean> {
  const res = await fetch(`/api/mail/message/${messageId}`, {
    method: "DELETE",
    headers: {
      "visitor-id": visitorId,
    },
  });

  return res.ok;
}

export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}
