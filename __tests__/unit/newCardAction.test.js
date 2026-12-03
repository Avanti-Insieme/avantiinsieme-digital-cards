import { renderToStaticMarkup } from 'react-dom/server';
import NewCardAction from '@/features/cards/NewCardAction';

describe('NewCardAction', () => {
  it('shows the new card button while under the limit', () => {
    const html = renderToStaticMarkup(<NewCardAction usage={{ plan: 'single', cardsUsed: 0, cardsLimit: 1 }} />);
    expect(html).toContain('+ New Card');
    expect(html).toContain('/dashboard/cards/new/edit');
  });

  it('shows an upgrade prompt, not the button, for a single plan at its limit', () => {
    const html = renderToStaticMarkup(<NewCardAction usage={{ plan: 'single', cardsUsed: 1, cardsLimit: 1 }} />);
    expect(html).not.toContain('+ New Card');
    expect(html).not.toContain('/dashboard/cards/new/edit');
    expect(html).toContain('Upgrade to add more cards');
    expect(html).toContain('/dashboard/billing');
  });

  it('prompts a free user at the limit to subscribe', () => {
    const html = renderToStaticMarkup(<NewCardAction usage={{ plan: 'free', cardsUsed: 1, cardsLimit: 1 }} />);
    expect(html).not.toContain('+ New Card');
    expect(html).toContain('Subscribe to add more cards.');
  });

  it('renders nothing until usage has loaded', () => {
    expect(renderToStaticMarkup(<NewCardAction usage={null} />)).toBe('');
  });
});
