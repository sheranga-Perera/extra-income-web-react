import { Briefcase, BriefcaseBusiness, LogIn, LogOut, Megaphone, UserRound, UsersRound, type LucideIcon } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-amber-50 hover:text-foreground after:absolute after:inset-x-2.5 after:-bottom-[0.6rem] after:h-0.5 after:rounded-full after:bg-amber-400 after:transition-opacity ${isActive ? 'text-foreground after:opacity-100' : 'text-muted-foreground after:opacity-0'}`;

// Labels stay in the accessibility tree on phones but only show from `sm` up.
function NavItem({ to, icon: Icon, label, showLabel = false }: { to: string; icon: LucideIcon; label: string; showLabel?: boolean }) {
  return (
    <NavLink to={to} className={navLinkClass} title={label}>
      <Icon className="size-4" aria-hidden="true" />
      <span className={showLabel ? undefined : 'sr-only sm:not-sr-only'}>{label}</span>
    </NavLink>
  );
}

export default function NavBar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-amber-400 text-slate-900 shadow-sm shadow-amber-200">
            <BriefcaseBusiness className="size-4.5" aria-hidden="true" />
          </span>
          {t('appName')}
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          <NativeSelect
            size="sm"
            aria-label={t('Language')}
            value={language}
            onChange={(event) => setLanguage(event.target.value as typeof language)}
          >
            <NativeSelectOption value="en">English</NativeSelectOption>
            <NativeSelectOption value="si">සිංහල</NativeSelectOption>
            <NativeSelectOption value="ta">தமிழ்</NativeSelectOption>
          </NativeSelect>
          {!user ? (
            <NavItem to="/login" icon={LogIn} label={t('login')} showLabel />
          ) : (
            <>
              <NavItem to="/jobs" icon={Briefcase} label={t('Jobs')} />
              {(user.role === 'COMPANY' || user.role === 'ADMIN') && (
                <>
                  <NavItem to="/hire" icon={UsersRound} label={t('Hire')} />
                  <NavItem to="/advertise" icon={Megaphone} label={t('Advertise')} />
                </>
              )}
              <NavItem to="/profile" icon={UserRound} label={t('profile')} />
              <Button size="sm" variant="outline" type="button" onClick={logout} title={t('logout')}>
                <LogOut aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">{t('logout')}</span>
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
