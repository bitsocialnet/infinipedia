import { createHashRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/layout';
import { ArticlePage } from './views/article';
import { GroupsPage } from './views/groups';
import { HomePage } from './views/home';

// Hash routes, so the static build works from any path, including an IPFS gateway.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'wiki/:title', element: <ArticlePage mode='read' /> },
      { path: 'wiki/:title/compare', element: <ArticlePage mode='compare' /> },
      { path: 'wiki/:title/history', element: <ArticlePage mode='history' /> },
      {
        path: 'wiki/:title/fork/:parent/:token?',
        lazy: async () => {
          const { loadFork, ForkPage } = await import('./views/fork');
          return { loader: loadFork, Component: ForkPage };
        },
      },
      { path: 'groups', element: <GroupsPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
