import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { createClinic, updateClinic, findAllClinics, getAvailableSlots, getClinicByDoctor, getNearestClinics, searchClinics } from '../api/clinics';
import {
  cancelAppointment,
  bookAppointment,
  getDoctorAppointments,
  getPatientAppointments,
  toggleAppointmentStatus,
} from '../api/appointments';
import { getProfile } from '../api/users';
import { getDoctorReviews, getReviewEligibility, getReviewSummaries, submitReview } from '../api/reviews';
import { errorCodeOf, toFriendlyError } from '../api/client';
import type { Appointment, Clinic, CreateClinicRequest, CreateReviewRequest, Slot } from '../types';

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------
export const keys = {
  profile: ['profile'] as const,
  clinics: ['clinics'] as const,
  nearest: (lat: number, lng: number, r: number) => ['clinics', 'nearest', lat, lng, r] as const,
  search: (q: string) => ['clinics', 'search', q] as const,
  clinicByDoctor: (id: number) => ['clinic', 'doctor', id] as const,
  slots: (doctorId: number, date: string) => ['slots', doctorId, date] as const,
  reviews: (doctorId: number) => ['reviews', 'doctor', doctorId] as const,
  eligibility: (doctorId: number) => ['reviews', 'eligibility', doctorId] as const,
  reviewSummaries: ['reviews', 'summaries'] as const,
  appointments: (role: string | null, userId: number | null) => ['appointments', role, userId] as const,
};

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
export function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export interface GeoState {
  status: 'idle' | 'loading' | 'ready' | 'denied' | 'unsupported' | 'error';
  coords: { lat: number; lng: number } | null;
  /** Reported accuracy radius in metres (desktop browsers are often IP-based and off by tens of km). */
  accuracy: number | null;
  /** True when the position was chosen by the user instead of the browser. */
  manual: boolean;
}

/** Browser geolocation. Call `request()` from a user gesture; `setManual()` overrides a wrong fix. */
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: 'idle', coords: null, accuracy: null, manual: false });
  const request = () => {
    if (!('geolocation' in navigator)) {
      setState({ status: 'unsupported', coords: null, accuracy: null, manual: false });
      return;
    }
    setState((s) => ({ ...s, status: 'loading' }));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          status: 'ready',
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
          manual: false,
        }),
      // Keep a manually chosen position if a later browser lookup fails.
      (err) =>
        setState((s) =>
          s.manual && s.coords
            ? { ...s, status: 'ready' }
            : { status: err.code === err.PERMISSION_DENIED ? 'denied' : 'error', coords: null, accuracy: null, manual: false },
        ),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };
  const setManual = (lat: number, lng: number) =>
    setState({ status: 'ready', coords: { lat, lng }, accuracy: null, manual: true });
  return { ...state, request, setManual };
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------
export function useProfile() {
  const { isAuthenticated } = useAuth();
  return useQuery({ queryKey: keys.profile, queryFn: getProfile, enabled: isAuthenticated, staleTime: 5 * 60_000 });
}

export function useClinics() {
  return useQuery({ queryKey: keys.clinics, queryFn: findAllClinics, staleTime: 60_000 });
}

export function useNearestClinics(coords: { lat: number; lng: number } | null, radiusKm: number) {
  return useQuery({
    queryKey: coords ? keys.nearest(coords.lat, coords.lng, radiusKm) : ['clinics', 'nearest', 'none'],
    queryFn: () => getNearestClinics(coords!.lat, coords!.lng, radiusKm),
    enabled: !!coords,
    placeholderData: (prev) => prev,
  });
}

