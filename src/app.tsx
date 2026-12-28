import { createHashRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/layout';
import { ArticlePage } from './views/article';
import { GroupsPage } from './views/groups';
import { HomePage } from './views/home';
import { LibraryPage } from './views/library';
import { DiscoverPage, GuidePage } from './views/discover';

// Hash routes, so the static build works from any path, including an IPFS gateway.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'discover', element: <DiscoverPage /> },
      { path: 'discover/:slug', element: <GuidePage /> },
      { path: 'wiki/:title', element: <ArticlePage mode='read' /> },
      { path: 'wiki/:title/compare', element: <ArticlePage mode='compare' /> },
      { path: 'wiki/:title/discussion', element: <ArticlePage mode='discussion' /> },
      { path: 'wiki/:title/changes', lazy: async () => ({ Component: (await import('./views/changes')).ChangesPage }) },
      { path: 'wiki/:title/history', element: <ArticlePage mode='history' /> },
      {
        path: 'wiki/:title/fork/:parent/:token?',
        lazy: async () => {
          const { ForkPage, loadFork } = await import('./views/fork');
          return { Component: ForkPage, loader: loadFork };
        },
      },
      { path: 'groups', element: <GroupsPage /> },
      { path: 'group/:address', lazy: async () => ({ Component: (await import('./views/community')).CommunityPage }) },
      { path: 'group/:address/:post', lazy: async () => ({ Component: (await import('./views/proposal')).ProposalPage }) },
      { path: 'library', element: <LibraryPage /> },
      { path: 'settings', lazy: async () => ({ Component: (await import('./views/settings')).SettingsPage }) },
      { path: 'publish', lazy: async () => ({ Component: (await import('./views/publish')).PublishPage }) },
      {
        path: 'edition/:token',
        lazy: async () => {
          const { loadIssue, IssuePage } = await import('./views/issue');
          return { loader: loadIssue, Component: IssuePage };
        },
      },
      {
        path: 'v/:token',
        lazy: async () => {
          const { loadVersion, VersionPage } = await import('./views/version');
          return { loader: loadVersion, Component: VersionPage };
        },
      },
      { path: '*', element: <HomePage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
