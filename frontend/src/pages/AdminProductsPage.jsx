import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPeso } from '../utils/currency';
import './AdminProductsPage.css';

const CATEGORIES = ['tops', 'bottoms', 'outerwear', 'dresses', 'accessories', 'shoes'];
const CONDITIONS = ['excellent', 'good', 'fair'];

const EMPTY_FORM = {
  name: '',
  description: '',
  category: 'tops',
  size: '',
  condition: 'good',
  price: '',
  imageText: '',
};

// One photo link per line, empty lines removed
function parseImageText(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function describeError(err) {
  if (Array.isArray(err.details) && err.details.length > 0) {
    return err.details.map((d) => `${d.field}: ${d.message}`).join(' · ');
  }
  return err.message;
}

export default function AdminProductsPage() {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editError, setEditError] = useState(null);

  const loadProducts = useCallback(
    async (signal) => {
      try {
        const json = await apiRequest('/admin/products', { token, signal });
        setProducts(json.data);
        setLoadError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setLoadError(`${err.code}: ${err.message}`);
      }
    },
    [token]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError(null);
    setMessage(null);

    const pesos = Number(form.price);
    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters.');
      return;
    }
    if (!form.size.trim()) {
      setFormError('Size is required.');
      return;
    }
    if (!Number.isFinite(pesos) || pesos < 20) {
      setFormError('Price must be at least ₱20.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        token,
        body: {
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          size: form.size.trim(),
          condition: form.condition,
          priceCentavos: Math.round(pesos * 100),
          imageUrls: parseImageText(form.imageText),
        },
      });
      setForm(EMPTY_FORM);
      setMessage('Product added.');
      await loadProducts();
    } catch (err) {
      setFormError(describeError(err));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(product) {
    setEditingId(product._id);
    setEditText((product.imageUrls || []).join('\n'));
    setEditError(null);
    setMessage(null);
  }

  async function saveImages(productId) {
    setEditError(null);
    setMessage(null);
    try {
      await apiRequest(`/admin/products/${productId}`, {
        method: 'PATCH',
        token,
        body: { imageUrls: parseImageText(editText) },
      });
      setEditingId(null);
      setMessage('Photos saved.');
      await loadProducts();
    } catch (err) {
      setEditError(describeError(err));
    }
  }

  return (
    <section className="admin-products">
      <h2>Admin: products</h2>
      <p>
        <Link to="/admin/offers">Go to offers</Link>
      </p>
      {message && <p role="status">{message}</p>}

      <h3>Add a product</h3>
      <form className="auth-page" onSubmit={handleCreate} noValidate>
        <div className="field">
          <label htmlFor="p-name">Name</label>
          <input id="p-name" type="text" value={form.name} onChange={(e) => updateForm('name', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="p-description">Description</label>
          <textarea
            id="p-description"
            rows={3}
            value={form.description}
            onChange={(e) => updateForm('description', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="p-category">Category</label>
          <select id="p-category" value={form.category} onChange={(e) => updateForm('category', e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="p-size">Size</label>
          <input id="p-size" type="text" value={form.size} onChange={(e) => updateForm('size', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="p-condition">Condition</label>
          <select id="p-condition" value={form.condition} onChange={(e) => updateForm('condition', e.target.value)}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="p-price">Price (pesos)</label>
          <input
            id="p-price"
            type="number"
            min="20"
            step="1"
            inputMode="numeric"
            value={form.price}
            onChange={(e) => updateForm('price', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="p-images">Photo links (one per line, https://, up to 5)</label>
          <textarea
            id="p-images"
            rows={4}
            placeholder="https://i.ibb.co/example/photo.jpg"
            value={form.imageText}
            onChange={(e) => updateForm('imageText', e.target.value)}
          />
        </div>

        {formError && <p role="alert">{formError}</p>}
        <button type="submit" disabled={saving}>
          {saving ? 'Adding...' : 'Add product'}
        </button>
      </form>

      <h3>All products ({products.length})</h3>
      {loadError && <p role="alert">{loadError}</p>}

      <ul className="admin-product-list">
        {products.map((product) => (
          <li key={product._id} className="admin-product">
            <div className="admin-product__row">
              {product.imageUrls?.[0] ? (
                <img src={product.imageUrls[0]} alt="" loading="lazy" />
              ) : (
                <div className="admin-product__noimg">No photo</div>
              )}
              <div>
                <strong>{product.name}</strong>
                <p>
                  {formatPeso(product.priceCentavos)} · {product.status} · {product.imageUrls?.length || 0} photo(s)
                </p>
                <button type="button" onClick={() => startEdit(product)}>
                  Edit photos
                </button>
              </div>
            </div>

            {editingId === product._id && (
              <div>
                <label htmlFor={`edit-${product._id}`}>Photo links (one per line)</label>
                <textarea
                  id={`edit-${product._id}`}
                  rows={4}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                />
                {editError && <p role="alert">{editError}</p>}
                <button type="button" onClick={() => saveImages(product._id)}>
                  Save photos
                </button>{' '}
                <button type="button" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}