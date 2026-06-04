// netlify/functions/submit-form.js
// LIFF などから受け取ったフォームを Zendesk チケットに変換して作る関数
// 期待する JSON ペイロード:
// {
//   "lineUserId": "Uxxxxx",
//   "lineDisplayName": "山田 太郎",
//   "answers": {
//     "name": "お名前",
//     "phone": "お電話番号",
//     "email": "メールアドレス"
//   }
// }

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { lineUserId, lineDisplayName, answers } = body || {};

    // env (必須)
    const subdomain = (process.env.ZENDESK_SUBDOMAIN || '').trim();
    const zendeskEmail = (process.env.ZENDESK_EMAIL || '').trim();
    const zendeskToken = (process.env.ZENDESK_API_TOKEN || '').trim();
    const fieldIdName = Number(process.env.ZENDESK_CUSTOM_FIELD_ID_NAME || 0);
    const fieldIdPhone = Number(process.env.ZENDESK_CUSTOM_FIELD_ID_PHONE || 0);
    const fieldIdEmail = Number(process.env.ZENDESK_CUSTOM_FIELD_ID_EMAIL || 0);

    // 必須チェック
    if (!subdomain || !zendeskEmail || !zendeskToken || !fieldIdName || !fieldIdPhone || !fieldIdEmail) {
      return { statusCode: 500, body: 'Missing environment variables' };
    }

    // answers の取り出し・サニタイズ
    const name = answers && answers.name ? String(answers.name).trim() : '';
    const phone = answers && answers.phone ? String(answers.phone).trim() : '';
    const email = answers && answers.email ? String(answers.email).trim() : '';

    // 簡易バリデーション（任意で強化）
    if (!name) {
      return { statusCode: 400, body: 'Name (answers.name) is required' };
    }

    // requester の email が提供されていればそれを使う。無ければ DEFAULT_REQUESTER_EMAIL を使う。
    const requesterEmail = email || defaultRequesterEmail || `line_${(lineUserId || Date.now())}@example.com`;

    // Zendesk ticket payload
    const ticketPayload = {
      ticket: {
        subject: `LINE フォーム: ${lineDisplayName || name}`,
        comment: { body: `フォーム送信\n\n${JSON.stringify(answers, null, 2)}\nLINE ID: ${lineUserId || ''}` },
        requester: {
          name: name || (lineDisplayName || 'LINE User'),
          email: requesterEmail
        },
        custom_fields: [
          { id: fieldIdName, value: name },
          { id: fieldIdPhone, value: phone },
          { id: fieldIdEmail, value: email }
        ]
      }
    };

    const auth = Buffer.from(`${zendeskEmail}/token:${zendeskToken}`).toString('base64');
    const url = `https://${subdomain}.zendesk.com/api/v2/tickets.json`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(ticketPayload)
    });

    if (!resp.ok) {
      const txt = await resp.text();
      console.error('Zendesk API error', resp.status, txt);
      return { statusCode: 502, body: `Zendesk API error: ${txt}` };
    }

    const result = await resp.json();
    return { statusCode: 200, body: JSON.stringify({ ok: true, ticket: result.ticket }) };

  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: `Server error: ${err.message}` };
  }
};