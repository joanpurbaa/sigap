// Sigap design tokens: the ONLY place for hex / font numbers in the app.
// Source: docs/DESIGN_SYSTEM.md §2–§7, values mirrored 1:1 from ui/build/build_sigap.py (C, D, T, CATS, SH_*).
// Change a value → change DS + build_sigap.py in the same commit.
import type { TextStyle } from 'react-native';
import {
  BadgeCheck, Bluetooth, CircleAlert, CircleCheck, CircleX, Clock, Cross, LayoutGrid, type LucideIcon,
  MessageSquareText, Pencil, Plus, QrCode, ShieldCheck, Tent, Toilet, TriangleAlert, Utensils, Zap,
} from 'lucide-react-native';

/** Light mode, default. DS §2.1–§2.3 (build `C`). */
export const Colors = {
  primary: '#386641',
  secondary: '#6A994E',
  accent: '#A7C957',
  cream: '#F2E8CF',
  danger: '#BC4749',
  canvas: '#F8FAF7',
  surface: '#FFFFFF',
  subtle: '#EEF3EC',
  border: '#DCE5D8',
  text: '#132016',
  text2: '#4A5D4E',
  muted: '#748778',
  onPrimary: '#FFFFFF',
  success: '#2D6A4F',
  successBg: '#E6F4EA',
  info: '#2B6CB0',
  infoBg: '#EBF4FF',
  warn: '#975A16',
  warnBg: '#FEF3C7',
  dangerBg: '#FDECEC',
  dangerLine: '#BC474966', // Button/Danger/Outline stroke
  brandBg: '#E6F2E8',
  leafBg: '#EFF6E8',
  scrim: '#132016B3', // modal scrim (A2/A4b)
  scrimSheet: '#13201680', // 50% behind a bottom sheet over content (K6/K7)
  track: '#C3D0BF', // CapacityMeter track on subtle bg
} as const;

/** Survival Battery Mode, true black. DS §2.4 + §7 poin 22 (build `D`). */
export const Dark = {
  canvas: '#000000',
  surface: '#111813',
  raised: '#1A231C',
  line: '#243026',
  text: '#F2F7F3',
  text2: '#9EB0A2',
  brand: '#6A994E',
  onBrand: '#0B140D',
  primaryFill: '#1E2B1A', // OLED Primary = this fill + brand stroke + accent label
  primaryLabel: '#A7C957',
  success: '#7FC79B',
  warn: '#E0A64A',
  danger: '#EF5B5E',
  info: '#6FA8DC',
  quiet: '#C2CEC4', // Button/Text/OnDark label: quieter than the CTA, not disabled-grey
} as const;

/** On-camera (Scan QR, fullscreen dark). DS §7 poin 18. */
export const OnCamera = {
  success: '#A7C957',
  error: '#EF5B5E',
  glass: '#FFFFFF24',
  text2: '#FFFFFFB8',
  text: '#FFFFFF',
  scrim: '#000000B8', // 72% around the scan window
  dim: '#00000066', // frozen feed behind a result sheet
} as const;

/** Font family names registered in app/_layout.tsx. DS "Medium 500" = SemiBold 600 (FigCraft ships 400/600/700). */
export const Fonts = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  mono: process.env.EXPO_OS === 'ios' ? 'Menlo' : 'monospace', // machine text: SMS payload, hash, key fingerprint
} as const;

const t = (fontSize: number, fontFamily: string, lineHeight: number, letterSpacing = 0): TextStyle =>
  ({ fontSize, fontFamily, lineHeight, letterSpacing });

/** DS §3 (build `T`). */
export const Type = {
  display: t(28, Fonts.bold, 36, -0.56),
  h1: t(22, Fonts.bold, 28, -0.33),
  h2: t(18, Fonts.semibold, 24, -0.18),
  title: t(16, Fonts.semibold, 22),
  body: t(15, Fonts.regular, 22),
  body2: t(14, Fonts.regular, 20),
  button: t(16, Fonts.semibold, 20),
  caption: t(13, Fonts.regular, 18, 0.13),
  captionB: t(13, Fonts.semibold, 18, 0.13),
  overline: { ...t(11, Fonts.semibold, 14, 0.55), textTransform: 'uppercase' },
  tab: t(11, Fonts.semibold, 13, 0.11), // bottom tab label only
  badge: t(12, Fonts.semibold, 16, 0.12),
  chip: t(14, Fonts.semibold, 18),
  mono: t(12, Fonts.mono, 18),
  hero: t(44, Fonts.bold, 52, -0.88), // 01b distance readout
  otp: { ...t(28, Fonts.mono, 34), fontWeight: '700' }, // OtpCodeCard digit (Menlo Bold 28): read aloud to family
} as const satisfies Record<string, TextStyle>;
export type TypeVariant = keyof typeof Type;

/** 8pt grid with the 4/12/20 half-steps the canvas actually uses. DS §5.2. */
export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** DS §5.2: button/input/tile 12, card/sheet 16–20, modal 24, pill 999. */
export const Radius = { md: 12, lg: 16, xl: 20, xxl: 24, full: 999 } as const;

