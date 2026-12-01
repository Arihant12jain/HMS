import { api, asArray } from './client';
import { normalizeLocalIso } from '../lib/datetime';
import type { CreateReviewRequest, DoctorReviews, ReviewDto, ReviewEligibility, ReviewSummary } from '../types';

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || fallback);

export function normalizeReview(raw: Partial<ReviewDto> | null | undefined): ReviewDto | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: num(raw.id),
    rating: Math.min(5, Math.max(0, num(raw.rating))),
    comment: typeof raw.comment === 'string' && raw.comment.trim() ? raw.comment : null,
    createdAt: normalizeLocalIso(raw.createdAt),
    patientName: raw.patientName ?? null,
    patientImageUrl: raw.patientImageUrl ?? null,
  };
}

/** GET /api/reviews/doctor/{doctorId} */
export async function getDoctorReviews(doctorId: number): Promise<DoctorReviews> {
  const { data } = await api.get(`/api/reviews/doctor/${doctorId}`);
  const d = (data && typeof data === 'object' ? data : {}) as Partial<DoctorReviews>;
  const reviews = asArray<ReviewDto>(d.reviews)
    .map(normalizeReview)
    .filter((r): r is ReviewDto => r !== null);
  return { average: num(d.average), count: num(d.count, reviews.length), reviews };
}

/** GET /api/reviews/doctor/{doctorId}/eligibility */
export async function getReviewEligibility(doctorId: number): Promise<ReviewEligibility> {
  const { data } = await api.get(`/api/reviews/doctor/${doctorId}/eligibility`);
  const d = (data && typeof data === 'object' ? data : {}) as Partial<ReviewEligibility>;
  const reason = d.reason === 'NOT_PATIENT' || d.reason === 'NO_COMPLETED_APPOINTMENT' ? d.reason : null;
  return { canReview: d.canReview === true, reason, review: normalizeReview(d.review) };
}

/** POST /api/reviews. 201 = created, 200 = updated. 409 = no completed appointment. */
export async function submitReview(body: CreateReviewRequest): Promise<{ review: ReviewDto | null; created: boolean }> {
  const res = await api.post('/api/reviews', body);
  return { review: normalizeReview(res.data), created: res.status === 201 };
}

/** GET /api/reviews/summaries */
export async function getReviewSummaries(): Promise<ReviewSummary[]> {
  const { data } = await api.get('/api/reviews/summaries');
  return asArray<ReviewSummary>(data)
    .filter((s) => s && s.doctorId != null)
    .map((s) => ({ doctorId: num(s.doctorId), average: num(s.average), count: num(s.count) }));
}
