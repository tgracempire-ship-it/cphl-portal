import Link from "next/link";
import { INSTITUTION } from "@/lib/institution";
import { ArrowUpRight } from "lucide-react";
export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="page-width">
        <div className="footer-main">
          <div>
            <Link href="/" className="footer-wordmark">
              CPHL<span>.</span>
            </Link>
            <p>
              Central Public Health Laboratory
              <br />
              {INSTITUTION.address}
            </p>
          </div>
          <div>
            <h2>Explore the institution</h2>
            <Link href="/capabilities">Scientific capabilities</Link>
            <Link href="/heritage">Heritage & campus</Link>
            <Link href="/publications">News & briefings</Link>
          </div>
          <div>
            <h2>Connect with CPHL</h2>
            <Link href="/submit-sample">
              Sample referral guidance <ArrowUpRight size={15} />
            </Link>
            <Link href="/login">
              Staff operations portal <ArrowUpRight size={15} />
            </Link>
            <p className="footer-contact-note">
              <a href={INSTITUTION.contactSource}>
                Official NCDC contact directory
              </a>
              <br />
              NCDC toll-free Connect Centre: <a href="tel:6232">6232</a>. This
              is the national contact centre; confirm CPHL reception
              arrangements before dispatch.
            </p>
          </div>
        </div>
        <div className="footer-disclosure">
          <p>
            Demonstration platform. Institutional photography is credited to its
            published sources. Sample announcements and internal operational
            records remain labelled demo content. Referral requirements must be
            confirmed with the receiving team.
          </p>
          <p>
            No patient-identifiable information is collected on public pages.
          </p>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Central Public Health Laboratory
          </span>
          <span>Science. Quality. Public health.</span>
        </div>
      </div>
    </footer>
  );
}
