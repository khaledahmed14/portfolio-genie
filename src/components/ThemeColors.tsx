import { useState } from "react";
import {
  COLOR_PRESETS,
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  normalizeHex,
  readableOn,
  toRgba,
} from "../utils/colors";

const DEFAULT_BACKGROUND = "#0B0F19";

interface ColorFieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  onCommit: (hex: string) => void;
}

function ColorField({ id, label, hint, value, onCommit }: ColorFieldProps) {
  // The text box keeps what you are typing; the color is applied as soon as it is a valid hex.
  const [draft, setDraft] = useState<string>(value);
  const [lastValue, setLastValue] = useState<string>(value);
  if (value !== lastValue) {
    // the color changed from outside (swatch or preset): show it here too
    setLastValue(value);
    setDraft(value);
  }

  const invalid = draft.trim() !== "" && normalizeHex(draft) === null;

  const handleText = (text: string): void => {
    setDraft(text);
    const hex = normalizeHex(text);
    if (hex) onCommit(hex);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-hex`} className="text-[13px] font-semibold text-venom-text">
        {label} <span className="font-normal text-venom-muted">· {hint}</span>
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={value.toLowerCase()}
          onChange={(e) => onCommit(e.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-venom-border bg-venom-input p-1"
        />
        <input
          id={`${id}-hex`}
          type="text"
          value={draft}
          onChange={(e) => handleText(e.target.value)}
          onBlur={() => setDraft(value)}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid}
          placeholder="#F59E0B"
          className="w-28 rounded-xl border border-venom-border bg-venom-input px-3 py-2.5 font-mono text-[13px] uppercase text-venom-text outline-none transition placeholder:text-venom-muted focus:border-venom-gold focus:ring-2 focus:ring-venom-gold/20"
        />
        {invalid && <span className="text-[11px] text-red-400">Use a hex color like #F59E0B</span>}
      </div>
    </div>
  );
}

interface ThemeColorsProps {
  primary: string;
  secondary: string;
  background?: string;
  onChange: (patch: {
    primaryColor?: string;
    secondaryColor?: string;
    backgroundColor?: string;
  }) => void;
}

export default function ThemeColors({
  primary,
  secondary,
  background = DEFAULT_BACKGROUND,
  onChange,
}: ThemeColorsProps) {
  const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

  return (
    <section className="flex flex-col gap-4" aria-labelledby="theme-colors-title">
      <h3
        id="theme-colors-title"
        className="font-mono text-[12px] font-medium uppercase tracking-[0.18em] text-venom-muted"
      >
        Theme Colors
      </h3>

      <ColorField
        id="primary-color"
        label="Primary"
        hint="buttons, links, highlights"
        value={primary}
        onCommit={(hex) => onChange({ primaryColor: hex })}
      />
      <ColorField
        id="secondary-color"
        label="Secondary"
        hint="badges, tags, accents"
        value={secondary}
        onCommit={(hex) => onChange({ secondaryColor: hex })}
      />
      <ColorField
        id="background-color"
        label="Background"
        hint="page canvas & surfaces"
        value={background}
        onCommit={(hex) => onChange({ backgroundColor: hex })}
      />

      <div>
        <p className="mb-2 text-[12px] text-venom-muted">Presets</p>
        <div className="grid grid-cols-3 gap-2">
          {COLOR_PRESETS.map((preset) => {
            const selected = same(preset.primary, primary) && same(preset.secondary, secondary);
            return (
              <button
                key={preset.name}
                type="button"
                title={preset.name}
                aria-label={`${preset.name} preset`}
                aria-pressed={selected}
                onClick={() =>
                  onChange({ primaryColor: preset.primary, secondaryColor: preset.secondary })
                }
                className={`flex items-center justify-center gap-1.5 rounded-xl border bg-venom-input px-2 py-2.5 transition cursor-pointer hover:border-venom-gold/60 ${
                  selected ? "border-venom-gold ring-2 ring-venom-gold/30" : "border-venom-border"
                }`}
              >
                <span className="h-5 w-5 rounded-full border border-white/20" style={{ background: preset.primary }} />
                <span className="h-5 w-5 rounded-full border border-white/20" style={{ background: preset.secondary }} />
              </button>
            );
          })}
        </div>
      </div>

      <div
        data-testid="color-preview"
        className="flex flex-wrap items-center gap-2.5 rounded-xl border border-venom-border p-3"
        style={{
          background:
            background ||
            `linear-gradient(135deg, ${toRgba(primary, 0.18)}, ${toRgba(secondary, 0.14)})`,
          color: readableOn(background || DEFAULT_BACKGROUND),
        }}
      >
        <span
          className="text-[12px] font-semibold"
          style={{ color: readableOn(background || DEFAULT_BACKGROUND) }}
        >
          Preview
        </span>
        <span
          className="rounded-lg px-3 py-1.5 text-[12px] font-semibold"
          style={{ background: primary, color: readableOn(primary) }}
        >
          Primary button
        </span>
        <span
          className="rounded-full px-3 py-1 text-[12px]"
          style={{ background: secondary, color: readableOn(secondary) }}
        >
          Secondary badge
        </span>
      </div>

      <button
        type="button"
        onClick={() =>
          onChange({
            primaryColor: DEFAULT_PRIMARY,
            secondaryColor: DEFAULT_SECONDARY,
            backgroundColor: DEFAULT_BACKGROUND,
          })
        }
        className="self-start text-[12px] text-venom-secondary underline-offset-2 transition hover:text-venom-gold hover:underline cursor-pointer"
      >
        Reset colors
      </button>
    </section>
  );
}