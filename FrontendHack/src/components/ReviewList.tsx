import { MessageSquareText } from 'lucide-react';
import { StaggerItem, StaggerList } from './motion';
import { StarRating } from './StarRating';
import { Avatar, EmptyState, Skeleton } from './ui';
import { formatDate } from '../lib/datetime';
import type { ReviewDto } from '../types';

export function ReviewList({
  reviews,
  loading,
  emptyText = 'No reviews yet.',
}: {
  reviews: ReviewDto[];
  loading?: boolean;
  emptyText?: string;
}) {
  if (loading) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading reviews">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card flex gap-4 p-5">
            <Skeleton className="h-10 w-10 shrink-0 !rounded-full" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
        <span className="sr-only">Loading reviews…</span>
      </div>
    );
  }
  if (reviews.length === 0) {
    return (
      <EmptyState icon={<MessageSquareText className="h-7 w-7" strokeWidth={1.5} />} title="No reviews yet">
        {emptyText}
      </EmptyState>
    );
  }
  return (
    <StaggerList className="space-y-4" role="list" aria-label="Patient reviews">
      {reviews.map((r) => (
        <StaggerItem key={r.id} role="listitem" className="card p-5">
          <div className="flex items-start gap-4">
            <Avatar src={r.patientImageUrl} name={r.patientName} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="truncate font-serif text-lg text-navy">{r.patientName || 'A patient'}</p>
                <time dateTime={r.createdAt} className="text-sm text-ink-muted">
                  {formatDate(r.createdAt)}
                </time>
              </div>
              <StarRating value={r.rating} size={14} className="mt-0.5" />
              {r.comment && <p className="mt-2 whitespace-pre-line break-words text-ink">{r.comment}</p>}
            </div>
          </div>
        </StaggerItem>
      ))}
    </StaggerList>
  );
}
