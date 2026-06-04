exports.handler = async () => {
  return {
    statusCode: 200,
    body: JSON.stringify({
      ZENDESK_SUBDOMAIN: !!process.env.ZENDESK_SUBDOMAIN,
      ZENDESK_EMAIL: !!process.env.ZENDESK_EMAIL,
      ZENDESK_API_TOKEN_PRESENT: !!process.env.ZENDESK_API_TOKEN,
      ZENDESK_CUSTOM_FIELD_ID_NAME: process.env.ZENDESK_CUSTOM_FIELD_ID_NAME || null
    }, null, 2)
  };
};
