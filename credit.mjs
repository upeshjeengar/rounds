// Operator only. Verify the payment and device ID before running.
// With production Blob access: node credit.mjs DEVICE_ID NUMBER_OF_SLIPS PAYMENT_REFERENCE
import { grant, balance } from "./app/credits.mjs";
const [id, count, reference] = process.argv.slice(2);
if (id && !count) {
  console.log(await balance(id));
} else {
  if (!id || !count || !reference) throw Error("Usage: node credit.mjs DEVICE_ID NUMBER_OF_SLIPS PAYMENT_REFERENCE");
  const updated = await grant(id, Number(count), reference);
  console.log(updated || "Already credited for this reference on this device.");
}
