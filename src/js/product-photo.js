// Product photo (US-02.8). Decorative: the product name is always shown next to it.
export function productPhoto(document, id) {
  const img = document.createElement('img');
  Object.assign(img, { className: 'product-photo', alt: '' });
  img.setAttribute('loading', 'lazy');
  img.setAttribute('src', `assets/images/products/${id}.jpg`);
  return img;
}

export const TOOL_PHOTO_CREDIT = "Foto's van gereedschap: hubo.be en eigen 3D-beelden, gebruikt voor een schoolproject.";

// Tools that share a picture with the same tool of another job.
const TOOL_ALIAS = { tegelwaterpas: 'waterpas', rekwaterpas: 'waterpas', rekmeetlint: 'meetlint', 'kniebeschermers-tegels': 'kniebeschermers' };
export const toolPhotoSrc = (id) => `assets/images/tools/${TOOL_ALIAS[id] ?? id}.jpg`;

export function toolPhoto(document, id) {
  const img = productPhoto(document, id);
  img.className = 'product-photo tool-photo';
  img.setAttribute('src', toolPhotoSrc(id));
  return img;
}
