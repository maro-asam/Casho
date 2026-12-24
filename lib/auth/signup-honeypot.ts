/** The signup honeypot (lib/auth/signup-guard): no imports, so the form can use it in the browser. */
export const SIGNUP_HONEYPOT = "company_website";

export function isHoneypotFilled(formData: FormData) {
  return (formData.get(SIGNUP_HONEYPOT)?.toString() ?? "").trim().length > 0;
}
