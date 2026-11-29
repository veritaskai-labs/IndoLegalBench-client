import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '@/lib/i18n/LocaleProvider';
import { ApiError } from '@/lib/apiClient';
import { getDiscussion, sendReply, type CommentDiscussion as Discussion } from '@/lib/reviews/discussionApi';
import { CommentDiscussion } from './CommentDiscussion';

vi.mock('@/lib/reviews/discussionApi', async (original) => ({ ...await original<typeof import('@/lib/reviews/discussionApi')>(), getDiscussion: vi.fn(), sendReply: vi.fn() }));
const get = vi.mocked(getDiscussion);
const send = vi.mocked(sendReply);
const reply = { id: 'r1', author_id: 'author', author_name: 'Author QA', author_role: 'author' as const, body: '<script>literal text</script>\nSecond line', created_at: '2026-10-22T03:00:00Z' };
const thread = (overrides: Partial<Discussion> = {}): Discussion => ({ round_no:3, round_status:'decided', viewer_id:'author', commented_at:'2026-10-22T03:00:00Z', assignment_id: 'a1', case_id: 'c1', reviewer_name: 'Reviewer A', comment: 'Mohon perjelas rujukan.', can_reply: true, replies: [], ...overrides });
beforeEach(() => { get.mockReset(); send.mockReset(); get.mockResolvedValue(thread()); });

