import { InputHTMLAttributes, useState } from 'react';
import { useI18n } from '../context/I18nContext';

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export default function PasswordInput({ className, ...props }: PasswordInputProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const inputClassName = ['password-input__control', className].filter(Boolean).join(' ');

  return (
    <div className="password-input">
      <input {...props} type={visible ? 'text' : 'password'} className={inputClassName} />
      <button
        type="button"
        className="password-input__toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? t('Hide password') : t('Show password')}
        aria-pressed={visible}
      >
        {visible ? t('Hide') : t('Show')}
      </button>
    </div>
  );
}
