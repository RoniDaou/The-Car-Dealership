/** Compact hero search that sends visitors directly into filtered inventory. */

"use client";

import { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";

export function HeroSearch() {
  const router = useRouter();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const query = new URLSearchParams();
    ["search", "body_style", "max_price"].forEach((key) => {
      const value = data.get(key);
      if (value) query.set(key, String(value));
    });
    router.push(`/inventory?${query.toString()}`);
  }

  return (
    <form className="hero-search" onSubmit={submit}>
      <label><span>What are you looking for?</span><input name="search" placeholder="Make, model, or keyword" /></label>
      <label><span>Body style</span><select name="body_style" defaultValue=""><option value="">Any style</option><option>SUV</option><option>Coupe</option><option>Sedan</option><option>Grand Tourer</option><option>Convertible</option></select></label>
      <label><span>Maximum price</span><select name="max_price" defaultValue=""><option value="">Any price</option><option value="100000">Up to $100k</option><option value="150000">Up to $150k</option><option value="200000">Up to $200k</option><option value="300000">Up to $300k</option></select></label>
      <button aria-label="Search inventory"><FontAwesomeIcon icon={faMagnifyingGlass} /><span>Search</span></button>
    </form>
  );
}
