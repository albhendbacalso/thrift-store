import { useEffect, useState } from 'react';
import { apiRequest } from './api/client';
import ProductCard from './components/ProductCard';

export default function App() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/products', { signal: controller.signal })
      .then((json) => {
        setProducts(json.data);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(`${err.code}: ${err.message}`);
        setStatus('error');
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <header>
        <h1>Thrift Store</h1>
      </header>
      <main>
        {status === 'loading' && <p>Loading products...</p>}
        {status === 'error' && <p role="alert">{error}</p>}
        {status === 'ready' && products.length === 0 && (
          <p>No items available right now.</p>
        )}
        {status === 'ready' && products.length > 0 && (
          <section className="product-grid" aria-label="Products">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </section>
        )}
      </main>
    </>
  );
}