/** Animated component hotspot showcase inspired by premium manufacturer sites. */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faCircleDot, faGaugeHigh, faMicrochip, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { Vehicle, VehicleComponent } from "@/lib/types";
import { SafeImage } from "./SafeImage";

const iconMap = {
  engine: faBolt,
  wheel: faCircleDot,
  display: faMicrochip,
  seat: faShieldHalved,
  sparkles: faGaugeHigh,
};

export function InteractiveShowcase({ vehicle }: { vehicle: Vehicle }) {
  const components = vehicle.components || [];
  const [active, setActive] = useState<VehicleComponent | undefined>(components[0]);

  return (
    <section className="showcase">
      <div className="showcase__copy">
        <span className="kicker">Interactive vehicle story</span>
        <h2>Explore what makes it exceptional.</h2>
        <p>Select a hotspot to reveal the engineering, comfort, and technology behind the vehicle.</p>
        <AnimatePresence mode="wait">
          {active && (
            <motion.div key={active.name} className="showcase__detail" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <span className="showcase__detail-icon"><FontAwesomeIcon icon={iconMap[active.icon as keyof typeof iconMap] || faBolt} /></span>
              <div><strong>{active.name}</strong><p>{active.summary}</p></div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.div className="showcase__stage" initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
        <div className="showcase__glow" />
        <SafeImage src={vehicle.hero_image_url} alt={`${vehicle.display_name} interactive showcase`} />
        {components.map((component, index) => (
          <button
            key={component.name}
            className={`hotspot ${active?.name === component.name ? "is-active" : ""}`}
            style={{ left: `${Number(component.x_position)}%`, top: `${Number(component.y_position)}%` }}
            onClick={() => setActive(component)}
            aria-label={`Explore ${component.name}`}
          >
            <span>{index + 1}</span>
          </button>
        ))}
        <div className="showcase__caption">Drag-inspired parallax · Select numbered hotspots</div>
      </motion.div>
    </section>
  );
}
