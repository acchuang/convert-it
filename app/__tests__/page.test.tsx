import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomePage from '@/app/page';
import { ThemeProvider } from '@/app/components/ThemeProvider';
import { LocaleProvider } from '@/app/components/LocaleProvider';
import { getTargetFormats } from '@/lib/converters';

it('the home page has one h1, saying files are not uploaded', () => {
  render(
    <ThemeProvider>
      <LocaleProvider>
        <HomePage />
      </LocaleProvider>
    </ThemeProvider>,
  );
  expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
    'Convert files without uploading them',
  ]);
  expect(screen.getByRole('button', { name: 'Choose files' })).toBeTruthy();
});

it.each([
  ['heic', 'jpg'],
  ['mp4', 'mp3'],
  ['pdf', 'txt'],
  ['csv', 'xlsx'],
])('the conversion the intro names exists: %s to %s', (from, to) => {
  expect(getTargetFormats(from)).toContain(to);
});
