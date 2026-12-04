export async function purchaseEvent(sessionId, total, products) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("quickagecalc:purchase:" + sessionId),
  );
  const transactionId = Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  return {
    transaction_id: transactionId,
    value: total / 100,
    currency: "USD",
    items: products.map(({ id, name, amount }) => ({
      item_id: id,
      item_name: name,
      price: amount / 100,
      quantity: 1,
    })),
  };
}
