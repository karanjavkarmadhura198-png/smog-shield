export function HealthDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      aria-label="Health Disclaimer"
      className={`rounded-2xl border border-amber-200 bg-amber-50/90 text-amber-950 ${
        compact ? "p-3 text-xs" : "p-4 text-xs sm:text-sm"
      }`}
    >
      <p className="font-semibold flex items-center gap-1.5">
        <span aria-hidden="true">⚕️</span>
        <span>Health &amp; Medical Disclaimer</span>
      </p>
      <p className="mt-1 leading-relaxed text-amber-900/90">
        Smog Shield provides general environmental and preventive guidance for informational
        purposes only. It is not medical advice, diagnosis, or treatment. Exposure and emission
        reductions are estimates. Always follow your physician&apos;s asthma or respiratory action
        plan, and seek urgent medical care if anyone experiences wheezing, chest tightness, or
        difficulty breathing.
      </p>
    </aside>
  );
}