describe('CommentDiscussion', () => {
  it('loads the exact comment with an accessible empty reply form', async () => {
    render(<CommentDiscussion assignmentId="a1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Memuat diskusi');
    expect(await screen.findByText('Mohon perjelas rujukan.')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('a1');
    expect(screen.getByRole('link', { name: 'Kembali ke kasus' })).toHaveAttribute('href', '/cases/c1');
    expect(screen.getByText('Belum ada balasan.')).toBeInTheDocument();
    expect(screen.getByLabelText('Balasan Anda')).toHaveAccessibleDescription(/5.000/);
    expect(screen.getByRole('button', { name: 'Kirim balasan' })).toBeDisabled();
  });

  it('draws the send button black and the round label blue (SCRUM-390)', async () => {
    render(<CommentDiscussion assignmentId="a1" />);
    await screen.findByText('Mohon perjelas rujukan.');
    expect(screen.getByRole('button', { name: 'Kirim balasan' })).toHaveClass('bg-ink', 'text-paper');
    expect(screen.getByText(/^Putaran \d/)).toHaveClass('text-accent-ink');
  });
  it('trims and submits once, then reloads the persisted reply', async () => {
    let resolve!: (value: typeof reply) => void;
    send.mockReturnValue(new Promise((done) => { resolve = done; }));
    const user = userEvent.setup();
    render(<CommentDiscussion assignmentId="a1" />);
    await user.type(await screen.findByLabelText('Balasan Anda'), '  Tolong perjelas  ');
    await user.click(screen.getByRole('button', { name: 'Kirim balasan' }));
    expect(screen.getByRole('button', { name: 'Mengirim balasan…' })).toBeDisabled();
    const form = screen.getByLabelText('Balasan Anda').closest('form');
    if (form === null) throw new Error('Missing reply form');
    fireEvent.submit(form);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('a1', { body: 'Tolong perjelas' });
    get.mockResolvedValue(thread({ replies: [reply] }));
    await act(async () => resolve(reply));
    expect(await screen.findByText(/literal text/)).toHaveTextContent('<script>literal text</script>');
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByLabelText('Balasan Anda')).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('Balasan terkirim.');
  });
  it('preserves the draft after a failed send and permits retry', async () => {
    send.mockRejectedValueOnce(new ApiError(409, 'ASSIGNMENT_NOT_ACTIVE'));
    send.mockResolvedValueOnce(reply);
    const user = userEvent.setup();
    render(<CommentDiscussion assignmentId="a1" />);
    const input = await screen.findByLabelText('Balasan Anda');
    await user.type(input, 'Pertanyaan');
    await user.click(screen.getByRole('button', { name: 'Kirim balasan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Penugasan telah berubah');
    expect(input).toHaveValue('Pertanyaan');
    await user.click(screen.getByRole('button', { name: 'Kirim balasan' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  });
  it('retries failed loading', async () => {
    get.mockRejectedValueOnce(new Error('offline'));
    const user = userEvent.setup();
    render(<CommentDiscussion assignmentId="a1" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Coba lagi');
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Belum ada balasan.')).toBeInTheDocument();
  });
  it('shows replies without a form when the server denies write access', async () => {
    get.mockResolvedValue(thread({ can_reply: false, replies: [reply] }));
    render(<CommentDiscussion assignmentId="a1" />);
    expect(await screen.findByText(/literal text/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
  it('shows the read-only notice and no form, even if the server would allow a reply', async () => {
    get.mockResolvedValue(thread({ can_reply: true, replies: [reply] }));
    render(<CommentDiscussion assignmentId="a1" readOnlyNotice="Kasus sudah disetujui. Komentar dan thread hanya dapat dibaca." />);
    expect(await screen.findByText(/literal text/)).toBeInTheDocument();
    expect(screen.getByText('Kasus sudah disetujui. Komentar dan thread hanya dapat dibaca.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kirim balasan' })).not.toBeInTheDocument();
  });
  it('blocks whitespace and oversized programmatic form submission', async () => {
    render(<CommentDiscussion assignmentId="a1" />);
    const input = await screen.findByLabelText('Balasan Anda');
    for (const body of ['   ', 'x'.repeat(5001)]) {
      fireEvent.change(input, { target: { value: body } });
      const form = input.closest('form');
      if (form === null) throw new Error('Missing reply form');
      fireEvent.submit(form);
    }
    expect(send).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: 'x'.repeat(5000) } });
    expect(screen.getByRole('button', { name: 'Kirim balasan' })).toBeEnabled();
  });
  it('formats both sides of the character counter for the active language', async () => {
    const { rerender } = render(<CommentDiscussion assignmentId="a1" />);
    const input = await screen.findByLabelText('Balasan Anda');
    fireEvent.change(input, { target: { value: 'x'.repeat(1000) } });
    expect(screen.getByText('1.000 / 5.000')).toBeInTheDocument();

    rerender(
      <LocaleProvider locale="en">
        <CommentDiscussion assignmentId="a1" />
      </LocaleProvider>,
    );
    fireEvent.change(await screen.findByLabelText('Your reply'), { target: { value: 'x'.repeat(1000) } });
    expect(screen.getByText('1,000 / 5,000')).toBeInTheDocument();
  });

  it('discards a stale discussion when navigating to another comment', async () => {
    let resolve!: (value: Discussion) => void;
    get.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    get.mockResolvedValueOnce(thread({ assignment_id: 'a2', comment: 'Second comment' }));
    const { rerender } = render(<CommentDiscussion assignmentId="a1" />);
    rerender(<CommentDiscussion assignmentId="a2" />);
    expect(await screen.findByText('Second comment')).toBeInTheDocument();
    await act(async () => resolve(thread({ comment: 'Stale first comment' })));
    expect(screen.queryByText('Stale first comment')).not.toBeInTheDocument();
  });
});

  it('identifies both participants and retains the draft during refresh', async () => {
    get.mockResolvedValue(thread({ viewer_id:'reviewer', replies:[reply, {...reply, id:'r2', author_id:'reviewer', author_name:'Reviewer A', author_role:'reviewer', body:'Perjelas dasar pasalnya.'}] }));
    const user = userEvent.setup();
    render(<CommentDiscussion assignmentId="a1" />);
    await user.type(await screen.findByLabelText('Balasan Anda'), 'Draf belum dikirim');
    expect(screen.getByText(/Peninjau · Anda/)).toBeInTheDocument();
    expect(screen.getByText(/Author QA/).parentElement).toHaveTextContent('Penulis');
    await user.click(screen.getByRole('button', {name:'Perbarui diskusi'}));
    expect(await screen.findByLabelText('Balasan Anda')).toHaveValue('Draf belum dikirim');
  });
  it('tells a viewer who cannot reply that only the author and the comment owner can', async () => {
    get.mockResolvedValue(thread({ can_reply: false, round_status: 'decided' }));
    render(<CommentDiscussion assignmentId="a1" embedded />);
    expect(await screen.findByText('Hanya penulis kasus dan pemilik komentar yang dapat membalas.')).toBeInTheDocument();
    expect(screen.queryByText(/peninjau terkait pada penugasan/)).not.toBeInTheDocument();
  });
  it('explains the blind-review wait before the round is decided', async () => {
    get.mockResolvedValue(thread({can_reply:false, round_status:'open'}));
    render(<CommentDiscussion assignmentId="a1" embedded />);
    expect(await screen.findByText('Diskusi dibuka setelah kedua penilaian selesai.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

it('uses English chrome and leaves the reviewer comment unchanged', async () => {
  render(
    <LocaleProvider locale="en">
      <CommentDiscussion assignmentId="a1" />
    </LocaleProvider>,
  );

  expect(await screen.findByRole('link', { name: 'Back to dashboard' })).toBeInTheDocument();
  expect(screen.getByText('Mohon perjelas rujukan.')).toBeInTheDocument();
  expect(screen.getByText('Reviewer A')).toBeInTheDocument();
});

describe('CommentDiscussion read-only thread and way back (SCRUM-395)', () => {
  it('Negatif: a reader who cannot reply is not invited to start the conversation', async () => {
    get.mockResolvedValue(thread({ can_reply: false }));
    render(<CommentDiscussion assignmentId="a1" />);
    expect(await screen.findByText('Belum ada balasan.')).toBeInTheDocument();
    expect(screen.queryByText(/Mulai dengan pertanyaan/)).toBeNull();
    expect(screen.getByText('Hanya penulis kasus dan pemilik komentar yang dapat membalas.')).toBeInTheDocument();
  });

  it('Edge: a read-only notice from the page also hides the invitation', async () => {
    render(<CommentDiscussion assignmentId="a1" embedded readOnlyNotice="Kasus sudah disetujui." />);
    expect(await screen.findByText('Belum ada balasan.')).toBeInTheDocument();
    expect(screen.queryByText(/Mulai dengan pertanyaan/)).toBeNull();
  });

  it('Positif: a party who can reply is still invited', async () => {
    render(<CommentDiscussion assignmentId="a1" />);
    expect(await screen.findByText(/Mulai dengan pertanyaan/)).toBeInTheDocument();
  });

  it('Positif: goes back to the case when nothing says where the reader came from', async () => {
    render(<CommentDiscussion assignmentId="a1" />);
    const back = await screen.findByRole('link', { name: 'Kembali ke kasus' });
    expect(back).toHaveAttribute('href', '/cases/c1');
    expect(screen.queryByRole('link', { name: 'Kembali ke dashboard' })).toBeNull();
  });

  it('Positif: goes back to the activity log when it came from there', async () => {
    render(<CommentDiscussion assignmentId="a1" from="/admin/audit" />);
    expect(await screen.findByRole('link', { name: 'Kembali ke riwayat aktivitas' })).toHaveAttribute('href', '/admin/audit');
  });

  it('Negatif: ignores an outside address and goes back to the case', async () => {
    render(<CommentDiscussion assignmentId="a1" from="//evil.example" />);
    expect(await screen.findByRole('link', { name: 'Kembali ke kasus' })).toHaveAttribute('href', '/cases/c1');
  });
});
