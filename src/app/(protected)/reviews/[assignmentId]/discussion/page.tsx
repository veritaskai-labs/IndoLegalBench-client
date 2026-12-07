'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { CommentDiscussion } from '@/components/reviews/CommentDiscussion';
import { EmptyState, LoadingState } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { both, messages } from '@/lib/i18n/locale';
import { useText } from '@/lib/i18n/LocaleProvider';
import { decodeRouteParam } from '@/lib/routeParams';

const COPY = messages(both({
  unavailable: ['Diskusi tidak tersedia untuk peran Anda.', 'Discussion is not available for your role.'],
}));

export default function DiscussionPage() {
  const copy = useText(COPY);
  const assignmentId = decodeRouteParam(useParams<{ assignmentId: string }>().assignmentId);
  const from = useSearchParams().get('from');
  const auth = useAuth();
  if (auth.status !== 'authenticated') return <LoadingState />;
  if (auth.user.role === 'viewer') return <EmptyState title={copy.unavailable} />;
  return <CommentDiscussion key={assignmentId} assignmentId={assignmentId} from={from} />;
}
