import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '@/test-utils';

import { TicketMessageComposer } from '@/features/employee-tickets/components/TicketMessageComposer';

describe('TicketMessageComposer', () => {
  it('renders internal note toggle when enabled', async () => {
    const user = userEvent.setup();
    const onInternalNoteChange = vi.fn();

    renderWithProviders(
      <TicketMessageComposer
        value=""
        onChange={() => undefined}
        onSubmit={() => undefined}
        showInternalToggle
        internalNoteChecked={false}
        onInternalNoteChange={onInternalNoteChange}
      />
    );

    const checkbox = screen.getByLabelText('Internal note (not visible to requester)');
    await user.click(checkbox);

    expect(onInternalNoteChange).toHaveBeenCalledWith(true);
    expect(
      screen.getByText("Internal notes don't count as a requester reply.")
    ).toBeInTheDocument();
  });
});
