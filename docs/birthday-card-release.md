# Magical Birthday Card — release checklist

## Product
- Free card: original animation refreshed in royal purple and gold, with hearts, glitter, confetti, cake, optional sound and date-only life statistics.
- Paid add-on: 2027 Birthday Destiny Card, one-time USD 2.99. This is a compact separate product; the existing full annual report and bundle remain unchanged.
- Tarot uses digit sum of birth month, day and 2027; reduce sums above 22 by digit sum; 22 maps to the Fool (0). Interpretations are symbolic. Power month = personal month 8; mindful month = personal month 9 after it where possible.
- Birth date stays local for free calculations. The paid checkout transmits DOB to derive numbers on the server; only derived numbers are stored in Stripe metadata. Do not send DOB, private receipt links or access tokens to analytics. Automatic analytics injection is disabled on this card.

## Stripe / Cloudflare activation
1. Create a distinct product named QuickAgeCalc – 2027 Birthday Destiny Card in Stripe. Set a one-time USD 2.99 price (not a subscription). Share only its price_ identifier, never secret keys. EUR 2.99 is not implemented in this draft; requires separate currency handling and verification before launch.
2. Configure STRIPE_BIRTHDAY_PRICE_ID with the new live price ID in the Worker deployment configuration (stable ID; changing it would require retaining previous prices for recovery). Existing Stripe live secret, signed webhook, Resend and report link secret are reused. Confirm required permissions, existing checkout.session.completed delivery and currency/tax configuration; current verification assumes total and subtotal both USD 2.99.
3. Review the free card and run CI plus real browser tests, including phone layout, replay, sound, invalid dates, paid return and print. Test checkout and private recovery in a safe environment with Stripe test credentials before enabling live checkout. This draft's birthday endpoint is live-mode gated; test-mode integration still needs a dedicated staging configuration.
4. Only after payment testing, enable CHECKOUT_BIRTHDAY_LIVE_ENABLED=true in the production Worker configuration and deploy. Existing sales remain unaffected. Confirm paid checkout, private browser return, Resend delivery, cross-device recovery and print-to-PDF.
5. The product is currently not linked to advertising conversion analytics; consent-aware purchase tracking can be added after receipt privacy review.

## Manual sample
1978-02-13 as of 2026-12-12: 17,834 days, Life Path 4, Personal Year 8, The Star XVII, September power month, October mindful month.
