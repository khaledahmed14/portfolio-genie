interface CodeInjectionContainerProps {
  /** A complete HTML page (built by the backend). Empty = nothing generated yet. */
  document?: string;
}

export default function CodeInjectionContainer({ document }: CodeInjectionContainerProps) {
  if (document) {
    return (
      <div className="w-full h-[600px] rounded-2xl border border-venom-border bg-venom-card/60 p-2 shadow-2xl backdrop-blur-md transition-colors duration-300 sm:h-[700px]">
        {/*
          The generated site is untrusted code. `sandbox` WITHOUT allow-same-origin gives it a
          throw-away origin: it can run its own scripts but cannot read this app's cookies,
          storage or API. (The page also carries a CSP that blocks all network requests.)
        */}
        <iframe
          title="Generated portfolio preview"
          srcDoc={document}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-xl bg-white"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-[600px] rounded-2xl border border-venom-border bg-venom-card/60 p-4 shadow-2xl backdrop-blur-md flex items-center justify-center transition-colors duration-300">
      <div className="w-full h-full rounded-xl border border-dashed border-venom-border bg-venom-input flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-venom-gold/15 border border-venom-gold/30 flex items-center justify-center mb-3 shadow-gold-glow-sm">
          <span className="text-venom-gold text-lg font-mono">&lt;/&gt;</span>
        </div>

        <p className="text-venom-muted text-sm font-sans">
          Generated Portfolio Preview Space
        </p>
      </div>
    </div>
  );
}
