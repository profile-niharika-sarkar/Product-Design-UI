import React from 'react';

interface LegalPageProps {
  type: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const isPrivacy = type === 'privacy';

  return (
    <div className="w-full py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10 text-left">
      <div className="space-y-4 border-b border-[#2D313E] pb-8">
        <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">
          Legal &amp; Compliance Information
        </span>
        <h1 className="text-3xl sm:text-5xl font-heading font-bold text-white tracking-tight">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>
        <p className="text-xs font-sans text-[#7C8493]">
          Last Updated: March 2026 · Vervotech Technologies
        </p>
      </div>

      <div className="space-y-8 text-sm text-[#D6D6FF] leading-relaxed">
        {isPrivacy ? (
          <>
            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">1. Overview &amp; Scope</h2>
              <p>
                Vervotech Technologies (&ldquo;Vervotech&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) is committed to protecting the confidentiality and privacy of the data entrusted to us by our B2B travel partners, suppliers, and website visitors. This Privacy Policy details our practices concerning the collection, storage, and processing of technical metadata and business contact information.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">2. Information We Process</h2>
              <p>
                As an accommodation content intelligence provider, Vervotech processes public hotel records, supplier property identifiers, geolocation coordinates, and room categorization taxonomy. We do not store or process end-consumer credit card numbers or sensitive passenger booking PII.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">3. Supplier Feed Confidentiality</h2>
              <p>
                We recognize that commercial relationships between travel distributors and accommodation suppliers are proprietary. All supplier inventory feeds, rate matrices, and contract tokens ingested into Vervotech systems are strictly compartmentalized in isolated tenant environments and never shared across third parties.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">4. Data Security Standards</h2>
              <p>
                Our infrastructure enforces ISO 27001-aligned controls, TLS 1.3 encryption in transit, AES-256 encryption at rest, and strict role-based access control (RBAC).
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">1. Service Agreement</h2>
              <p>
                By accessing Vervotech’s APIs, developer sandbox, and website services, your organization agrees to these Terms &amp; Conditions. Vervotech provides accommodation content normalization, property deduplication, and room mapping intelligence under agreed Service Level Agreements (SLAs).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">2. API Usage &amp; Fair Use</h2>
              <p>
                API clients are provided access tokens for integration purposes. Customers must abide by rate limiting thresholds established in their Master Service Agreement (MSA). Reverse engineering, automated scraping, or unauthorized redistribution of Vervotech Master IDs is strictly prohibited.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">3. Mapping Accuracy SLA</h2>
              <p>
                Vervotech warrants an automated mapping accuracy rate of 99.9% on standard accommodation supplier catalogs. We maintain automated verification pipelines to continuously audit and remediate any reported mapping anomalies.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-heading font-semibold text-white">4. Intellectual Property</h2>
              <p>
                The Vervotech name, brand marks, proprietary machine learning models, and Master Hotel ID algorithms remain the exclusive property of Vervotech Technologies Pvt. Ltd.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
