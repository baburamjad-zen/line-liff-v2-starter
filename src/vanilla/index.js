const LIFF_ID = '2009847881-vF1SQLu3'; // ← ここを差し替え

async function initLiff() {
  try {
    await liff.init({ liffId: LIFF_ID });
  } catch (err) {
    console.error('LIFF init error', err);
  }
}
initLiff();

document.getElementById('liffForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  // collect values
  const values = Object.fromEntries(new FormData(form).entries());
  // values keys: name, phone, email

  // try to get LINE profile (optional)
  let profile = {};
  try {
    if (liff.isLoggedIn && liff.isLoggedIn()) {
      profile = await liff.getProfile(); // { userId, displayName, pictureUrl, statusMessage }
    } else {
      // in LIFF it should be logged in
    }
  } catch (err) {
    console.warn('LIFF getProfile failed', err);
  }

  const payload = {
    lineUserId: profile.userId || null,
    lineDisplayName: profile.displayName || null,
    answers: {
      name: values.name || '',
      phone: values.phone || '',
      email: values.email || ''
    }
  };

  try {
    const resp = await fetch('/.netlify/functions/submit-form', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Server error ${resp.status}: ${text}`);
    }
    const json = await resp.json();
    document.getElementById('status').textContent = '送信しました。チケットID: ' + (json.ticket && json.ticket.id ? json.ticket.id : '（作成済み）');
    form.reset();
  } catch (err) {
    console.error(err);
    document.getElementById('status').style.color = 'red';
    document.getElementById('status').textContent = '送信に失敗しました: ' + err.message;
  }
});