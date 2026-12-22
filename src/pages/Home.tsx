import { useEffect, useState } from 'react';
import {
  ArrowRight, BriefcaseBusiness, Handshake, Languages, MapPin, Search, ShieldCheck, UserRound, Wallet, type LucideIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchCompanySectors } from '../api/metadata';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const enter = 'animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none';

function RoleCard({ role, icon: Icon, title, text, tone }: { role: string; icon: LucideIcon; title: string; text: string; tone: string }) {
  return (
    <Link
      className={`group flex items-center gap-3 rounded-xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none ${tone}`}
      to="/register"
      state={{ role }}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-xs">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{title}</span>
        <small className="text-muted-foreground">{text}</small>
      </span>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [sectors, setSectors] = useState<string[]>([]);

  useEffect(() => {
    // Decorative shortcut list: hide the section if metadata can't load.
    fetchCompanySectors().then((data) => setSectors(data.slice(0, 10))).catch(() => setSectors([]));
  }, []);

  const steps: [LucideIcon, string, string][] = [
    [UserRound, t('createProfile'), t('createProfileText')],
    [MapPin, t('connect'), t('connectText')],
    [Handshake, t('startWorking'), t('startWorkingText')]
  ];
  const reasons: [LucideIcon, string, string][] = [
    [Wallet, t('Pay shown upfront'), t('Every job lists its hourly rate in LKR.')],
    [MapPin, t('Work near you'), t('Search by city: Colombo, Kandy, Galle and more.')],
    [ShieldCheck, t('Report anything suspicious'), t('Moderators review every report.')],
    [Languages, t('Your language'), t('Use the site in English, Sinhala or Tamil.')]
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-10 md:py-16">
      <section className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className={`flex flex-col gap-4 ${enter}`}>
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-amber-700 uppercase">
            <span className="h-0.5 w-6 rounded-full bg-amber-400" aria-hidden="true" />
            {t('homeEyebrow')}
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t('homeHeadline')}</h1>
          <p className="max-w-prose text-lg text-muted-foreground">{t('homeBody')}</p>
        </div>

        <Card aria-label={user ? t('I am a') : t('New user?')} className={`shadow-lg shadow-amber-100/60 ${enter} delay-150`}>
          <CardHeader>
            <p className="text-sm text-muted-foreground">{user ? t('I am a') : t('New user?')}</p>
            <CardTitle className="text-xl">{user ? t('welcomeBack') : t('chooseAccountType')}</CardTitle>
          </CardHeader>
          <CardContent>
            {user ? (
              <div className="flex flex-wrap gap-2">
                <Button asChild size="lg">
                  <Link to="/jobs">{t('View jobs')}<ArrowRight data-icon="inline-end" aria-hidden="true" /></Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/profile">{t('profile')}</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <RoleCard role="INDIVIDUAL" icon={Search} title={t('Job seeker')} text={t('findWork')} tone="bg-white hover:border-sky-300" />
                <RoleCard role="COMPANY" icon={BriefcaseBusiness} title={t('Job provider')} text={t('postJobs')} tone="border-amber-200 bg-amber-50 hover:border-amber-300" />
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-xl">{t('howItWorks')}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map(([Icon, title, text], index) => (
            <Card key={title} size="sm" className={enter} style={{ animationDelay: `${200 + index * 100}ms` }}>
              <CardContent className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">{t('Step {n}', { n: index + 1 })}</span>
                </div>
                <h3 className="mb-0 font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {sectors.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="browse-sectors">
          <div>
            <h2 id="browse-sectors" className="text-xl">{t('Browse by sector')}</h2>
            <p className="text-muted-foreground">{t('Jump straight to the work you know.')}</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {sectors.map((sector) => (
              <li key={sector}>
                <Link
                  to={`/jobs?sector=${encodeURIComponent(sector)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-sm font-medium shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-50 motion-reduce:transition-none"
                >
                  {sector}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="why-us">
        <h2 id="why-us" className="text-xl">{t('Why Extra Income')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(([Icon, title, text]) => (
            <div key={title} className="flex gap-3 rounded-xl border bg-white/70 p-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-sky-600" aria-hidden="true" />
              <div>
                <h3 className="mb-0.5 text-sm font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
