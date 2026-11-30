// Wire types for the Hack-Overflow Spring Boot API. JSON is camelCase.

export type Role = 'PATIENT' | 'DOCTOR';

export interface Address {
  street?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

/** A user as the UI sees it. `password` is always stripped by sanitizeUser(). */
export interface User {
  id: number;
  email: string;
  fullName?: string | null;
  imageUrl?: string | null;
  role: Role;
  address?: Address | null;
}

/** ISO LocalDateTime with no timezone, e.g. "2026-12-01T10:30:00". */
export type LocalDateTimeString = string;

export interface Clinic {
  id: number;
  clinicName?: string | null;
  email?: string | null;
  speciality?: string | null;
  /** "HH:mm" */
  opening?: string | null;
  /** "HH:mm" */
  closing?: string | null;
  /** Normalised to minutes (the backend sends a Java Duration such as "PT30M"). */
  slotLength: number;
  /** Kilometres; only set by /getnearest. */
  distance?: number | null;
  doctor?: User | null;
  address?: Address | null;
}

/** A free, bookable slot row from GET /api/clinic/{doctorId}/slots. */
export interface Slot {
  id: number;
  startTime: LocalDateTimeString;
  endTime: LocalDateTimeString;
}

export interface TimeSlot {
  startTime: LocalDateTimeString;
  endTime: LocalDateTimeString;
}

export interface Appointment {
  id: number;
  doctor?: User | null;
  patient?: User | null;
  startTime: LocalDateTimeString;
  endTime: LocalDateTimeString;
  /** true = pending/upcoming, false = completed */
  status: boolean;
}

export interface AuthResponse {
  jwt: string;
  message?: string;
  role: Role;
  userId: number;
}

export interface AddressInput {
  street: string;
  city: string;
  latitude: number;
  longitude: number;
}

export interface SignupRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
  address: AddressInput;
}

export interface SigninRequest {
  email: string;
  password: string;
}

export interface CreateClinicRequest {
  clinicName: string;
  email: string;
  speciality: string;
  opening: string;
  closing: string;
  /** minutes; converted to an ISO-8601 duration on the wire */
  slotLength: number;
  address: AddressInput;
}

export interface CreateAppointmentRequest {
  doctorId: number;
  patientId: number;
  startTime: LocalDateTimeString;
  endTime: LocalDateTimeString;
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
export interface ReviewDto {
  id: number;
  /** 1..5 */
  rating: number;
  comment: string | null;
  createdAt: LocalDateTimeString;
  patientName: string | null;
  patientImageUrl: string | null;
}

export interface DoctorReviews {
  /** 0 when there are no reviews; one decimal otherwise. */
  average: number;
  count: number;
  /** Newest first. */
  reviews: ReviewDto[];
}

export interface ReviewEligibility {
  canReview: boolean;
  reason: null | 'NOT_PATIENT' | 'NO_COMPLETED_APPOINTMENT';
  /** The caller's existing review of this doctor, if any. */
  review: ReviewDto | null;
}

export interface ReviewSummary {
  doctorId: number;
  average: number;
  count: number;
}

export interface CreateReviewRequest {
  doctorId: number;
  rating: number;
  comment?: string;
}
