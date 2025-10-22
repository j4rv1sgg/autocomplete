import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Combobox from '../Combobox';

describe('Combobox', () => {
  const mockFetchOptions = vi.fn();
  const mockOnSelect = vi.fn();
  const mockRenderOption = (option: string) => <div>{option}</div>;
  const mockGetOptionKey = (option: string) => option;

  it('renders input with placeholder', () => {
    render(
      <Combobox
        placeholder="Search..."
        fetchOptions={mockFetchOptions}
        renderOption={mockRenderOption}
        getOptionKey={mockGetOptionKey}
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('updates input value when typing', async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        placeholder="Search..."
        fetchOptions={mockFetchOptions}
        renderOption={mockRenderOption}
        getOptionKey={mockGetOptionKey}
        onSelect={mockOnSelect}
      />
    );

    const input = screen.getByPlaceholderText('Search...');
    await user.type(input, 'test');

    expect(input).toHaveValue('test');
  });

  it('does not fetch options when query is too short', async () => {
    const user = userEvent.setup();
    mockFetchOptions.mockResolvedValue([]);

    render(
      <Combobox
        placeholder="Search..."
        fetchOptions={mockFetchOptions}
        renderOption={mockRenderOption}
        getOptionKey={mockGetOptionKey}
        onSelect={mockOnSelect}
        minQueryLength={3}
      />
    );

    const input = screen.getByPlaceholderText('Search...');
    await user.type(input, 'ab');

    await waitFor(() => {
      expect(mockFetchOptions).not.toHaveBeenCalled();
    });
  });

  it('fetches and displays options when query meets minimum length', async () => {
    const user = userEvent.setup();
    const mockOptions = ['Apple', 'Apricot', 'Avocado'];
    mockFetchOptions.mockResolvedValue(mockOptions);

    render(
      <Combobox
        placeholder="Search..."
        fetchOptions={mockFetchOptions}
        renderOption={mockRenderOption}
        getOptionKey={mockGetOptionKey}
        onSelect={mockOnSelect}
        minQueryLength={3}
      />
    );

    const input = screen.getByPlaceholderText('Search...');
    await user.type(input, 'app');

    await waitFor(() => {
      expect(mockFetchOptions).toHaveBeenCalledWith('app', expect.any(AbortSignal));
    });

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });
  });

  it('calls onSelect when an option is clicked', async () => {
    const user = userEvent.setup();
    const mockOptions = ['Apple', 'Apricot'];
    mockFetchOptions.mockResolvedValue(mockOptions);

    render(
      <Combobox
        placeholder="Search..."
        fetchOptions={mockFetchOptions}
        renderOption={mockRenderOption}
        getOptionKey={mockGetOptionKey}
        onSelect={mockOnSelect}
        minQueryLength={3}
      />
    );

    const input = screen.getByPlaceholderText('Search...');
    await user.type(input, 'app');

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Apple'));

    expect(mockOnSelect).toHaveBeenCalledWith('Apple');
  });
});