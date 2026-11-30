import { Link } from 'react-router-dom';
import { formatPeso } from '../utils/currency';

export default function ProductCard({ product }) {
  const image = product.imageUrls?.[0];

  return (
    <Link to={`/products/${product._id}`} className="product-card-link">
      <article className="product-card">
        {image ? (
          <img
            src={image}
            alt={product.name}
            width="600"
            height="800"
            loading="lazy"
          />
        ) : (
          <div className="product-card__placeholder" aria-hidden="true" />
        )}
        <h2 className="product-card__name">{product.name}</h2>
        <p className="product-card__meta">
          Size {product.size} · {product.condition}
        </p>
        <p className="product-card__price">{formatPeso(product.priceCentavos)}</p>
      </article>
    </Link>
  );
}