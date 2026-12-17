// Product photo (US-02.8). Decorative: the product name is always shown next to it.
export function productPhoto(document, id) {
  const img = document.createElement('img');
  Object.assign(img, { className: 'product-photo', alt: '' });
  img.setAttribute('loading', 'lazy');
  img.setAttribute('src', `assets/images/products/${id}.jpg`);
  return img;
}
