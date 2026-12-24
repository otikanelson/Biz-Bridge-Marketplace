// Form rules, matching what the API accepts.
import { z } from 'zod';

const email = z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, 'Enter a valid email address.');
const newPassword = z.string().min(6, 'At least 6 characters.');
const required = (message: string) => z.string().trim().min(1, message);
const phone = z.string().trim().regex(/^\+?[0-9\s\-()]{10,20}$/, 'Enter a valid phone number.');

const account = {
  email,
  username: z.string().trim().regex(/^[a-zA-Z0-9_-]{3,30}$/, '3–30 letters, numbers, - or _.'),
  password: newPassword,
  confirmPassword: z.string(),
};
const matching = (d: { password: string; confirmPassword: string }) => d.password === d.confirmPassword;
const mismatch = { message: 'Passwords don’t match.', path: ['confirmPassword'] };

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.') });
export const customerSchema = z.object({ fullName: required('Enter your name.'), ...account }).refine(matching, mismatch);
export const artisanSchema = z
  .object({
    contactName: required('Enter your name.'),
    businessName: required('Enter your business name.'),
    contactPhone: phone,
    lga: required('Choose your LGA.'),
    ...account,
  })
  .refine(matching, mismatch);
export const passwordSchema = z.object({ password: newPassword, confirmPassword: z.string() }).refine(matching, mismatch);
export const emailSchema = z.object({ email });

export const requestSchema = z.object({
  message: z.string().trim().min(10, 'Tell the artisan a little more (at least 10 characters).').max(1000),
  preferredDate: required('Pick a preferred start date.'),
  lga: required('Choose the LGA where the work will happen.'),
});

const optional = <T extends z.ZodType>(schema: T) => z.union([z.literal(''), schema]);
export const artisanProfileSchema = z.object({
  contactName: required('Enter your name.'),
  phoneNumber: phone,
  whatsappNumber: optional(phone),
  websiteURL: optional(z.string().regex(/^https?:\/\/.+/, 'Start with http:// or https://')),
  yearEstablished: optional(
    z.string().refine((v) => /^\d{4}$/.test(v) && +v >= 1900 && +v <= new Date().getFullYear(), 'Enter a year like 2015.'),
  ),
  instagram: optional(z.string().regex(/^@?[\w.]+$/, 'Just the username.')),
});

export type FieldErrors = Record<string, string | undefined>;
/** Returns {} when the values are fine, otherwise the first message for each field. */
export function check(schema: z.ZodType, values: unknown): FieldErrors {
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= issue.message;
  }
  return errors;
}
