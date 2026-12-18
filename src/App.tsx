import type { ReactNode } from 'react';
import { Link, RouterProvider, createBrowserRouter } from 'react-router-dom';
import NavBar from './components/NavBar';
import { useI18n } from './context/I18nContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Jobs from './pages/Jobs';
import Hire from './pages/Hire';
import Advertise from './pages/Advertise';

function Shell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="app-shell">
      <NavBar />
      {children}
      <footer className="footer">{t('Extra Income V1 • Sri Lanka')}</footer>
    </div>
  );
}

// title/message are English keys (defined at module scope), translated here.
function Problem({ title, message }: { title: string; message: string }) {
  const { t } = useI18n();
  return (
    <Shell>
      <div className="container">
        <div className="panel">
          <h2>{t(title)}</h2>
          <p>{t(message)}</p>
          <Link className="button" to="/">{t('Back to Home')}</Link>
        </div>
      </div>
    </Shell>
  );
}

const errorElement = (
  <Problem title="Something went wrong" message="Please reload the page or go back to the home page." />
);

const pages: [string, ReactNode][] = [
  ['/', <Home />],
  ['/login', <Login />],
  ['/register', <Register />],
  ['/profile', <Profile />],
  ['/jobs', <Jobs />],
  ['/hire', <Hire />],
  ['/advertise', <Advertise />]
];

const router = createBrowserRouter(
  [
    ...pages.map(([path, page]) => ({ path, element: <Shell>{page}</Shell>, errorElement })),
    {
      path: '*',
      element: <Problem title="Page not found" message="The page you are looking for does not exist." />
    }
  ],
  {
    future: {
      v7_relativeSplatPath: true
    }
  }
);

export default function App() {
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