export function useClinicSearch(query: string, speciality: string | null) {
  const q = (speciality ?? query).trim();
  return useQuery({
    queryKey: keys.search(q),
    queryFn: () => searchClinics(q),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useClinicByDoctor(doctorId: number | null) {
  return useQuery({
    queryKey: keys.clinicByDoctor(doctorId ?? -1),
    // Always ask the server. An earlier version read the clinic out of the cached /findall list,
    // which is not refreshed after an edit, so a stale copy overwrote freshly saved values.
    queryFn: (): Promise<Clinic | null> => getClinicByDoctor(doctorId!),
    enabled: doctorId != null && !Number.isNaN(doctorId),
    refetchOnMount: 'always',
  });
}

export function useSlots(doctorId: number | null, date: string) {
  return useQuery({
    queryKey: keys.slots(doctorId ?? -1, date),
    queryFn: () => getAvailableSlots(doctorId!, date),
    enabled: doctorId != null && !!date,
    staleTime: 0,
  });
}

/** The signed-in user's appointments (patient or doctor), via the per-user endpoints. */
export function useMyAppointments() {
  const { role, userId } = useAuth();
  const query = useQuery({
    queryKey: keys.appointments(role, userId),
    queryFn: () => (role === 'DOCTOR' ? getDoctorAppointments(userId!) : getPatientAppointments(userId!)),
    enabled: !!role && userId != null,
  });
  const all = query.data ?? [];
  return {
    ...query,
    upcoming: all.filter((a) => a.status),
    past: all.filter((a) => !a.status).reverse(),
  };
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------
const BOOKING_MESSAGES: Record<string, string> = {
  SLOT_TAKEN: 'That time was just taken. Please choose another slot.',
  PATIENT_BUSY: 'You already have an appointment at that time.',
  SLOT_IN_PAST: 'That time has already passed.',
  OUTSIDE_BOOKING_WINDOW: 'You can book up to 60 days ahead.',
  SLOT_NOT_FOUND: 'That slot is no longer available.',
  NOT_CANCELLABLE: 'Only upcoming appointments can be cancelled.',
  TOO_LATE: 'This visit has already started, so it can no longer be cancelled.',
};

/** Calm, user-facing text for a book/cancel failure, keyed by the server's error code. */
export function bookingErrorMessage(err: unknown): string {
  const code = errorCodeOf(err);
  return (code && BOOKING_MESSAGES[code]) || toFriendlyError(err);
}

/** Book a slot by id. The server is the authority: it claims the slot atomically and rejects conflicts. */
export function useBookAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slot: Slot) => bookAppointment(slot.id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
    },
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => cancelAppointment(id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['slots'] });
    },
  });
}

/**
 * Mark an appointment completed. The endpoint TOGGLES server-side, so we only ever send it for a
 * pending appointment, and `mutateAsync` is guarded against re-entry while a call is in flight.
 */
export function useCompleteAppointment() {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (appt: Appointment) => {
      if (!appt.status) return Promise.reject(new Error('Already completed.'));
      return toggleAppointmentStatus(appt.id);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['appointments'] }),
  });
  return mutation;
}

export function useUpdateClinic() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (body: CreateClinicRequest) => updateClinic(body),
    onSuccess: (clinic) => {
      if (userId != null) qc.setQueryData(keys.clinicByDoctor(userId), clinic);
      qc.invalidateQueries({ queryKey: keys.clinics });
      // Covers nearest/search results, which share the ['clinics'] prefix.
      qc.invalidateQueries({ queryKey: ['clinics'] });
    },
  });
}

export function useCreateClinic() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (body: CreateClinicRequest) => createClinic(body),
    onSuccess: (clinic) => {
      if (userId != null) qc.setQueryData(keys.clinicByDoctor(userId), clinic);
      qc.invalidateQueries({ queryKey: keys.clinics });
    },
  });
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
const validId = (id: number | null | undefined): id is number => id != null && Number.isFinite(id);

export function useDoctorReviews(doctorId: number | null) {
  return useQuery({
    queryKey: keys.reviews(doctorId ?? -1),
    queryFn: () => getDoctorReviews(doctorId!),
    enabled: validId(doctorId),
  });
}

/** Only patients can review, so the eligibility check is skipped for everyone else. */
export function useReviewEligibility(doctorId: number | null) {
  const { role } = useAuth();
  return useQuery({
    queryKey: keys.eligibility(doctorId ?? -1),
    queryFn: () => getReviewEligibility(doctorId!),
    enabled: role === 'PATIENT' && validId(doctorId),
  });
}

export function useReviewSummaries() {
  return useQuery({ queryKey: keys.reviewSummaries, queryFn: getReviewSummaries, staleTime: 60_000 });
}

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateReviewRequest) => submitReview(body),
    onSuccess: (_res, body) => {
      qc.invalidateQueries({ queryKey: keys.reviews(body.doctorId) });
      qc.invalidateQueries({ queryKey: keys.eligibility(body.doctorId) });
      qc.invalidateQueries({ queryKey: keys.reviewSummaries });
    },
  });
}
