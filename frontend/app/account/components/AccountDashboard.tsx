/** Signed-in customer overview and private request timeline. */

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCircleCheck,
  faHeart,
  faRightFromBracket,
  faScaleBalanced,
} from "@fortawesome/free-solid-svg-icons";
import { CustomerActivity, CustomerProfile } from "@/lib/auth";

interface AccountDashboardProps {
  profile: CustomerProfile;
  activity: CustomerActivity[];
  busy: boolean;
  onSignOut: () => void;
}

export function AccountDashboard({ profile, activity, busy, onSignOut }: AccountDashboardProps) {
  const displayName = profile.first_name || profile.username;

  return (
    <div className="account-dashboard">
      <div className="account-welcome">
        <span className="account-avatar">{displayName.slice(0, 1).toUpperCase()}</span>
        <div>
          <span className="kicker">Signed in securely</span>
          <h2>Welcome, {displayName}.</h2>
          <p>{profile.email}</p>
        </div>
        <button type="button" className="button button--outline" onClick={onSignOut} disabled={busy}>
          <FontAwesomeIcon icon={faRightFromBracket} /> Sign out
        </button>
      </div>

      <div className="account-feature-grid">
        <Link href="/favorites">
          <FontAwesomeIcon icon={faHeart} />
          <h3>Saved vehicles</h3>
          <p>Return to the shortlist saved in this browser and continue exploring.</p>
          <span>Open favorites <FontAwesomeIcon icon={faArrowRight} /></span>
        </Link>
        <Link href="/compare">
          <FontAwesomeIcon icon={faScaleBalanced} />
          <h3>Vehicle comparison</h3>
          <p>Review up to three selected vehicles side by side.</p>
          <span>Open comparison <FontAwesomeIcon icon={faArrowRight} /></span>
        </Link>
        <Link href="/inventory">
          <FontAwesomeIcon icon={faCircleCheck} />
          <h3>Choose your next action</h3>
          <p>Select a car, then request a test drive, rental, purchase, or trade-in.</p>
          <span>Browse inventory <FontAwesomeIcon icon={faArrowRight} /></span>
        </Link>
      </div>

      <section className="account-activity" aria-labelledby="account-activity-title">
        <div className="section-heading section-heading--split">
          <div>
            <span className="kicker">Private activity</span>
            <h2 id="account-activity-title">Your recent requests.</h2>
          </div>
          <Link href="/inventory" className="text-link">
            Select a vehicle <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        </div>
        {activity.length ? (
          <div className="account-activity-list">
            {activity.map((item) => (
              <article key={`${item.type}-${item.id}`}>
                <div>
                  <span>{item.type.replaceAll("-", " ")}</span>
                  <strong>{item.title}</strong>
                </div>
                <div>
                  <span>{new Date(item.created_at).toLocaleDateString()}</span>
                  <b>{item.status}</b>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="account-empty">
            No requests are connected to this account yet. Requests submitted while signed in will appear here.
          </p>
        )}
      </section>

    </div>
  );
}
