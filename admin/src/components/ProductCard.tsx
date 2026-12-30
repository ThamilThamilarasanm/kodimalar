import { useState } from 'react';
import { messageFor } from '../errors.ts';
import { parsePrice } from '../pages/filterProducts.ts';
import { photoUrl, type Product } from '../supabase.ts';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});

type Change = { price?: number; available?: boolean };
type Result = { ok: boolean; text: string };

export function ProductCard({ product, onSave }: {
  product: Product;
  onSave: (change: Change) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [editingPrice, setEditingPrice] = useState(false);
  const [result, setResult] = useState<Result>();

  const save = async (change: Change, done: string): Promise<boolean> => {
    setBusy(true);
    setResult(undefined);
    try {
      await onSave(change);
      setResult({ ok: true, text: done });
      return true;
    } catch (error) {
      setResult({ ok: false, text: messageFor(error) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const savePrice = async (text: string) => {
    const price = parsePrice(text);
    if (price === null) {
      setResult({ ok: false, text: 'Write a whole number, such as 1499, without ₹ or commas.' });
    } else if (await save({ price }, `${product.name_en}: price changed to ${rupees.format(price)}.`)) {
      setEditingPrice(false);
    }
  };

  const status = !product.active ? 'Hidden' : product.available ? 'Available' : 'Sold out';
  return (
    <li className="card" aria-label={`${product.code} ${product.name_en}`}>
      {product.thumb
        ? <img src={photoUrl(product.thumb)} alt="" loading="lazy" width={72} height={96} />
        : <div className="no-photo">No photo</div>}
      <div className="details">
        <p className="muted">{product.code}</p>
        <h2>{product.name_en}</h2>
        <p>
          <strong className="price">{rupees.format(product.price)}</strong>{' '}
          {product.mrp && <span className="muted">MRP {rupees.format(product.mrp)}</span>}
        </p>
        <p>Status: <strong className={status === 'Available' ? 'available' : 'unavailable'}>{status}</strong></p>
      </div>
      <div className="actions">
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void save(
            { available: !product.available },
            `${product.name_en} is now ${product.available ? 'sold out' : 'available'}.`,
          )}
        >
          {busy ? 'Saving…' : product.available ? 'Mark sold out' : 'Mark available'}
        </button>
        {!editingPrice && (
          <button className="link" disabled={busy} onClick={() => setEditingPrice(true)}>
            Change price
          </button>
        )}
        {editingPrice && (
          <form
            className="price-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void savePrice(String(new FormData(event.currentTarget).get('price')));
            }}
          >
            <label>
              New price (₹)
              <input name="price" inputMode="numeric" autoFocus defaultValue={product.price} />
            </label>
            <button className="secondary" disabled={busy}>Save</button>
            <button type="button" className="link" onClick={() => setEditingPrice(false)}>Cancel</button>
          </form>
        )}
      </div>
      <p
        role={result && !result.ok ? 'alert' : 'status'}
        className={result ? `message ${result.ok ? 'success' : 'error'}` : 'empty'}
      >
        {result?.text}
      </p>
    </li>
  );
}
