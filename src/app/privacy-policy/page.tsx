import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | Personal Wallet",
  description: "How Personal Wallet collects, uses, and protects account and workspace data.",
};

const sections = [
  {
    title: "Information we handle",
    paragraphs: [
      "When you create an account, Personal Wallet stores your name and email address. If you sign in with Google, Google shares your verified email address and may share your name and profile photo. If you use a password, the app stores a password hash rather than your readable password.",
      "The workspace stores the information you choose to enter, including income and expense records, budgets, investment and crypto trades, Forex accounts and journals, notes, goals, routines, vacation details, and health or date records. It can also store receipt images, photos, and certificate images that you upload.",
      "The app uses authentication and preference cookies to keep you signed in and remember settings. Password-reset requests use your email address and a short-lived verification token.",
    ],
  },
  {
    title: "How we use information",
    paragraphs: [
      "We use this information to create and secure your account, provide the wallet and tracking features you request, show your saved records, and help recover account access. We do not sell personal information.",
      "When you open live market features, the app requests public market prices from CoinGecko and economic calendar information from Myfxbook. Those requests do not send your wallet records to those services.",
    ],
  },
  {
    title: "Storage and service providers",
    paragraphs: [
      "Personal Wallet is hosted by Netlify. Account and workspace records are stored in a PostgreSQL database provided by Neon. Google provides Google sign-in. Password-reset email is sent through the email service configured for the app. These providers process information as needed to operate their services.",
      "Your records are associated with your account and are intended to be accessible only after signing in. Please use a strong password and keep your sign-in methods secure. No online service can guarantee absolute security.",
    ],
  },
  {
    title: "Retention and your choices",
    paragraphs: [
      "Your account and records remain stored while your account is active. You can contact us to request access, correction, or deletion of account information. We may retain limited records where needed to protect the service or meet a legal obligation.",
      "You can stop using Google sign-in at any time. You can also remove this app from your Google Account’s connected apps. This does not automatically delete a Personal Wallet account or records; contact us to request their deletion.",
    ],
  },
  {
    title: "Children and policy updates",
    paragraphs: [
      "Personal Wallet is intended for adults managing their own finances and records. It is not designed for children under 13.",
      "We may update this policy when the app or its data practices change. The current version will be published on this page with its effective date.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-12 text-[#172033] sm:px-6 lg:px-8">
      <article className="mx-auto max-w-3xl rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-sm sm:p-10">
        <Link href="/" className="text-sm font-semibold text-[#635bff] hover:underline">
          Personal Wallet
        </Link>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-slate-500">Effective date: January 2, 2027</p>
        <p className="mt-6 leading-7 text-slate-700">
          This policy explains how Personal Wallet handles information when you visit the site,
          create an account, or use its finance and journaling tools.
        </p>

        <div className="mt-9 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-semibold">{section.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-7 text-slate-700">
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-9 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-3 leading-7 text-slate-700">
            For privacy questions or data requests, email{" "}
            <a className="font-semibold text-[#635bff] hover:underline" href="mailto:cnaasirm60@gmail.com">
              cnaasirm60@gmail.com
            </a>.
          </p>
        </section>
      </article>
    </main>
  );
}
