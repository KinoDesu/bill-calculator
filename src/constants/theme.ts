/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  dark: {
    background: '#000000',
    secondaryBackground: '#18122b',
    title: '#635985',
    primary: '#FFFFFF',
    button: '#443C68',
    inputBorder: '#FFFFFF',
    inputPlaceHolder: '#6452a0',
    accent: '#B9A4FF',
    warningBg: '#8b843c',
    warningIcon: '#eccf7e',
    warningBorder: '#eccf7e',
    errorBg: '#771e1e',
    errorIcon: '#cf3d3d',
    errorBorder: '#cf3d3d',
    fatalBg: '#7d538b',
    fatalIcon: '#c46bdf',
    fatalBorder: '#c46bdf',
    infoBg: '#2e3858',
    infoIcon: '#5871a7',
    infoBorder: '#5871a7',
    successBg: '#3b643e',
    successIcon: '#4fc555',
    successBorder: '#4fc555',
  },
  light: {
    background: '#ffffff',
    secondaryBackground: '#2C5EAD',
    title: '#1591DC',
    primary: '#151515',
    button: '#4BB8FA',
    inputBorder: '#000000',
    inputPlaceHolder: '#2C5EAD',
    accent: '#FFB02E',
    warningBg: '#8b843c',
    warningIcon: '#eccf7e',
    warningBorder: '#eccf7e',
    errorBg: '#771e1e',
    errorIcon: '#cf3d3d',
    errorBorder: '#cf3d3d',
    fatalBg: '#7d538b',
    fatalIcon: '#c46bdf',
    fatalBorder: '#c46bdf',
    infoBg: '#2e3858',
    infoIcon: '#5871a7',
    infoBorder: '#5871a7',
    successBg: '#3b643e',
    successIcon: '#4fc555',
    successBorder: '#4fc555',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
