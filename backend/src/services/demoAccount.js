// The shared "Try as a customer" account. Used by the setup script, the seed script
// and (lazily) by the demo-login endpoint.
import crypto from "crypto";
import User from "../models/user.js";

export const demoCustomerEmail = () =>
  (
    process.env.DEMO_CUSTOMER_EMAIL || "demo.customer@bizzbridge.local"
  ).toLowerCase();

/** Creates the demo customer if it doesn't exist; repairs its flags if it does. Touches no other account. */
export async function ensureDemoCustomer() {
  const email = demoCustomerEmail();
  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      email,
      username: "demo_customer",
      // Random, never printed or stored anywhere else: the account can only be opened via demo-login.
      password: crypto.randomBytes(32).toString("hex"),
      role: "customer",
      fullName: "Demo Customer",
      isDemo: true,
      emailVerifiedAt: new Date(),
      customerLocation: { city: "Lagos", state: "Lagos", lga: "Ikeja" },
    });
    return { user, created: true };
  }

  if (user.role !== "customer") {
    throw new Error(
      `${email} exists but is a ${user.role} account; choose another DEMO_CUSTOMER_EMAIL`,
    );
  }
  let changed = false;
  if (!user.isDemo) {
    user.isDemo = true;
    changed = true;
  }
  if (!user.emailVerifiedAt) {
    user.emailVerifiedAt = new Date();
    changed = true;
  }
  if (changed) await user.save();
  return { user, created: false };
}
