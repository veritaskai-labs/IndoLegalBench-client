import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '@/lib/i18n/LocaleProvider';
import { session } from '@/test/authMock';
import DiscussionPage from './page';

const search = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({ useParams: () => ({ assignmentId: 'a%2Fb' }), useSearchParams: () => search.params }));
vi.mock('@/hooks/useAuth', async () => await import('@/test/authMock'));
vi.mock('@/components/reviews/CommentDiscussion', () => ({ CommentDiscussion: ({ assignmentId, from }: { assignmentId: string; from?: string | null }) => <p>Discussion {assignmentId}{from ? ` from ${from}` : ''}</p> }));
beforeEach(() => { session.role = 'contributor'; search.params = new URLSearchParams(); });
describe('discussion route access', () => {
  it('waits for authentication before mounting the discussion', () => {
    session.role = null;
    render(<DiscussionPage />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText(/Discussion/)).not.toBeInTheDocument();
  });
  it('does not mount or request a discussion for viewers', () => {
    session.role = 'viewer';
    render(<DiscussionPage />);
    expect(screen.getByText('Diskusi tidak tersedia untuk peran Anda.')).toBeInTheDocument();
    expect(screen.queryByText(/Discussion/)).not.toBeInTheDocument();
  });
  it.each(['contributor', 'admin'] as const)('lets %s reach the server-checked discussion', (role) => {
    session.role = role;
    render(<DiscussionPage />);
    expect(screen.getByText('Discussion a/b')).toBeInTheDocument();
  });

  it('says the discussion is unavailable in English', () => {
    session.role = 'viewer';
    render(
      <LocaleProvider locale="en">
        <DiscussionPage />
      </LocaleProvider>,
    );
    expect(screen.getByText('Discussion is not available for your role.')).toBeInTheDocument();
  });
});

describe('discussion route way back (SCRUM-395)', () => {
  it('Positif: hands the from address of the link to the discussion', () => {
    search.params = new URLSearchParams('from=%2Fadmin%2Faudit');
    render(<DiscussionPage />);
    expect(screen.getByText('Discussion a/b from /admin/audit')).toBeInTheDocument();
  });

  it('Edge: without from the discussion decides the way back itself', () => {
    render(<DiscussionPage />);
    expect(screen.getByText('Discussion a/b')).toBeInTheDocument();
  });
});
