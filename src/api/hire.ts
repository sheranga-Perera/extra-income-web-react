import { apiRequest, type PageResponse } from './http';

export interface IndividualSearchResponse {
  id: string;
  userId: string | null;
  fullName: string;
  location: string;
  profession: string;
  skills: string;
  preferredCategories: string;
  preferredSectors: string;
  bio: string;
  phone: string;
  email: string;
}

export async function searchIndividuals(params: {
  skills?: string;
  location?: string;
  profession?: string;
} = {}, page = 0): Promise<PageResponse<IndividualSearchResponse>> {
  const query = new URLSearchParams();
  if (params.skills) query.set('skills', params.skills);
  if (params.location) query.set('location', params.location);
  if (params.profession) query.set('profession', params.profession);
  query.set('page', String(page));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiRequest(`/hire/individuals${suffix}`);
}
