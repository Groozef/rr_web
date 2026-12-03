'use client';

export function PrintButton() {
  return <button className="btn btn-chip btn-sm" onClick={() => window.print()}>Распечатать / PDF</button>;
}
