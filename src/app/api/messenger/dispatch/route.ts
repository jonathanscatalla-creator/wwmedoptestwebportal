import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { recipient, message, category } = body as {
      recipient?: string;
      message?: string;
      category?: string;
    };

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 });
    }

    const webhookUrl = process.env.MESSENGER_WEBHOOK_URL;
    const accessToken = process.env.MESSENGER_PAGE_ACCESS_TOKEN;

    if (webhookUrl && accessToken && !accessToken.includes('your-meta')) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          messaging_type: 'UPDATE',
          recipient: { id: recipient ?? 'DOP_BOARD_GROUP' },
          message: { text: message },
        }),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: 'Upstream Meta Graph API returned an error', status: res.status },
          { status: 502 }
        );
      }
      return NextResponse.json({
        dispatched: true,
        mode: 'meta_graph_live',
        category,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      dispatched: true,
      mode: 'clipboard_bridge_simulated',
      category,
      recipient: recipient ?? 'DOP Board Messenger Thread',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: 'Failed to process Messenger dispatch' }, { status: 400 });
  }
}
