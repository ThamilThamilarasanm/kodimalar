import { useEffect, useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ApiError, messageFor } from '../errors.ts';
import { listProducts, quickEdit, type Product } from '../supabase.ts';
import { filterProducts, shows, type Show } from './filterProducts.ts';

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>();
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [show, setShow] = useState<Show>('All');
  const [edited, setEdited] = useState<ReadonlySet<string>>(new Set());

  const load = () =>
    listProducts().then(
      (list) => { setProducts(list); setLoadError(''); },
      (error) => setLoadError(messageFor(error)),
    );
  useEffect(() => { void load(); }, []);

  const visible = useMemo(
    () => filterProducts(products ?? [], search, show, edited),
    [products, search, show, edited],
  );

  const save = async (product: Product, change: { price?: number; available?: boolean }) => {
    setEdited((codes) => new Set(codes).add(product.code));
    try {
      const saved = await quickEdit(product, change);
      setProducts((list) => list?.map((p) => (p.code === saved.code ? { ...p, ...saved } : p)));
    } catch (error) {
      // Show what the other person saved, so it can be checked.
      if (error instanceof ApiError && error.code === 'PRODUCT_CHANGED') await load();
      throw error;
    }
  };

  if (!products) {
    return loadError ? (
      <>
        <p role="alert" className="message error">{loadError}</p>
        <button className="primary" onClick={() => void load()}>Try again</button>
      </>
    ) : <p role="status">Loading products…</p>;
  }
  return (
    <>
      <h1>Products</h1>
      <div className="filters">
        <label>
          Search
          <input
            type="search" value={search} placeholder="Code or name"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Show
          <select
            value={show}
            onChange={(event) => { setShow(event.target.value as Show); setEdited(new Set()); }}
          >
            {shows.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="muted">
        {visible.length} of {products.length} {products.length === 1 ? 'product' : 'products'}
      </p>
      <ul className="products">
        {visible.map((product) => (
          <ProductCard key={product.code} product={product} onSave={(change) => save(product, change)} />
        ))}
      </ul>
    </>
  );
}
