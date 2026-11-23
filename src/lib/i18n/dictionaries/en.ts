import type { DictionaryShape } from '../index';
import type { ViDictionary } from './vi';

export const en: DictionaryShape<ViDictionary> = {
  common: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving…',
    processing: 'Processing…',
    retry: 'Retry',
    closeDialog: 'Close dialog',
    home: 'Home',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    switchToLight: 'Switch to light mode',
    switchToDark: 'Switch to dark mode',
    switchToEn: 'Switch to English',
    switchToVi: 'Switch to Vietnamese',
    toggleLanguageTooltip: 'Switch Language (Current: English • Click for VI)',
    toggleLanguageAria: 'Toggle language',
  },
  nav: {
    daylightLabel: 'Daily Life & Rhythm',
    daylightShort: 'Dayflow',
    gamesLabel: 'Game Hub',
    gamesShort: 'Games',
    hubLabel: 'Extension Hub',
    hubShort: 'Hub',
    adminLabel: 'Admin Console',
    adminShort: 'Admin',
  },
  ui: {
    loadingDefault: 'Loading…',
    emptyDefault: 'No data available.',
    errorDefault: 'Unable to load data.',
    unauthorizedDefault: 'You do not have permission to access this section.',
    typeToConfirm: 'Type "{text}" to confirm',
    discardTitle: 'Discard changes?',
    discardDescription: 'You have unsaved changes. Closing this dialog will discard them.',
    discardConfirm: 'Discard',
    discardCancel: 'Keep editing',
  },
  route: {
    errorBadge: 'ERROR {status} • {label}',
    notFoundTitle: 'Page not found',
    notFoundMessage:
      'The page you requested may have been moved, renamed, or is temporarily unavailable in this version.',
    notFoundShortMessage: 'The page you requested does not exist or may have moved.',
    systemErrorTitle: 'Something went wrong',
    systemErrorMessage:
      'The application encountered an unexpected error. Your session data remains safe.',
    backHome: 'Back to home',
    exploreGames: 'Explore games',
  },
  bonkimalsGuard: {
    title: 'Join Bonkimals Room',
    description:
      'Sign in to use your account, or enter the room right away as a Guest.',
    signInCta: 'Sign In / Sign Up',
    joinGuestCta: 'Join room as Guest',
  },
};
