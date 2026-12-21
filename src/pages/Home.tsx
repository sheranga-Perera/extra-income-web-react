import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export default function Home() {
  const { user } = useAuth();
  const { t } = useI18n();
  const steps = [
    [t('createProfile'), t('createProfileText')],
    [t('connect'), t('connectText')],
    [t('startWorking'), t('startWorkingText')]
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 md:py-16">
      <section className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold tracking-wide text-amber-700 uppercase">{t('homeEyebrow')}</p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t('homeHeadline')}</h1>
          <p className="max-w-prose text-lg text-muted-foreground">{t('homeBody')}</p>
        </div>

        <Card aria-label={user ? t('I am a') : t('New user?')}>
          <CardHeader>
            <p className="text-sm text-muted-foreground">{user ? t('I am a') : t('New user?')}</p>
            <CardTitle className="text-xl">{user ? t('welcomeBack') : t('chooseAccountType')}</CardTitle>
          </CardHeader>
          <CardContent>
            {user ? (
              <Button asChild size="lg">
                <Link to="/profile">{t('profile')}</Link>
              </Button>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                <Link
                  className="flex flex-col gap-1 rounded-xl border bg-white p-4 transition-colors hover:border-sky-300 hover:bg-sky-50"
                  to="/register"
                  state={{ role: 'INDIVIDUAL' }}
                >
                  <span className="font-semibold">{t('Job seeker')}</span>
                  <small className="text-muted-foreground">{t('findWork')}</small>
                </Link>
                <Link
                  className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50 p-4 transition-colors hover:border-amber-300 hover:bg-amber-100"
                  to="/register"
                  state={{ role: 'COMPANY' }}
                >
                  <span className="font-semibold">{t('Job provider')}</span>
                  <small className="text-muted-foreground">{t('postJobs')}</small>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3" aria-label={t('howItWorks')}>
        {steps.map(([title, text], index) => (
          <Card key={title} size="sm">
            <CardContent className="flex flex-col gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}
