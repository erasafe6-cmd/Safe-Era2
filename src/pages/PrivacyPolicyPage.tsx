import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onNavigate: (path: string) => void;
}

export default function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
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
              className="text-[#064E3B] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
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
          data-testid="privacy-policy-page"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-10 shadow-xs"
        >
          {/* Editorial Title Block */}
          <header className="space-y-4 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="text-[#064E3B] font-semibold">Safe Era Occupational Safety Platform</span>
              <span aria-hidden="true">·</span>
              <span>Public Legal Disclosure</span>
              <span aria-hidden="true">·</span>
              <span>Effective Date: December 16, 2026</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              Privacy Policy
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              This Privacy Policy describes how Safe Era collects, uses, stores, and safeguards account profile information and authorized social channel credentials across our Occupational Health and Safety (HSE) learning, certification, podcast, and educational media publishing platform.
            </p>
          </header>

          {/* Sections */}
          <div className="space-y-8 text-[15px] text-slate-700 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-900">
                01. Information We Collect
              </h2>
              <p>
                When you sign in to Safe Era using Google Authentication or create a learner profile, we collect only the basic profile information needed to operate your training account and verify issued safety credentials:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong>Identity &amp; Profile Details:</strong> Full name, verified email address, profile photograph URL, and Firebase unique user identifier (<span className="font-mono text-xs">uid</span>).
                </li>
                <li>
                  <strong>Training &amp; Certification Records:</strong> Course enrollments, knowledge assessment scores, issued Safety Certificates, Helmet Safety Sticker achievements, and optional public verification profile settings you choose to enable.
                </li>
                <li>
                  <strong>Career &amp; Resume Details (Optional):</strong> Work experience, target HSE roles, and contact visibility preferences explicitly submitted in the Career Center.
                </li>
              </ul>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                02. Publishing Educational HSE Content to Connected Social Channels
              </h2>
              <p>
                Safe Era includes an authorized Publisher Control Center and Media Studio that connects to external social media platforms solely with explicit platform owner or user OAuth consent. Connected channels include:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong>YouTube (YouTube Data API v3 / Google OAuth):</strong> Used strictly to publish educational Occupational Health &amp; Safety training videos, podcast episodes, and standard awareness briefings to the authorized Safe Era YouTube channel and synchronize channel metadata.
                </li>
                <li>
                  <strong>Facebook (Meta Graph API):</strong> Used strictly to publish educational safety summaries, incident lessons-learned teasers, and links directing learners back to full Safe Era training articles and podcasts on the authorized Facebook Page.
                </li>
                <li>
                  <strong>TikTok (TikTok Content Posting API v2):</strong> Used strictly to upload and publish short-form educational workplace safety videos and captions with user-configured privacy levels (<span className="font-mono text-xs">PUBLIC_TO_EVERYONE</span> or <span className="font-mono text-xs">SELF_ONLY</span>).
                </li>
                <li>
                  <strong>Podcast RSS Syndication:</strong> Generates an open Podcast 2.0 / iTunes RSS feed (<span className="font-mono text-xs">/podcast/rss.xml</span>) for Spotify, Apple Podcasts, Amazon Music, YouTube Podcasts, and Podcast Index.
                </li>
              </ul>
              <p>
                Safe Era never posts content without explicit authorization, never accesses private messages or unrelated personal social feeds, and never uses connected channel permissions for third-party advertising or data brokerage.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                03. Google API Services User Data Policy Compliance
              </h2>
              <p>
                Safe Era&apos;s use and transfer of information received from Google APIs adheres strictly to the{' '}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#064E3B] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>Google API Services User Data Policy</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                , including the Limited Use requirements. OAuth access tokens, refresh tokens, and API credentials provided by the authorized channel owner are encrypted at rest using AES-256-GCM on the server and are never exposed in plaintext in client browser code or public API responses.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                04. How We Use &amp; Protect Your Data
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>To authenticate users, issue verifiable HSE training certificates, and display member credentials to employers when verification is requested.</li>
                <li>To publish educational Occupational Health &amp; Safety articles, podcasts, and videos to YouTube, Facebook, and TikTok strictly upon explicit user/owner command.</li>
                <li>All data transmissions occur over encrypted HTTPS/TLS connections, and administrative publishing routes are protected by verified Firebase authentication and owner-role authorization checks.</li>
                <li>We do not sell, rent, or trade personal user data or social API credentials to any third party.</li>
              </ul>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-bold text-slate-900">
                05. Data Retention, Revocation &amp; Deletion Requests
              </h2>
              <p>
                We retain user profile and credential records for as long as needed to maintain valid training verification and active platform accounts. You may disconnect any social channel, clear saved OAuth credentials at any time inside the Safe Era Publisher Settings, or revoke permissions directly through your Google, Meta (Facebook), or TikTok account security settings.
              </p>
              <p>
                To request a copy, correction, or complete deletion of your account data, please contact the Safe Era Platform Administrator at{' '}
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
              className="text-[#064E3B] font-semibold hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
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
