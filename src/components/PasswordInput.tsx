import { InputHTMLAttributes, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useI18n } from '../context/I18nContext';

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export default function PasswordInput({ className, ...props }: PasswordInputProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={`pr-16 ${className ?? ''}`} />
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="absolute top-1/2 right-1 -translate-y-1/2"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? t('Hide password') : t('Show password')}
        aria-pressed={visible}
      >
        {visible ? t('Hide') : t('Show')}
      </Button>
    </div>
  );
}
