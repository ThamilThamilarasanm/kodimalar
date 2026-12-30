import { useEffect, useState } from 'react';
import {
  checkBusiness, placeholders, type Business, type BusinessField, type FieldErrors,
} from '../business.ts';
import { messageFor } from '../errors.ts';
import { getBusiness, saveBusiness } from '../supabase.ts';

type Field = { name: BusinessField; label: string; lines?: number; tamil?: boolean };
const pair = (name: 'hours' | 'location' | 'delivery' | 'story' | 'order_template' | 'enquiry_template',
  label: string, lines: number): Field[] => [
  { name: `${name}_en`, label: `${label} (English)`, lines },
  { name: `${name}_ta`, label: `${label} (Tamil)`, lines, tamil: true },
];

const groups: { title: string; hint?: string; fields: Field[] }[] = [
  {
    title: 'Contact',
    fields: [
      { name: 'whatsapp_number', label: 'WhatsApp number for orders' },
      { name: 'phone_number', label: 'Phone number for calls' },
      ...pair('hours', 'Opening hours', 1),
    ],
  },
  {
    title: 'About the business',
    fields: [...pair('location', 'Location', 1), ...pair('delivery', 'Delivery', 1), ...pair('story', 'Our story', 5)],
  },
  {
    title: 'WhatsApp messages',
    hint: `The app fills in ${placeholders.join(', ')}. Every message needs {code}.`,
    fields: [
      ...pair('order_template', 'Order message', 5),
      ...pair('enquiry_template', 'Message for a sold-out product', 3),
    ],
  },
];

export function BusinessPage({ onChange }: { onChange: (business: Business) => void }) {
  const [business, setBusiness] = useState<Business>();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [saved, setSaved] = useState(false);

  const load = () => {
    getBusiness().then(
      (details) => { setBusiness(details); setProblem(''); },
      (error) => setProblem(messageFor(error)),
    );
  };
  useEffect(load, []);

  const save = async (form: HTMLFormElement) => {
    const { details, errors: found } = checkBusiness(
      Object.fromEntries(new FormData(form)) as Business,
    );
    setErrors(found);
    setSaved(false);
    setProblem('');
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await saveBusiness(details);
      setBusiness(details);
      setSaved(true);
      onChange(details);
    } catch (error) {
      setProblem(messageFor(error)); // the form keeps what was typed
    } finally {
      setBusy(false);
    }
  };

  if (!business) {
    return problem ? (
      <>
        <p role="alert" className="message error">{problem}</p>
        <button className="primary" onClick={load}>Try again</button>
      </>
    ) : <p role="status">Loading…</p>;
  }
  return (
    <>
      <h1>Business details</h1>
      <p className="muted">Customers see these in the app after it refreshes.</p>
      <form
        className="panel" noValidate onChange={() => setSaved(false)}
        onSubmit={(event) => { event.preventDefault(); void save(event.currentTarget); }}
      >
        {groups.map(({ title, hint, fields }) => (
          <fieldset key={title} disabled={busy}>
            <legend>{title}</legend>
            {hint && <p className="muted">{hint}</p>}
            {fields.map(({ name, label, lines, tamil }) => {
              const shared = {
                id: name, name, defaultValue: business[name], lang: tamil ? 'ta' : undefined,
                'aria-invalid': Boolean(errors[name]), 'aria-describedby': `${name}-error`,
              };
              return (
                <div key={name}>
                  <label htmlFor={name}>{label}</label>
                  {lines ? <textarea {...shared} rows={lines} /> : <input {...shared} type="tel" />}
                  <p id={`${name}-error`} className="field-error">{errors[name]}</p>
                </div>
              );
            })}
          </fieldset>
        ))}
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="message error">Nothing was saved. Correct the fields marked above.</p>
        )}
        {problem && <p role="alert" className="message error">{problem}</p>}
        <p role="status" className={saved ? 'message success' : 'empty'}>{saved && 'Saved.'}</p>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </>
  );
}
