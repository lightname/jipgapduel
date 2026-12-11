import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuickShareButton } from '@/features/share';

describe('QuickShareButton', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('calls navigator.share when available', async () => {
    const shareSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: shareSpy,
    });

    render(
      <QuickShareButton
        label="게임 공유하기"
        title="집값대결"
        text="둘 중 더 비싼 집은?"
        path="/"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '게임 공유하기' }));

    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledTimes(1);
      expect(shareSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '집값대결',
          text: '둘 중 더 비싼 집은?',
          url: expect.stringContaining('/?utm_source=share&utm_medium=webshare'),
        }),
      );
    });
  });

  it('falls back to clipboard copy and shows copied feedback when navigator.share is absent', async () => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    });
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextSpy },
    });

    render(
      <QuickShareButton
        label="이 글 공유하기"
        title="가이드 제목"
        text="가이드 설명"
        path="/guide/data-source"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '이 글 공유하기' }));

    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledWith(
        expect.stringContaining('/guide/data-source?utm_source=share&utm_medium=copy'),
      );
      expect(screen.getByText('복사했어요')).toBeTruthy();
    });
  });
});
