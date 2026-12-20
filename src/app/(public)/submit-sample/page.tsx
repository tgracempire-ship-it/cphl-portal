import { INSTITUTION } from "@/lib/institution";
import { ReferralSelector } from "@/components/public/referral-selector";
import { Check } from "lucide-react";
const steps = [
  {
    title: "Confirm before dispatch",
    body: "Contact the receiving laboratory through an officially verified channel. Confirm specimen eligibility, the requested analysis, transport conditions and reception arrangements.",
  },
  {
    title: "Prepare approved packaging",
    body: "Use the packaging classification and container specified by the receiving team. Triple packaging is shown here as illustrative guidance, not a specimen-specific transport instruction.",
  },
  {
    title: "Verify transport conditions",
    body: "Confirm the required temperature and maximum transit time for your specimen. Prepare the agreed temperature controls and transit log; requirements differ by specimen and analysis.",
  },
  {
    title: "Document the handover",
    body: "Prepare the required referral manifest and custody record using the receiving facility’s approved process. Do not submit patient-identifiable records through this public website.",
  },
];
export default async function SubmitSamplePage({
  searchParams,
}: {
  searchParams: Promise<{ stream?: string }>;
}) {
  const { stream } = await searchParams;
  return (
    <div className="public-inner">
      <div className="page-width inner-heading">
        <h1>Sample referrals.</h1>
        <p>
          Prepare your facility’s next step with a structured overview of
          specimen coordination and handover.
        </p>
        <div className="editorial-notice">
          Demonstration guidance. Confirm specimen-specific requirements and
          reception arrangements directly with the receiving team before
          dispatch.
        </div>
      </div>
      <div className="page-width submission-layout">
        <div>
          <h2>Before a specimen leaves your facility.</h2>
          <p className="submission-intro">
            A successful referral starts with confirmation. Work through these
            steps with your receiving laboratory.
          </p>
          <ol className="dispatch-steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="step-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <aside>
          <ReferralSelector initialStream={stream} guide />
          <div className="receiving-note">
            <h3>Reception & coordination</h3>
            <p>{INSTITUTION.address}</p>
            <p>
              Use the{" "}
              <a href={INSTITUTION.contactSource}>
                official NCDC contact directory
              </a>{" "}
              to coordinate with CPHL. Receiving hours and specimen-specific
              acceptance must be confirmed before dispatch.
            </p>
          </div>
        </aside>
      </div>
      <section
        className="page-width dispatch-checklist"
        id="dispatch-checklist"
      >
        <h2>Pre-dispatch checklist</h2>
        <ul>
          {[
            "Receiving-team acceptance confirmed",
            "Approved packaging and container prepared",
            "Specimen-specific transport conditions verified",
            "Referral manifest and custody record prepared",
          ].map((t) => (
            <li key={t}>
              <Check size={17} />
              {t}
            </li>
          ))}
        </ul>
        <p>
          This site does not accept specimens or patient-identifiable
          information. No patient details should be entered or sent through
          public pages.
        </p>
      </section>
    </div>
  );
}
