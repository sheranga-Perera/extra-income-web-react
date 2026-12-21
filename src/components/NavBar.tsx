import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted ${isActive ? 'bg-muted text-foreground' : 'text-muted-foreground'}`;

export default function NavBar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight">{t('appName')}</Link>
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
            <NavLink to="/login" className={navLinkClass}>{t('login')}</NavLink>
          ) : (
            <>
              <NavLink to="/jobs" className={navLinkClass}>{t('Jobs')}</NavLink>
              {(user.role === 'COMPANY' || user.role === 'ADMIN') && (
                <>
                  <NavLink to="/hire" className={navLinkClass}>{t('Hire')}</NavLink>
                  <NavLink to="/advertise" className={navLinkClass}>{t('Advertise')}</NavLink>
                </>
              )}
              <NavLink to="/profile" className={navLinkClass}>{t('profile')}</NavLink>
              <Button size="sm" variant="outline" type="button" onClick={logout}>
                {t('logout')}
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
