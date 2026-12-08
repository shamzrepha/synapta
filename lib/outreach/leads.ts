/** Shared helpers for the school WhatsApp outreach list (admin only). */

export const OUTREACH_MESSAGE = `Good day. My name is Shamaryah Udeakpu, founder of SunRootLearn.

In every classroom, students sit through the same lesson but understand it differently. Some grasp it after hearing it explained, others after seeing it drawn, and others only after trying it themselves. Most learning apps give everyone the same notes followed by CBT questions, which tests what a student can answer but does not always help them understand.

SunRootLearn is an AI-assisted learning platform that explains topics in different ways and lets students explore STEM concepts through interactive simulations and practicals, where available. It supports teachers; it does not replace them.

May I give your school a short demonstration? You can see the platform at https://sunrootlearn.com, or search "SunRootLearn" on Google to check us out first.

Please, who is the right person to speak with about academics or ICT?`;

export const LEAD_STATUSES = ["new", "sent", "replied", "no_whatsapp", "not_interested"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

const MOBILE_PREFIXES = new Set([
  "701", "702", "703", "704", "705", "706", "707", "708", "709",
  "802", "803", "804", "805", "806", "807", "808", "809",
  "810", "811", "812", "813", "814", "815", "816", "817", "818", "819",
  "901", "902", "903", "904", "905", "906", "907", "908", "909",
  "911", "912", "913", "915", "916",
]);

/** Returns a Nigerian mobile number as "234XXXXXXXXXX", or null if it cannot be a WhatsApp mobile. */
export function normalizeNgMobile(input: string): string | null {
  for (const part of String(input).split(/[;/,]| or /)) {
    let d = part.replace(/\D/g, "");
    if (d.startsWith("234")) d = d.slice(3);
    else if (d.startsWith("0")) d = d.slice(1);
    if (d.length !== 10 || !MOBILE_PREFIXES.has(d.slice(0, 3))) continue;
    if (new Set(d).size <= 2) continue; // placeholders like 0800000000
    return `234${d}`;
  }
  return null;
}

export function waLink(phone: string, message: string = OUTREACH_MESSAGE): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
