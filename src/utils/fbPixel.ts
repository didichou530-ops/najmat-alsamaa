/**
 * ربط Meta Pixel — أحداث المتجر (Najmat Al Samaa).
 *
 * الـ Pixel ID: 1842120220373667 (مجموعة بيانات «Najmat Al Samaa Website»
 * في Meta Business Suite → Sources de données).
 *
 * الكود الأساسي (fbq + PageView) موجود في index.html،
 * ومن هنا نُطلق أحداث التجارة فقط: ViewContent / AddToCart / InitiateCheckout / Purchase.
 *
 * ملاحظات:
 * - لا تتبَّع لوحة التحكم (نطاق admin) كي لا تتلوّث بيانات الزوار.
 * - كل النداءات محكومة بـ try/catch فلا تعطّل المتجر إن فشل التتبّع.
 */
import type { Product } from '../types';

type Fbq = (type: 'track', event: string, data?: Record<string, unknown>) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

/** العملة المعتمدة في المتجر (دينار جزائري). */
const CURRENCY = 'DZD';

export interface TrackableItem {
  product: Product;
  quantity: number;
}

const canTrack = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.fbq === 'function' &&
  !window.location.host.includes('admin');

/** إطلاق حدث عام (آمن: لا يرمي أخطاء أبداً). */
export const trackEvent = (event: string, data?: Record<string, unknown>): void => {
  if (!canTrack()) return;
  try {
    window.fbq!('track', event, data);
  } catch {
    /* التتبّع لا يجب أن يؤثر على المتجر */
  }
};

const toContents = (items: TrackableItem[]) =>
  items.map(({ product, quantity }) => ({
    id: product.id,
    quantity,
    item_price: product.priceDZD
  }));

const totalValue = (items: TrackableItem[]) =>
  items.reduce((sum, { product, quantity }) => sum + product.priceDZD * quantity, 0);

const totalItems = (items: TrackableItem[]) =>
  items.reduce((sum, { quantity }) => sum + quantity, 0);

/** فتح صفحة منتج. */
export const trackViewContent = (product: Product): void =>
  trackEvent('ViewContent', {
    content_ids: [product.id],
    content_type: 'product',
    content_name: product.name,
    content_category: product.category,
    value: product.priceDZD,
    currency: CURRENCY
  });

/** إضافة منتج إلى السلة. */
export const trackAddToCart = (product: Product, quantity = 1): void =>
  trackEvent('AddToCart', {
    content_ids: [product.id],
    content_type: 'product',
    content_name: product.name,
    content_category: product.category,
    num_items: quantity,
    value: product.priceDZD * quantity,
    currency: CURRENCY
  });

/** بدء إتمام الطلب (فتح نافذة الدفع). */
export const trackInitiateCheckout = (items: TrackableItem[]): void => {
  if (!items.length) return;
  trackEvent('InitiateCheckout', {
    contents: toContents(items),
    content_type: 'product',
    num_items: totalItems(items),
    value: totalValue(items),
    currency: CURRENCY
  });
};

/** تأكيد الطلب (الدفع عند الاستلام). */
export const trackPurchase = (items: TrackableItem[], orderTotalDZD: number): void => {
  if (!items.length) return;
  trackEvent('Purchase', {
    contents: toContents(items),
    content_type: 'product',
    num_items: totalItems(items),
    value: orderTotalDZD,
    currency: CURRENCY
  });
};
