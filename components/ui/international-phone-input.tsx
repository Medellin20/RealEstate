'use client';

import * as React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import PhoneInput, { getCountries, getCountryCallingCode, isSupportedCountry, type Country } from 'react-phone-number-input/max';
import flags from 'react-phone-number-input/flags';
import dutchLabels from 'react-phone-number-input/locale/nl';
import { cn } from '@/lib/utils/cn';
import { Input } from './input';

const countries = getCountries();
const countryNames = new Intl.DisplayNames('nl', { type: 'region', fallback: 'none' });
const labels = { ...dutchLabels };
for (const country of countries) {
  labels[country] = countryNames.of(country) ?? dutchLabels[country];
}
const callingPrefixes = new Set(countries.map((country) => `+${getCountryCallingCode(country)}`));

function CountryFlag({ country }: { country: Country }) {
  const Flag = flags[country];
  return (
    <span aria-hidden="true" className="flex h-4 w-6 shrink-0 items-center overflow-hidden rounded-sm">
      {Flag && <Flag title={labels[country]} />}
    </span>
  );
}

type CountrySelectProps = {
  value: Country;
  onChange: (country: Country) => void;
  options: { value: Country; label: string }[];
};

function normalizeSearch(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function CountrySelect({ value, onChange, options }: CountrySelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const panelId = React.useId();
  const term = normalizeSearch(query.trim());
  const matches = options.filter(({ value: country, label }) =>
    normalizeSearch(`${label} ${country} +${getCountryCallingCode(country)}`).includes(term)
  );

  React.useEffect(() => {
    if (!open) return;
    search.current?.focus();

    function closeOnOutsideClick(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  return (
    <div
      ref={root}
      className="shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return;
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Landcode kiezen, ${labels[value]}, +${getCountryCallingCode(value)}`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="flex h-11 items-center gap-1.5 rounded-l-xl border border-ink-200 bg-white px-2.5 hover:bg-sand-100 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-700/30"
        onClick={() => {
          setQuery('');
          setOpen(!open);
        }}
      >
        <CountryFlag country={value} />
        <ChevronDown aria-hidden="true" className="h-4 w-4 text-ink-500" />
      </button>
      {open && (
        <div id={panelId} className="absolute left-0 top-full z-30 mt-1 w-full max-w-sm rounded-xl border border-ink-200 bg-white p-2 shadow-lg">
          <Input
            ref={search}
            type="search"
            aria-label="Zoek land of landcode"
            placeholder="Zoek land of landcode"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (matches.length === 1) onChange(matches[0].value);
              }
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                document.getElementById(panelId)?.querySelector('button')?.focus();
              }
            }}
          />
          <ul aria-label="Landen en landcodes" className="mt-1 max-h-56 overflow-y-auto overscroll-contain">
            {matches.map(({ value: country, label }) => (
              <li key={country}>
                <button
                  type="button"
                  aria-pressed={value === country}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm text-ink hover:bg-sand-100 focus-visible:bg-sand-100"
                  onClick={() => onChange(country)}
                >
                  <CountryFlag country={country} />
                  <span className="min-w-0 flex-1">{label}</span>
                  <span className="shrink-0 tabular-nums text-ink-700">+{getCountryCallingCode(country)}</span>
                  <Check aria-hidden="true" className={cn('h-4 w-4 shrink-0', value !== country && 'invisible')} />
                </button>
              </li>
            ))}
          </ul>
          {matches.length === 0 && <p role="status" className="px-2 py-3 text-sm text-ink-700">Geen landen gevonden.</p>}
        </div>
      )}
    </div>
  );
}

function browserCountry(): Country {
  for (const language of navigator.languages) {
    try {
      const region = new Intl.Locale(language).region;
      if (region && isSupportedCountry(region as Country)) return region as Country;
    } catch {
      // Ignore malformed language tags.
    }
  }
  return 'NL';
}

type InternationalPhoneInputProps = {
  value?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  message?: string;
  required?: boolean;
};

export const InternationalPhoneInput = React.forwardRef<HTMLInputElement, InternationalPhoneInputProps>(
  ({ value, onChange, onBlur, message, required }, ref) => {
    const [country, setCountry] = React.useState<Country>('NL');
    const startedEditing = React.useRef(false);

    React.useEffect(() => {
      setCountry(browserCountry());
      const controller = new AbortController();

      fetch('/api/phone-country', { signal: controller.signal })
        .then((response) => response.ok ? response.json() : null)
        .then((result) => {
          if (!controller.signal.aborted && !startedEditing.current &&
              typeof result?.country === 'string' && isSupportedCountry(result.country)) {
            setCountry(result.country);
          }
        })
        .catch(() => {});

      return () => controller.abort();
    }, []);

    return (
      <div onFocusCapture={() => { startedEditing.current = true; }}>
        <PhoneInput
          // The library forwards its ref to the input at runtime.
          ref={ref as unknown as React.Ref<React.ComponentRef<typeof PhoneInput>>}
          id="phone"
          name="phone"
          value={value || undefined}
          onChange={(number) => onChange(number && !callingPrefixes.has(number) ? number : '')}
          onBlur={onBlur}
          defaultCountry={country}
          labels={labels}
          international
          countryCallingCodeEditable={false}
          addInternationalOption={false}
          countrySelectComponent={CountrySelect}
          inputComponent={Input}
          inputMode="tel"
          autoComplete="tel"
          aria-required={required || undefined}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? 'phone-error' : undefined}
          className="relative flex min-w-0"
          numberInputProps={{ className: 'min-w-0 rounded-l-none border-l-0', error: message }}
        />
        {message && <p id="phone-error" className="mt-1.5 text-xs font-medium text-brick-500">{message}</p>}
      </div>
    );
  }
);
InternationalPhoneInput.displayName = 'InternationalPhoneInput';
