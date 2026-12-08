# Digistore24 fulfillment

Product 785424 uses the same annual PDF and wallpaper renderer as the Gumroad Worker. The customer receives an order link by email and enters their birth date on QuickAgeCalc after payment.

## Staging setup

1. Create a dedicated Cloudflare Worker using `digistore-worker.mjs` as its entry point. Bind a new D1 database as `ORDERS` and apply `digistore-migrations/0001_orders.sql` before connecting Digistore24.
2. Set `DIGISTORE_ORDER_ORIGIN` to the exact HTTPS Worker origin (no trailing slash), `DIGISTORE_MERCHANT_ID` to the vendor's numeric merchant ID, and `DIGISTORE_MODE=test`. Set `DIGISTORE_TEST_EMAIL` to the test inbox.
3. Set `DIGISTORE_IPN_SECRET` and `DIGISTORE_LINK_SECRET` as two distinct random secrets of at least 32 characters. Set `RESEND_API_KEY` with access to the verified reports@quickagecalc.com sender.
4. In Digistore24, create a Generic IPN connection scoped to product 785424. Set the notification URL to the Worker origin plus `/api/ipn` and the SHA passphrase to the IPN secret. Select successful payments, refunds, and chargebacks.
5. Run Test connection, then a test order. Confirm that the test inbox receives one private link, the link opens the form, and the PDF and wallpaper download. Repeat the IPN and confirm no duplicate email. Test refund access revocation.
6. Verify the affiliate link takes the buyer to the Digistore24 purchase button and that a test sale records the correct affiliate before requesting approval.

Use a separate production Worker and D1 database for live payments and its own secrets. Set the live origin and `DIGISTORE_MODE=live`. Add the buyer-facing delivery instructions to the Digistore24 confirmation flow, using the platform's required legal notice for the applicable reseller. Complete the end-to-end test before requesting approval or publishing the marketplace entry.
