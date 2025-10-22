import { UserIcon, FolderGit } from 'lucide-react';
import Combobox from './Combobox';

export interface User {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  type: 'User';
}

export interface Repository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  owner: {
    avatar_url: string;
  };
  type: 'Repository';
}

export type GitHubItem = User | Repository;

export default function GitHubCombobox() {
  const fetchGitHubData = async (
    query: string,
    signal: AbortSignal
  ): Promise<GitHubItem[]> => {
    const [usersRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/search/users?q=${query}&per_page=50`, {
        signal,
      }),
      fetch(
        `https://api.github.com/search/repositories?q=${query}&per_page=50`,
        { signal }
      ),
    ]);

    if (!usersRes.ok || !reposRes.ok) {
      throw new Error('Failed to fetch results');
    }

    const usersData = await usersRes.json();
    const repoData = await reposRes.json();

    const users: User[] = usersData.items.map((user: User) => ({
      ...user,
      type: 'User',
    }));
    const repos: Repository[] = repoData.items.map((repo: Repository) => ({
      ...repo,
      type: 'Repository',
    }));

    return [...users, ...repos].sort((a, b) => {
      const nameA = a.type === 'User' ? a.login : a.name;
      const nameB = b.type === 'User' ? b.login : b.name;
      return nameA.toLowerCase().localeCompare(nameB.toLowerCase());
    });
  };

  const renderGitHubOption = (item: GitHubItem) => (
    <div className="flex w-full gap-2 items-center p-2">
      {item.type === 'User' ? (
        <>
          <img
            src={item.avatar_url}
            alt={item.login}
            className="w-10 h-10 rounded-full"
            aria-hidden="true"
          />
          <span className="font-medium text-white">{item.login}</span>
          <UserIcon size={18} className="text-gray-400 shrink-0 ml-auto" />
        </>
      ) : (
        <>
          <img
            src={item.owner.avatar_url}
            alt={item.name}
            className="w-10 h-10 rounded-full"
            aria-hidden="true"
          />
          <span className="font-medium text-white">{item.name}</span>
          <FolderGit size={18} className="text-gray-400 shrink-0 ml-auto" />
        </>
      )}
    </div>
  );
  return (
    <Combobox<GitHubItem>
      placeholder="Search GitHub users and repositories..."
      fetchOptions={fetchGitHubData}
      renderOption={renderGitHubOption}
      getOptionKey={(item) => `${item.type}-${item.id}`}
      onSelect={(item) => window.open(item.html_url, '_blank')}
      minQueryLength={3}
      debounceDelay={300}
      maxResults={50}
    />
  );
}
