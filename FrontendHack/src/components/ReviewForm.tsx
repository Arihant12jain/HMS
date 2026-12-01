import { useState, type FormEvent } from 'react';
import { RatingInput } from './RatingInput';
import { Button } from './ui';
import type { ReviewDto } from '../types';

export const MAX_COMMENT = 1000;

export function ReviewForm({
  review,
  loading,
  onSubmit,
}: {
  review?: ReviewDto | null;
  loading?: boolean;
  onSubmit: (v: { rating: number; comment: string }) => void;
}) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [touched, setTouched] = useState(false);
  const editing = !!review;
  const missing = touched && rating < 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (rating < 1 || loading) return;
    onSubmit({ rating, comment: comment.trim() });
  };

  return (
    <form onSubmit={submit} className="card space-y-5 p-6" aria-labelledby="review-form-h" noValidate>
      <h3 id="review-form-h" className="text-xl">
        {editing ? 'Update your review' : 'Share your experience'}
      </h3>
      <div>
        <RatingInput
          value={rating}
          onChange={(n) => {
            setRating(n);
            setTouched(true);
          }}
          disabled={loading}
        />
        {missing && (
          <p role="alert" className="mt-1.5 text-sm text-burgundy">
            Please choose a rating from 1 to 5 stars.
          </p>
        )}
      </div>
      <div>
        <label htmlFor="review-comment" className="mb-1.5 block text-sm font-medium text-navy">
          Your feedback (optional)
        </label>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={MAX_COMMENT}
          value={comment}
          disabled={loading}
          onChange={(e) => setComment(e.target.value)}
          aria-describedby="review-count"
          placeholder="How was your visit?"
          className="input resize-y"
        />
        <p id="review-count" className="mt-1 text-right text-xs text-ink-muted">
          {comment.length} / {MAX_COMMENT}
        </p>
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          {editing ? 'Update review' : 'Submit review'}
        </Button>
      </div>
    </form>
  );
}
