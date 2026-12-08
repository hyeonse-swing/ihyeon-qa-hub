import { usePreferences } from '@hyeonse/design-system/react';
import { Button } from '@hyeonse/design-system/primitives';
import { Sheet } from '@hyeonse/design-system/overlays';
import type {
  AccentPreference,
  CornersPreference,
  DensityPreference,
  MotionPreference,
  ThemePreference,
} from '@hyeonse/design-system/preferences';
import type { Locale } from '../data/ecosystem';

interface DisplaySettingsSheetProps {
  locale: Locale;
}

const COPY = {
  en: {
    trigger: 'Display',
    title: 'Display settings',
    description: 'Saved in this browser for qa.hyeonse.dev via @hyeonse/design-system.',
    close: 'Close display settings',
    reset: 'Reset defaults',
    theme: {
      label: 'Theme',
      options: [
        { value: 'system' as ThemePreference, label: 'System' },
        { value: 'light' as ThemePreference, label: 'Light' },
        { value: 'dark' as ThemePreference, label: 'Dark' },
      ],
    },
    accent: {
      label: 'Accent color',
      options: [
        { value: 'cobalt' as AccentPreference, label: 'Cobalt' },
        { value: 'forest' as AccentPreference, label: 'Forest' },
        { value: 'coral' as AccentPreference, label: 'Coral' },
      ],
    },
    density: {
      label: 'Spacing',
      options: [
        { value: 'comfortable' as DensityPreference, label: 'Default' },
        { value: 'compact' as DensityPreference, label: 'Compact' },
      ],
    },
    corners: {
      label: 'Corners',
      options: [
        { value: 'crisp' as CornersPreference, label: 'Sharp' },
        { value: 'soft' as CornersPreference, label: 'Rounded' },
      ],
    },
    motion: {
      label: 'Motion',
      options: [
        { value: 'full' as MotionPreference, label: 'Default' },
        { value: 'reduced' as MotionPreference, label: 'Reduced' },
      ],
    },
  },
  ko: {
    trigger: '화면 설정',
    title: '화면 설정',
    description: '이 브라우저의 qa.hyeonse.dev에 저장되는 @hyeonse/design-system 화면 설정입니다.',
    close: '화면 설정 닫기',
    reset: '기본값 복원',
    theme: {
      label: '테마',
      options: [
        { value: 'system' as ThemePreference, label: '시스템' },
        { value: 'light' as ThemePreference, label: '밝음' },
        { value: 'dark' as ThemePreference, label: '어두움' },
      ],
    },
    accent: {
      label: '강조색',
      options: [
        { value: 'cobalt' as AccentPreference, label: '코발트' },
        { value: 'forest' as AccentPreference, label: '포레스트' },
        { value: 'coral' as AccentPreference, label: '코랄' },
      ],
    },
    density: {
      label: '간격 밀도',
      options: [
        { value: 'comfortable' as DensityPreference, label: '기본' },
        { value: 'compact' as DensityPreference, label: '좁게' },
      ],
    },
    corners: {
      label: '모서리',
      options: [
        { value: 'crisp' as CornersPreference, label: '각지게' },
        { value: 'soft' as CornersPreference, label: '둥글게' },
      ],
    },
    motion: {
      label: '움직임',
      options: [
        { value: 'full' as MotionPreference, label: '기본' },
        { value: 'reduced' as MotionPreference, label: '줄임' },
      ],
    },
  },
} as const;

export function DisplaySettingsSheet({ locale }: DisplaySettingsSheetProps) {
  const { preferences, setPreference, resetPreferences } = usePreferences();
  const t = COPY[locale];

  return (
    <Sheet
      side="right"
      size="md"
      title={t.title}
      description={t.description}
      closeLabel={t.close}
      trigger={
        <Button variant="secondary" size="md" className="header-display-btn">
          {t.trigger}
        </Button>
      }
      footer={
        <div className="prefs-sheet__footer">
          <Button variant="ghost" size="sm" onClick={resetPreferences}>
            {t.reset}
          </Button>
        </div>
      }
    >
      <div className="prefs-sheet">
        <fieldset className="prefs-group">
          <legend className="prefs-group__label">{t.theme.label}</legend>
          <div className="prefs-grid prefs-grid--3">
            {t.theme.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="prefs-choice"
                aria-pressed={preferences.theme === opt.value}
                onClick={() => setPreference('theme', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="prefs-group">
          <legend className="prefs-group__label">{t.accent.label}</legend>
          <div className="prefs-grid prefs-grid--3">
            {t.accent.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="prefs-choice prefs-choice--swatch"
                aria-pressed={preferences.accent === opt.value}
                onClick={() => setPreference('accent', opt.value)}
              >
                <span className={`prefs-swatch prefs-swatch--${opt.value}`} aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="prefs-group">
          <legend className="prefs-group__label">{t.density.label}</legend>
          <div className="prefs-grid prefs-grid--2">
            {t.density.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="prefs-choice"
                aria-pressed={preferences.density === opt.value}
                onClick={() => setPreference('density', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="prefs-group">
          <legend className="prefs-group__label">{t.corners.label}</legend>
          <div className="prefs-grid prefs-grid--2">
            {t.corners.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="prefs-choice"
                aria-pressed={preferences.corners === opt.value}
                onClick={() => setPreference('corners', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="prefs-group">
          <legend className="prefs-group__label">{t.motion.label}</legend>
          <div className="prefs-grid prefs-grid--2">
            {t.motion.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="prefs-choice"
                aria-pressed={preferences.motion === opt.value}
                onClick={() => setPreference('motion', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </Sheet>
  );
}
