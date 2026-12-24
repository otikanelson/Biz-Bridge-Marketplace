import type {
  HomeRails, LocalImage, Pricing, PricingType, RailService, ReviewPage, RichContent, Service,
  ServiceLocation, ServiceWithArtisan, AdvertBlock,
} from '@/types';
import { appendImage, del, get, post, put } from './client';

export type ServiceSort = 'newest' | 'oldest' | 'price_low' | 'price_high' | 'rating' | 'popular';
export interface ServiceFilters {
  search?: string;
  category?: string;
  location?: string;
  pricingType?: PricingType;
  minPrice?: string;
  maxPrice?: string;
  sort?: ServiceSort;
}
export interface ServicePage {
  services: ServiceWithArtisan[];
  total: number;
  page: number;
  pages: number;
}

export const getHomeRails = () => get<{ data: HomeRails }>('/services/home-rails').then((r) => r.data);
export const getFeatured = () => get<{ services: ServiceWithArtisan[] }>('/services/featured', { limit: 6 }).then((r) => r.services);
export const getServicesByIds = (ids: string[]) =>
  get<{ services: RailService[] }>('/services/by-ids', { ids: ids.join(',') }).then((r) => r.services);
export const browseServices = (filters: ServiceFilters, page: number) => {
  const params = Object.fromEntries(Object.entries({ ...filters, page, limit: 12 }).filter(([, v]) => v));
  return get<ServicePage>('/services', params);
};
export const getService = (id: string) => get<{ service: ServiceWithArtisan }>(`/services/${id}`).then((r) => r.service);
export const getServiceReviews = (id: string, page = 1, limit = 10) =>
  get<ReviewPage>(`/services/${id}/reviews`, { page, limit });
export const getMyServices = () => get<{ services: Service[] }>('/services/my-services').then((r) => r.services);
export const getBreakdown = (category: string) =>
  get<{ breakdown: { name: string; defaultPrice: number; duration: string; description: string }[] }>(
    `/services/categories/${encodeURIComponent(category)}/breakdown`,
  ).then((r) => r.breakdown);

export interface ServiceDraft {
  title: string;
  description: string;
  category: string;
  pricing: Pricing;
  locations: ServiceLocation[];
  tags: string[];
  isActive: boolean;
  newImages: LocalImage[];
  removeImages?: string[];
}
function toForm(d: ServiceDraft) {
  const form = new FormData();
  form.append('title', d.title.trim());
  form.append('description', d.description.trim());
  form.append('category', d.category);
  form.append('pricing', JSON.stringify(d.pricing));
  if (d.pricing.baseDuration) form.append('duration', d.pricing.baseDuration);
  form.append('locations', JSON.stringify(d.locations));
  form.append('tags', JSON.stringify(d.tags));
  form.append('isActive', String(d.isActive));
  if (d.removeImages?.length) form.append('removeImages', JSON.stringify(d.removeImages));
  d.newImages.forEach((img) => appendImage(form, 'images', img));
  return form;
}
export const createService = (d: ServiceDraft) => post<{ service: Service }>('/services', toForm(d)).then((r) => r.service);
export const updateService = (id: string, d: ServiceDraft) =>
  put<{ service: Service }>(`/services/${id}`, toForm(d)).then((r) => r.service);
export const setServiceActive = (id: string, isActive: boolean) => put(`/services/${id}`, { isActive });
export const deleteService = (id: string) => del(`/services/${id}`);

export const saveAdvert = (id: string, blocks: AdvertBlock[], enabled: boolean) =>
  put<{ richContent: RichContent }>(`/services/${id}/content`, { blocks, enabled });
export const deleteAdvert = (id: string) => del(`/services/${id}/content`);
export const uploadAdvertImage = (id: string, image: LocalImage) => {
  const form = new FormData();
  appendImage(form, 'image', image);
  return post<{ url: string }>(`/services/${id}/content/images`, form).then((r) => r.url);
};
