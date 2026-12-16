import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface TermsOfServicePageProps {
  onNavigate: (path: string) => void;
}

export default function TermsOfServicePage({ onNavigate }: TermsOfServicePageProps) {
  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#F6F7F8] text-[#111827] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Clean 3-Zone Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#064E3B]"
          >
            <ArrowLeft className="w-4 h-4 text-[#064E3B]" />
            <span>Safe Era Platform</span>
          </button>

          <nav aria-label="Legal navigation" className="hidden sm:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-[#064E3B] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Terms of Service
            </a>
            <a
              href="/verify"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/verify');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Credential Verification
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Return to Home
          </button>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 flex-1">
        <article
          data-testid="terms-of-service-page"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-10 shadow-xs"
        >
          {/* Editorial Title Block */}
          <header className="space-y-4 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="text-[#064E3B] font-semibold">Safe Era Occupational Safety Platform</span>
              <span aria-hidden="true">·</span>
              <span>Public Terms Disclosure</span>
              <span aria-hidden="true">·</span>
              <span>Effective Date: December 16, 2026</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              Terms of Service
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              By accessing or using the Safe Era Occupational Health and Safety platform, web tools, verification registry, podcasts, or connected media publishing workflows, you agree to be bound by these Terms of Service.
            </p>
          </header>

          {/* Sections */}
          <div className="space-y-8 text-[15px] text-slate-700 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-900">
                01. Scope of Services
              </h2>
              <p>
                Safe Era provides online Occupational Health and Safety (HSE) training courses, audio podcasts, regulatory intelligence digests, interactive safety planning generators, competency quizzes, verifiable completion credentials, and career readiness tools for safety professionals and employers.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                02. Educational Purpose &amp; Professional Safety Disclaimer
              </h2>
              <p>
                All training modules, AI-assisted safety drafts, risk analyses, checklists, and reference summaries aligned with OSHA, ISO 45001, NFPA, and regional labor standards are provided strictly for educational and informational support. They do not replace site-specific engineering evaluations, statutory permits-to-work, licensed inspections, or employer legal compliance obligations.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                03. User Accounts &amp; Credential Integrity
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>You are responsible for maintaining accurate profile details associated with your Google/Firebase sign-in account and safeguarding access to your session.</li>
                <li>Issued Safe Era certificates, membership IDs, and Helmet Safety Stickers are bound to verified assessment completion and may be checked publicly via our verification portal.</li>
                <li>Altering, forging, or misrepresenting Safe Era verification records or employer documents is strictly prohibited and may result in immediate revocation.</li>
              </ul>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                04. Connected Social Channels &amp; Third-Party Platform Terms
              </h2>
              <p>
                Authorized platform administrators who connect external publishing channels (including YouTube, Facebook, TikTok, and Podcast RSS directories) represent that they hold legal authority over those channels and agree to comply with the applicable terms of service of YouTube, Google, Meta Platforms, and TikTok when publishing educational HSE content through Safe Era.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                05. Intellectual Property &amp; Acceptable Use
              </h2>
              <p>
                The Safe Era name, curriculum materials, audio broadcasts, visual branding, and software workflows remain the intellectual property of Safe Era. Users may view, download permitted training resources, and share official verification links for legitimate educational and employment verification purposes, and must not scrape, disrupt, or attempt unauthorized access to administrative APIs.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                06. Limitation of Liability &amp; Contact
              </h2>
              <p>
                To the maximum extent permitted by applicable law, Safe Era provides the platform on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis and shall not be liable for indirect, incidental, or consequential damages arising from reliance on educational materials or third-party API outages. We may update these Terms periodically; continued use after updates constitutes acceptance.
              </p>
              <p>
                Questions regarding these Terms of Service or our{' '}
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacy');
                  }}
                  className="text-[#064E3B] font-semibold hover:underline"
                >
                  Privacy Policy
                </a>{' '}
                may be directed to{' '}
                <a
                  href="mailto:erasafe6@gmail.com"
                  className="text-[#064E3B] font-semibold hover:underline"
                >
                  erasafe6@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-[#064E3B]" />
            <span>Safe Era — Occupational Safety &amp; Health Academy &amp; Registry</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-[#064E3B] font-semibold hover:underline"
            >
              Terms of Service
            </a>
            <a
              href="/verify"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/verify');
              }}
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
            >
              Verification Portal
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
