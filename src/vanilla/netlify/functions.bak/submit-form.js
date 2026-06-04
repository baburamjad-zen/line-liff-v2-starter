exports.handler = async function(event, context) {
  // ログ出力（netlify dev のターミナルに表示されます）
  console.log('DEBUG event.httpMethod:', event.httpMethod);
  console.log('DEBUG headers:', event.headers);
  console.log('DEBUG body:', event.body);

  // そのまま受け取ったメソッド等を返す（安全なテスト）
  return {
    statusCode: 200,
    body: JSON.stringify({
      ok: true,
      method: event.httpMethod,
      headers: event.headers,
      body: event.body
    }, null, 2)
  };
};
