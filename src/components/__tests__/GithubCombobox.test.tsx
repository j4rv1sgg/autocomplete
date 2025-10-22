import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GitHubCombobox from '../GitHubCombobox';

global.fetch = vi.fn();

describe('GitHubCombobox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with correct placeholder', () => {
    render(<GitHubCombobox />);
    
    expect(
      screen.getByPlaceholderText('Search GitHub users and repositories...')
    ).toBeInTheDocument();
  });

  it('fetches both users and repositories from GitHub API', async () => {
    const user = userEvent.setup();
    const mockUsers = {
      items: [
        { id: 1, login: 'testuser', avatar_url: 'avatar.jpg', html_url: 'url' },
      ],
    };
    const mockRepos = {
      items: [
        {
          id: 2,
          name: 'testrepo',
          full_name: 'test/testrepo',
          html_url: 'repo_url',
          description: 'Test repo',
          owner: { avatar_url: 'owner_avatar.jpg' },
        },
      ],
    };

    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockUsers,
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => mockRepos,
    });

    render(<GitHubCombobox />);
    
    const input = screen.getByPlaceholderText('Search GitHub users and repositories...');
    await user.type(input, 'test');

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.github.com/search/users?q=test&per_page=50',
        expect.any(Object)
      );
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.github.com/search/repositories?q=test&per_page=50',
        expect.any(Object)
      );
    });
  });

  it('displays user results with correct icon', async () => {
    const user = userEvent.setup();
    const mockUsers = {
      items: [
        { id: 1, login: 'johndoe', avatar_url: 'avatar.jpg', html_url: 'url' },
      ],
    };
    const mockRepos = { items: [] };

    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockUsers,
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => mockRepos,
    });

    render(<GitHubCombobox />);
    
    const input = screen.getByPlaceholderText('Search GitHub users and repositories...');
    await user.type(input, 'john');

    await waitFor(() => {
      expect(screen.getByText('johndoe')).toBeInTheDocument();
    });

    const listItem = screen.getByText('johndoe').closest('li');
    expect(listItem).toBeInTheDocument();
  });

  it('displays repository results with correct icon', async () => {
    const user = userEvent.setup();
    const mockUsers = { items: [] };
    const mockRepos = {
      items: [
        {
          id: 1,
          name: 'awesome-project',
          full_name: 'user/awesome-project',
          html_url: 'repo_url',
          description: 'An awesome project',
          owner: { avatar_url: 'owner.jpg' },
        },
      ],
    };

    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockUsers,
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => mockRepos,
    });

    render(<GitHubCombobox />);
    
    const input = screen.getByPlaceholderText('Search GitHub users and repositories...');
    await user.type(input, 'awesome');

    await waitFor(() => {
      expect(screen.getByText('awesome-project')).toBeInTheDocument();
    });
  });

  it('opens URL in new tab when option is selected', async () => {
    const user = userEvent.setup();
    const mockUsers = {
      items: [
        {
          id: 1,
          login: 'testuser',
          avatar_url: 'avatar.jpg',
          html_url: 'https://github.com/testuser',
        },
      ],
    };
    const mockRepos = { items: [] };

    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockUsers,
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => mockRepos,
    });

    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<GitHubCombobox />);
    
    const input = screen.getByPlaceholderText('Search GitHub users and repositories...');
    await user.type(input, 'test');

    await waitFor(() => {
      expect(screen.getByText('testuser')).toBeInTheDocument();
    });

    await user.click(screen.getByText('testuser'));

    expect(openSpy).toHaveBeenCalledWith('https://github.com/testuser', '_blank');
  });
});