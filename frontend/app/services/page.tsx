/** Public overview of the four vehicle-specific customer actions. */

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCarSide,
  faKey,
  faRotate,
  faRoad,
} from "@fortawesome/free-solid-svg-icons";

const services = [
  {
    title: "Test Drive",
    icon: faRoad,
    description: "Choose an available car and request a preferred date, time, and showroom location.",
  },
  {
    title: "Rental",
    icon: faKey,
    description: "Choose a rentable car, then enter pickup and return dates and locations.",
  },
  {
    title: "Buy",
    icon: faCarSide,
    description: "Choose a car for sale and submit a cash or monthly payment-plan purchase request.",
  },
  {
    title: "Trade-In",
    icon: faRotate,
    description: "Choose the car you want, then provide details about the vehicle you would trade in.",
  },
] as const;

export default function ServicesPage() {
  return (
    <>
      <section className="page-hero page-hero--services">
        <div className="shell">
          <span className="kicker">Vehicle services</span>
          <h1>Every request starts with a car.</h1>
          <p>
            Browse freely, select a vehicle, and then choose exactly one action: Test Drive, Rental, Buy, or Trade-In.
          </p>
        </div>
      </section>

      <section className="section shell">
        <div className="section-heading">
          <span className="kicker">How it works</span>
          <h2>Select the right vehicle before submitting a request.</h2>
          <p>
            Inventory and car details are public. Signing in is required only when you submit one of the actions below.
          </p>
        </div>
        <div className="services-overview-grid">
          {services.map((service, index) => (
            <article className="service-card service-card--static" key={service.title}>
              <FontAwesomeIcon icon={service.icon} />
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <Link href="/inventory">
                Select a car <FontAwesomeIcon icon={faArrowRight} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="service-promise">
        <div className="shell">
          <FontAwesomeIcon icon={faCarSide} />
          <div>
            <span className="kicker">Simple and specific</span>
            <h2>Your request stays connected to the selected vehicle.</h2>
          </div>
          <p>
            There is no generic service-booking form. The selected car, action, and customer account remain linked from submission through follow-up.
          </p>
        </div>
      </section>
    </>
  );
}
