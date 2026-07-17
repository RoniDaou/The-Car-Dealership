/** Client-side payment calculator for illustrative buy planning. */

"use client";

import { useMemo, useState } from "react";

function money(value: number) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(safeValue);
}

export function FinanceCalculator({ initialPrice = 120000 }: { initialPrice?: number }) {
  const [price, setPrice] = useState(initialPrice);
  const [down, setDown] = useState(Math.round(initialPrice * 0.2));
  const [term, setTerm] = useState(60);
  const [rate, setRate] = useState(6.5);

  const payment = useMemo(() => {
    const safePrice = Math.max(Number.isFinite(price) ? price : 0, 0);
    const safeDown = Math.min(Math.max(Number.isFinite(down) ? down : 0, 0), safePrice);
    const safeTerm = Math.max(Number.isFinite(term) ? term : 1, 1);
    const safeRate = Math.min(Math.max(Number.isFinite(rate) ? rate : 0, 0), 100);
    const principal = safePrice - safeDown;
    const monthlyRate = safeRate / 100 / 12;
    if (!monthlyRate) return principal / safeTerm;
    const factor = Math.pow(1 + monthlyRate, safeTerm);
    return principal * (monthlyRate * factor) / (factor - 1);
  }, [price, down, term, rate]);

  return (
    <div className="calculator-card">
      <div className="calculator-card__result" aria-live="polite">
        <span>Estimated monthly payment</span>
        <strong>{money(payment)}</strong>
        <small>Illustrative estimate before taxes, fees, approval, and country-specific terms.</small>
      </div>
      <div className="form-grid form-grid--two">
        <label>
          Vehicle price
          <input type="number" min={1} step={500} value={price} onChange={(event) => setPrice(Number(event.target.value))} />
        </label>
        <label>
          Down payment
          <input type="number" min={0} max={Math.max(price, 0)} step={500} value={down} onChange={(event) => setDown(Number(event.target.value))} />
        </label>
        <label>
          Term
          <select value={term} onChange={(event) => setTerm(Number(event.target.value))}>
            {[36, 48, 60, 72, 84, 96].map((months) => (
              <option key={months} value={months}>{months} months</option>
            ))}
          </select>
        </label>
        <label>
          APR %
          <input type="number" min={0} max={100} step="0.1" value={rate} onChange={(event) => setRate(Number(event.target.value))} />
        </label>
      </div>
    </div>
  );
}
