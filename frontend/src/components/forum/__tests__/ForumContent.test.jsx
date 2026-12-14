import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import ForumContent from '../ForumContent';

describe('ForumContent', () => {
  it('renders fenced code as text without interpreting HTML', () => {
    const { container } = render(
      <ForumContent>{'Exemplo:\n```js\nalert("<tag>")\n```\n<script>alert(1)</script>'}</ForumContent>,
    );

    expect(container.querySelector('pre code')?.textContent).toBe('alert("<tag>")');
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });
});