export const Layout = {
  screenMargin: 16, // DS §5.1, never < 16
  touch: 44, // DS §5.2 minimum hit area
  button: 52,
  mapControl: 48,
  iconTile: 44,
  chip: 44,
  input: 48,
  tabBar: 64, // + bottom inset from useSafeAreaInsets
  mapSheet: 300, // 01 bottom sheet: first-frame estimate only; the sheet hugs its content (tucks 24 under the tab bar)
  detailHero: 236, // 07 map preview minimum; it grows to fill what the content-hugging sheet leaves
  qr: 248, // QRPoster code
  textarea: 96, // FormField/Multiline
  scanWindow: 248, // 04 scan hole; brackets sit 8 outside
  otpDigit: { w: 40, h: 56 }, // OtpCodeCard box (K3/K6)
  otpInput: 48, // OtpInput box (K4)
  bubble: 264, // FamilyChatBubble max width
} as const;

/** DS §4: 16 inline, 20 button/input, 24 nav; canvas also uses 14 badge, 18 chip, 22 tile/control. */
export const IconSize = { badge: 14, inline: 16, chip: 18, button: 20, tile: 22, nav: 24 } as const;
export const IconStroke = 2;

/** DS §6.4 / build SH_FLOAT, SH_SHEET, SH_MODAL. float = elements over the map only. */
export const Shadow = {
  float: '0px 4px 16px #1320161F, 0px 1px 3px #13201614',
  sheet: '0px -6px 24px #1320161A',
  modal: '0px 24px 48px #13201633',
} as const;

/** Durations (ms) + one spring for press/selection feedback. Layout animations respect OS reduce-motion. */
export const Motion = { fast: 150, base: 250, slow: 400, stagger: 50, spring: { damping: 18, stiffness: 260 } } as const;

type Tint = { label: string; Icon: LucideIcon; fg: string; bg: string };

/** 6 pin categories, build `CATS` order. Toilet fg follows build (success), DS §2.5 table says secondary. */
export const Category = {
  pengungsian: { label: 'Pengungsian', Icon: Tent, fg: Colors.primary, bg: Colors.brandBg },
  air: { label: 'Air & Dapur', Icon: Utensils, fg: Colors.info, bg: Colors.infoBg },
  medis: { label: 'Medis', Icon: Cross, fg: Colors.danger, bg: Colors.dangerBg },
  toilet: { label: 'Toilet', Icon: Toilet, fg: Colors.success, bg: Colors.leafBg },
  cas: { label: 'Titik Cas', Icon: Zap, fg: Colors.warn, bg: Colors.warnBg },
  bahaya: { label: 'Zona Bahaya', Icon: TriangleAlert, fg: Colors.danger, bg: Colors.dangerBg },
} as const satisfies Record<string, Tint>;
export type CategoryKey = keyof typeof Category;
export const AllCategories = { label: 'Semua', Icon: LayoutGrid, fg: Colors.primary, bg: Colors.brandBg } as const satisfies Tint;

/** Sync channels + "Aman" (IconTile/Mesh|SMS|QR|Aman). */
export const Channel = {
  mesh: { label: 'Mesh', Icon: Bluetooth, fg: Colors.info, bg: Colors.infoBg },
  sms: { label: 'SMS', Icon: MessageSquareText, fg: Colors.warn, bg: Colors.warnBg },
  qr: { label: 'QR', Icon: QrCode, fg: Colors.primary, bg: Colors.brandBg },
  aman: { label: 'Aman', Icon: ShieldCheck, fg: Colors.success, bg: Colors.successBg },
} as const satisfies Record<string, Tint>;
export type ChannelKey = keyof typeof Channel;

/** StatusBadge/<key>. Baru/Diubah = change type in A2 review, never category. */
export const Status = {
  tersedia: { label: 'Tersedia', Icon: CircleCheck, fg: Colors.success, bg: Colors.successBg },
  terbatas: { label: 'Hampir penuh', Icon: CircleAlert, fg: Colors.warn, bg: Colors.warnBg },
  penuh: { label: 'Penuh / Tutup', Icon: CircleX, fg: Colors.danger, bg: Colors.dangerBg },
  verified: { label: 'Terverifikasi BPBD', Icon: BadgeCheck, fg: Colors.info, bg: Colors.infoBg },
  netral: { label: 'Manual', Icon: Clock, fg: Colors.text2, bg: Colors.subtle },
  baru: { label: 'Baru', Icon: Plus, fg: Colors.primary, bg: Colors.brandBg },
  diubah: { label: 'Diubah', Icon: Pencil, fg: Colors.warn, bg: Colors.warnBg },
} as const satisfies Record<string, Tint>;
export type StatusKey = keyof typeof Status;

/** StatusBadge/Dark/<key>: dot + short label, fill = fg @ 12%. */
export const StatusDark = {
  tersedia: { label: 'Tersedia', fg: Dark.success },
  terbatas: { label: 'Terbatas', fg: Dark.warn },
  penuh: { label: 'Penuh', fg: Dark.danger },
} as const;

/** Alpha suffix on a 6-digit hex: '00' = 0 (fade end), '1F' = 12% (dark badge), '24' = 14% (dark IconTile,
 *  GPS accuracy), '29' = 16% (danger zone fill), '40' = 25% (GPS accuracy ring). */
export const alpha = (hex: string, a: '00' | '1F' | '24' | '29' | '40') => hex + a;
