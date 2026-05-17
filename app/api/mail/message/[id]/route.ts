import { NextRequest, NextResponse } from "next/server";

const BASE_URL = "https://temp-mail.app/api";

const COMMON_HEADERS = {
  "accept": "*/*",
  "accept-encoding": "gzip, deflate, br",
  "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "cache-control": "no-cache",
  "pragma": "no-cache",
  "referer": "https://temp-mail.app/",
  "sec-ch-ua": '"Chromium";v="148", "Google Chrome";v="148", "Not/A)Brand";v="99"',
  "sec-ch-ua-mobile": "?1",
  "sec-ch-ua-platform": '"Android"',
  "sec-fetch-dest": "empty",
  "sec-fetch-mode": "cors",
  "sec-fetch-site": "same-origin",
  "user-agent": "Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Mobile Safari/537.36"
};

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const visitorId = req.headers.get("visitor-id");
  const idObj = await params;

  if (!visitorId) {
    return NextResponse.json({ error: "visitor-id is required" }, { status: 400 });
  }
  
  if (!idObj.id) {
    return NextResponse.json({ error: "message id is required" }, { status: 400 });
  }

  try {
    const response = await fetch(`${BASE_URL}/mail/message/${idObj.id}`, {
      method: "DELETE",
      headers: {
        ...COMMON_HEADERS,
        "visitor-id": visitorId
      }
    });

    if (!response.ok) {
       if (response.status === 404) {
         // TempMail API might return 404 if already deleted or unsupported
         return NextResponse.json({ success: true, warning: 'Message not found or delete unsupported by API' });
       }
       throw new Error(`API responded with status: ${response.status}`);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("TempMail API Error (Delete):", error.message);
    return NextResponse.json({ error: "Failed to delete message" }, { status: 500 });
  }
}
