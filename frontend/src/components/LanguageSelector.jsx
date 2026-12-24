
import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import '../i18n';

export default function LanguageSelector() {
  const { t, i18n } = useTranslation();

  return (
    <div className="language-selector">
      <Languages size={22} aria-hidden="true" />

      <label htmlFor="language-select">
        {t('language')}
      </label>

      <select
        id="language-select"
        value={i18n.language}
        onChange={event =>
          i18n.changeLanguage(event.target.value)
        }
      >
        <option value="en">English</option>
        <option value="af">Afrikaans</option>
        <option value="xh">isiXhosa</option>
      </select>
    </div>
  );
}
