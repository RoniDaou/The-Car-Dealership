/** Staff entry page. It is intentionally excluded from public navigation and search. */

import type { Metadata } from "next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUpRightFromSquare, faLock } from "@fortawesome/free-solid-svg-icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff access",
  robots: { index: false, follow: false },
};

export default function ManagementPage() {
  const adminUrl = process.env.ADMIN_URL || "http://localhost:8000/admin/";

  return (
    <>
      <section className="management-hero">
        <div className="shell">
          <div>
            <span className="kicker">Authorized staff only</span>
            <h1>Dealership operations.</h1>
            <p>Inventory, customer requests, reviews, and transactions are managed through the protected administration workspace.</p>
          </div>
          <a className="button button--light" href={adminUrl} target="_blank" rel="noreferrer">
            Open staff admin <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
        </div>
      </section>
      <section className="section shell">
        <div className="admin-note">
          <FontAwesomeIcon icon={faLock} />
          <h2>Secure access required</h2>
          <p>Use an individually assigned staff account created through the backend terminal command. Shared credentials and public admin-registration forms are not included.</p>
        </div>
      </section>
    </>
  );
}
