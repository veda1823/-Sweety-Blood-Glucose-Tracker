import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingFormModal, { validateForm } from '../components/ReadingFormModal';

describe('ReadingFormModal Component & Form Validation', () => {
  it('validates that value is required and shows "Please enter a glucose value."', () => {
    const errorEmpty = validateForm('2026-10-15', 'Morning (fasting)', '');
    expect(errorEmpty).toBe('Please enter a glucose value.');

    const errorNull = validateForm('2026-10-15', 'Morning (fasting)', null);
    expect(errorNull).toBe('Please enter a glucose value.');
  });

  it('validates that value must be between 40 and 600 mg/dl', () => {
    // Under 40
    expect(validateForm('2026-10-15', 'Morning (fasting)', 39)).toBe('Value must be between 40 and 600 mg/dl.');
    // Over 600
    expect(validateForm('2026-10-15', 'Morning (fasting)', 601)).toBe('Value must be between 40 and 600 mg/dl.');
    // Decimal / non-integer
    expect(validateForm('2026-10-15', 'Morning (fasting)', 120.4)).toBe('Value must be between 40 and 600 mg/dl.');
    // Valid values pass
    expect(validateForm('2026-10-15', 'Morning (fasting)', 100)).toBeNull();
  });

  it('validates that date cannot be in the future', () => {
    const futureDate = '2099-12-31';
    expect(validateForm(futureDate, 'Morning (fasting)', 100)).toBe('Date cannot be in the future.');
  });

  it('displays error in UI when form is submitted without glucose value', async () => {
    const handleSubmit = vi.fn();
    const handleClose = vi.fn();

    render(
      <ReadingFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />
    );

    const submitButton = screen.getByRole('button', { name: /record reading/i });
    fireEvent.click(submitButton);

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('displays error in UI when glucose value is below 40', async () => {
    const handleSubmit = vi.fn();
    const handleClose = vi.fn();

    render(
      <ReadingFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />
    );

    const input = screen.getByLabelText(/blood glucose value/i);
    fireEvent.change(input, { target: { value: '30' } });

    const submitButton = screen.getByRole('button', { name: /record reading/i });
    fireEvent.click(submitButton);

    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading successfully', async () => {
    const handleSubmit = vi.fn().mockResolvedValueOnce({});
    const handleClose = vi.fn();

    render(
      <ReadingFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />
    );

    const input = screen.getByLabelText(/blood glucose value/i);
    fireEvent.change(input, { target: { value: '115' } });

    const submitButton = screen.getByRole('button', { name: /record reading/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          value: 115,
          slot: 'Morning (fasting)'
        })
      );
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
