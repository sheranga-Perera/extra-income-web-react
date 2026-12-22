import type { ReactNode } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { Link, RouterProvider, createBrowserRouter } from 'react-router-dom';
import NavBar from './components/NavBar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-border/60 bg-white/50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-amber-400 text-slate-900">
              <BriefcaseBusiness className="size-3.5" aria-hidden="true" />
            </span>
            <span>{t('Part-time work across Sri Lanka')}</span>
          </div>
          <nav aria-label={t('Footer')} className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className="hover:text-foreground" to="/">{t('Home')}</Link>
            <Link className="hover:text-foreground" to="/jobs">{t('Jobs')}</Link>
            <span>{t('Extra Income V1 • Sri Lanka')}</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}

// title/message are English keys (defined at module scope), translated here.
function Problem({ title, message }: { title: string; message: string }) {
  const { t } = useI18n();
  return (
    <Shell>
      <main className="mx-auto w-full max-w-xl px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{t(title)}</CardTitle>
            <CardDescription>{t(message)}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/">{t('Back to Home')}</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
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
  ['/jobs/:jobId?', <Jobs />],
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
