import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="mx-auto max-w-4xl px-4 py-24 text-center">
        <div className="mb-6 inline-block rounded-full bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-700">
          Viral waitlists for startups 🚀
        </div>

        <h1 className="mb-6 text-5xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-6xl">
          Build hype before
          <br />
          <span className="text-brand-600">you launch</span>
        </h1>

        <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-gray-500">
          LaunchList lets you create beautiful waitlist pages with built-in referral tracking.
          Collect emails, reward early adopters, and create viral growth — all before writing a single line of product code.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/signup"
            className="rounded-xl bg-brand-600 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700"
          >
            Create Your Waitlist →
          </Link>
          <Link
            href="/join/demo"
            className="rounded-xl border border-gray-300 px-8 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50"
          >
            See a Demo
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="w-full border-t border-gray-100 bg-white py-20">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">How it works</h2>

          <div className="grid gap-8 sm:grid-cols-3">
            <FeatureCard
              step="1"
              title="Create a project"
              description="Give your startup a name, description, and unique slug. Your waitlist page is instantly live."
            />
            <FeatureCard
              step="2"
              title="Collect signups"
              description="Share the link. Every signup gets a unique referral code and link to send to friends."
            />
            <FeatureCard
              step="3"
              title="Referrals move you up"
              description="The more friends you invite, the higher you climb on the leaderboard. Viral growth built in."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="w-full py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-bold text-gray-900">Ready to launch?</h2>
          <p className="mb-8 text-gray-500">Create your viral waitlist in under 2 minutes.</p>
          <Link
            href="/signup"
            className="rounded-xl bg-brand-600 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700"
          >
            Get Started Free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t border-gray-100 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} LaunchList. Built for founders, by founders.
      </footer>
    </div>
  );
}

function FeatureCard({ step, title, description }: { step: string; title: string; description: string }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-6">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
        {step}
      </div>
      <h3 className="mb-2 text-lg font-semibold text-gray-900">{title}</h3>
      <p className="text-sm leading-relaxed text-gray-500">{description}</p>
    </div>
  );
}
