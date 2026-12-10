# ClickBank · 2027 Destiny Code

The standalone Worker handles seller `quickage`, item `2027`. It reuses the annual report renderer and private personalization form. Its D1 database is separate from the other sales channels.

1. Create a test Worker with entry point `clickbank-worker.mjs`, bind an isolated D1 database as `ORDERS`, and apply `clickbank-migrations/0001_orders.sql`.
2. Configure `CLICKBANK_ORDER_ORIGIN` to the exact HTTPS Worker origin (no trailing slash), `CLICKBANK_MODE=test`, and `CLICKBANK_TEST_EMAIL` to the internal recipient.
3. Set `RESEND_API_KEY`, `CLICKBANK_INS_SECRET` (the same secret configured in ClickBank), and independent random secrets `CLICKBANK_LINK_SECRET` and `CLICKBANK_INS_PATH_TOKEN` (at least 32 characters) as Worker secrets. Use a URL-safe token for the latter and keep the resulting URL private.
4. Configure the encrypted ClickBank INS seller notification URL as `<origin>/api/ins/<path token>`. Run the connection test. The customer-facing pages are `<origin>/pitch` and `<origin>/thank-you`. Their URLs may be used for review once deployed and checked.
5. Test a ClickBank test order with item 2027. Verify the encrypted seller payload, the test email, private link, personalization, PDF and wallpaper downloads, duplicate notification handling, and refund revocation. Verify ClickBank's current product-review requirements before submission.
6. For production, create a separate Worker environment and D1 database. Set `CLICKBANK_MODE=live` and enable `CLICKBANK_CHECKOUT_ENABLED=true` only when the production fulfillment and checkout are ready. The PayLink targets `https://quickage.pay.clickbank.net/?cbitems=2027`.

References: [ClickBank INS](https://support.clickbank.com/en/articles/10535147-instant-notification-service-ins), [Creating Your First Product](https://support.clickbank.com/en/articles/10535182-creating-your-first-product).
