import type * as React from 'react';

export type ThemeId = 'arena' | 'felt' | 'arcade' | 'calm';
export type Mode = 'light' | 'dark';
export type AccentId = 'indigo' | 'pink' | 'teal' | 'orange' | 'green' | 'blue';

/** The provider every Poker Arena screen sits inside: it holds the theme, mode and accent and renders the .arena root with data-theme, data-mode and data-accent. */
export interface ArenaRootProps {
  /** Starting theme. Default: 'arena'. */
  theme?: 'arena' | 'felt' | 'arcade' | 'calm';
  /** Starting mode. Default: 'light'. */
  mode?: 'light' | 'dark';
  /** Accent preset; leave it out for the theme's own accent. */
  accent?: 'indigo' | 'pink' | 'teal' | 'orange' | 'green' | 'blue';
  /** Called when NavBar or useArena changes a value. */
  onChange?: (next: { theme: string; mode: string; accent?: string }) => void;
  /** Element to render. Default: 'div'. */
  as?: keyof JSX.IntrinsicElements;
  /** Extra class. */
  className?: string;
  /** Inline style. */
  style?: React.CSSProperties;
  /** The screen. */
  children?: React.ReactNode;
}
export declare function ArenaRoot(props: ArenaRootProps): React.ReactElement | null;

/** The top bar: brand, page links, the signed-in person and the theme picker, accent picker and light or dark toggle, all wired to ArenaRoot. */
export interface NavBarProps {
  /** Brand text beside the mark. Default: 'Poker Arena'. */
  brand?: string;
  /** Brand link. Default: '#'. */
  brandHref?: string;
  /** Page links; current sets aria-current="page". Default: []. */
  links?: Array<{ label: string; href?: string; current?: boolean }>;
  /** Signed-in person, shown as an Avatar. */
  user?: { name: string; seed?: string };
  /** Show the theme segmented control, the accent swatches (Theme default first, which clears the accent) and the mode toggle. Default: true. */
  controls?: boolean;
  /** Extra class. */
  className?: string;
}
export declare function NavBar(props: NavBarProps): React.ReactElement | null;

/** Buttons for actions; primary is the one thing a view is for, with an ink edge and a drop shadow that presses down. */
export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'className' | 'disabled'> {
  /** Visual weight. Default: 'primary'. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** Height 32, 40 or 52. Default: 'md'. */
  size?: 'sm' | 'md' | 'lg';
  /** Disables; on a link sets aria-disabled and drops href. Default: false. */
  disabled?: boolean;
  /** Leading icon; alone it makes an icon button, so pass aria-label. */
  icon?: React.ReactNode;
  /** Renders an <a> instead of a <button>. */
  href?: string;
  /** Button type. Default: 'button'. */
  type?: 'button' | 'submit' | 'reset';
  /** Extra class. */
  className?: string;
  /** Label, verb first, sentence case. */
  children?: React.ReactNode;
}
export declare function Button(props: ButtonProps): React.ReactElement | null;

/** A labelled text field with an optional hint and an error message tied to it by aria-describedby. */
export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  /** Visible label. */
  label: string;
  /** Help text under the field. */
  hint?: string;
  /** Error text; also sets aria-invalid and the danger border. */
  error?: string;
  /** Field id. Default: auto. */
  id?: string;
  /** Extra class on the wrapper. */
  className?: string;
}
export declare function Input(props: InputProps): React.ReactElement | null;

/** A short status label; tone always comes with words and, where it helps, an icon. */
export interface BadgeProps {
  /** Meaning. Default: 'neutral'. */
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'live' | 'invite-only' | 'public' | 'high' | 'low';
  /** Pass false to hide the default icon. */
  icon?: false;
  /** Extra class. */
  className?: string;
  /** Text; defaults to Voting now, Invite only, Public, High, Low and so on. Default: tone default. */
  children?: React.ReactNode;
}
export declare function Badge(props: BadgeProps): React.ReactElement | null;

/** A compact tag for filters and labels, optionally selectable and removable. */
export interface ChipProps {
  /** Selected look; with onClick sets aria-pressed. Default: false. */
  selected?: boolean;
  /** Makes the chip a toggle button. */
  onClick?: () => void;
  /** Shows a remove button labelled "Remove <text>". */
  onRemove?: () => void;
  /** Extra class. */
  className?: string;
  /** Label. */
  children?: React.ReactNode;
}
export declare function Chip(props: ChipProps): React.ReactElement | null;

/** A generated face from a seed, drawn as inline SVG so it recolours with the theme. */
export interface AvatarProps {
  /** Any stable string; same seed, same face. Default: name. */
  seed?: string;
  /** Accessible name; without it the avatar is decorative. */
  name?: string;
  /** 24, 32, 40, 56 or 80 px. Default: 'md'. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Extra class. */
  className?: string;
}
export declare function Avatar(props: AvatarProps): React.ReactElement | null;

/** One estimate card, face up or down, with every state the table needs from vote to consensus. */
export interface PlayingCardProps {
  /** Card value, such as 3 or ?; 'coffee' draws the cup icon, read as Coffee break. */
  value?: string;
  /** Visual state; hover and focus are forced looks for showcases. Default: 'default'. */
  state?: 'face-down' | 'default' | 'hover' | 'selected' | 'focus' | 'voted' | 'revealed' | 'consensus' | 'high' | 'low';
  /** Width 30, 44, 64 or 88 px. Default: 'md'. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Seat index; sets --i for the staggered flip. */
  index?: number;
  /** Makes it a button with aria-pressed. */
  onClick?: () => void;
  /** Extra class. */
  className?: string;
}
export declare function PlayingCard(props: PlayingCardProps): React.ReactElement | null;

/** The hand of cards a person votes with: a fieldset of real radio inputs, the hours deck (1 2 3 5 8 13 21 34 ? and coffee) by default. */
export interface DeckProps {
  /** Built-in deck: hours is 1 2 3 5 8 13 21 34 ? coffee, fibonacci is the points deck. Default: 'hours'. */
  deck?: 'hours' | 'fibonacci' | 'tshirt';
  /** Custom values; overrides deck. */
  values?: string[];
  /** Controlled value. */
  value?: string;
  /** Uncontrolled starting value. */
  defaultValue?: string;
  /** Called with the picked value. */
  onChange?: (value: string) => void;
  /** Radio group name. Default: auto. */
  name?: string;
  /** Unit read out with each value (1 hour, 5 points). Default: from deck (hours; fibonacci is points; tshirt is none). */
  unit?: 'hours' | 'points' | 'none';
  /** Visible legend. Default: 'Your estimate (<unit>)'. */
  legend?: string;
  /** Locks the deck, for example after the reveal. Default: false. */
  disabled?: boolean;
  /** Extra class. */
  className?: string;
}
export declare function Deck(props: DeckProps): React.ReactElement | null;

/** One person at the table: their card slot, face, name and a status line in words. */
export interface SeatProps {
  /** Display name. */
  name: string;
  /** Avatar seed. Default: name. */
  seed?: string;
  /** Where they are in the round. Default: 'idle'. */
  state?: 'idle' | 'thinking' | 'voted' | 'away' | 'revealed';
  /** Their card once revealed. */
  value?: string;
  /** Outcome after the reveal. */
  result?: 'high' | 'low' | 'consensus';
  /** Shows the host crown. Default: false. */
  host?: boolean;
  /** Marks the current person with a You tag. Default: false. */
  you?: boolean;
  /** Chip balance; draws a compact ChipStack beside the avatar. */
  chips?: number;
  /** Signed chip change for the last round, shown as the ChipStack delta badge. */
  chipDelta?: number;
  /** User id that picks the chip colour. Default: the seat seed or name. */
  chipOwner?: string;
  /** Seat index; sets --i for the stagger. */
  index?: number;
  /** Extra class. */
  className?: string;
}
export declare function Seat(props: SeatProps): React.ReactElement | null;

/** The ticket being estimated: key, status, title and description, with room for extra content. */
export interface TicketPanelProps {
  /** Ticket key, such as PA-101. */
  ticketKey?: string;
  /** Link for the key. */
  href?: string;
  /** Ticket title. */
  title: string;
  /** Short description. */
  description?: string;
  /** Badge text. */
  status?: string;
  /** Badge tone. Default: 'live'. */
  statusTone?: BadgeProps['tone'];
  /** Extra class. */
  className?: string;
  /** Extra content under the description. */
  children?: React.ReactNode;
}
export declare function TicketPanel(props: TicketPanelProps): React.ReactElement | null;

/** One person explaining an outlier vote after the reveal: face, name, value, High or Low, and their reason. */
export interface ArgueItemProps {
  /** Display name. */
  name: string;
  /** Avatar seed. Default: name. */
  seed?: string;
  /** Their card. */
  value: string;
  /** Outlier badge. */
  outlier?: 'high' | 'low';
  /** What they said. */
  reason: string;
  /** Order in the list; sets --i for the slide-in stagger. */
  index?: number;
  /** Extra class. */
  className?: string;
}
export declare function ArgueItem(props: ArgueItemProps): React.ReactElement | null;

/** A round timer showing minutes and seconds, turning to the warning style with the word Low near the end. */
export interface TimerProps {
  /** Seconds left; the component does not count down itself. Default: 0. */
  seconds?: number;
  /** Seconds at which it turns low. Default: 30. */
  lowAt?: number;
  /** Accessible label prefix. Default: 'Time left'. */
  label?: string;
  /** Extra class. */
  className?: string;
}
export declare function Timer(props: TimerProps): React.ReactElement | null;

/** A brief message after something happens, such as a copied link or a person joining. */
export interface ToastProps {
  /** Meaning; danger uses role alert. Default: 'neutral'. */
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
  /** First line. */
  title?: string;
  /** Shows a Dismiss button. */
  onClose?: () => void;
  /** Extra class. */
  className?: string;
  /** Second line. */
  children?: React.ReactNode;
}
export declare function Toast(props: ToastProps): React.ReactElement | null;

/** A dialog for one focused task or confirmation, with a title, body and footer actions. */
export interface ModalProps {
  /** Shows the dialog; unless inline, it opens as a native modal dialog (focus trap, inert page, Esc, focus returns to the trigger). Default: false. */
  open?: boolean;
  /** Heading; focused on open. */
  title: string;
  /** Close button, Esc and backdrop click. */
  onClose?: () => void;
  /** Actions, primary last. */
  footer?: React.ReactNode;
  /** Renders in flow, not as a modal, and never moves focus: for previews and artboards. Default: false. */
  inline?: boolean;
  /** Extra class. */
  className?: string;
  /** Body. */
  children?: React.ReactNode;
}
export declare function Modal(props: ModalProps): React.ReactElement | null;

/** A small table scene in one theme and mode, used to compare themes side by side. */
export interface ThemeShowcaseProps {
  /** Theme to show. Default: 'arena'. */
  theme?: 'arena' | 'felt' | 'arcade' | 'calm';
  /** Mode to show. Default: 'light'. */
  mode?: 'light' | 'dark';
  /** Optional accent preset. */
  accent?: 'indigo' | 'pink' | 'teal' | 'orange' | 'green' | 'blue';
  /** Extra class. */
  className?: string;
}
export declare function ThemeShowcase(props: ThemeShowcaseProps): React.ReactElement | null;

export declare function useArena(): { theme: ThemeId; mode: Mode; accent?: AccentId; setTheme(t: ThemeId): void; setMode(m: Mode): void; setAccent(a?: AccentId): void };
export declare function Icon(props: { name: 'check' | 'alert' | 'lock' | 'globe' | 'up' | 'down' | 'x' | 'sun' | 'moon' | 'clock' | 'crown' | 'dot' | 'coffee' | 'menu'; size?: number; className?: string }): React.ReactElement;
export declare const THEMES: Array<{ id: ThemeId; name: string }>;
export declare const ACCENTS: Array<{ id: AccentId; name: string; swatch: string }>;
export declare const DECKS: { hours: string[]; fibonacci: string[]; tshirt: string[] };

/** A chip balance as individual 3D discs (100, 25, 5, 1; at most 7 drawn, then a +n count) tinted in a person's chip colour, with the balance beneath. */
export interface ChipStackProps {
  /** Chips to draw and show as the label. */
  balance: number;
  /** Signed change shown above the stack in a badge that fades over 2 s. Zero or undefined shows nothing. */
  delta?: number;
  /** Smaller discs, for beside a Seat avatar. Default: false. */
  compact?: boolean;
  /** User id whose stable chip colour tints every disc. Default: neutral grey. */
  owner?: string;
  /** One disc per entry, each in that user's colour (for example the pot while voting). Overrides denomination discs. */
  owners?: string[];
  /** Extra class. */
  className?: string;
}
export declare function ChipStack(props: ChipStackProps): React.ReactElement | null;

/** The pot at the table centre: a dashed ring that holds a ChipStack and is the target of every chip flight. */
export interface ChipPotProps {
  /** Chips in the pot. 0 leaves the ring empty. */
  pot: number;
  /** One disc per entry, each in that user's colour: voters while voting, recipients once the result lands. */
  owners?: string[];
  /** Extra class. */
  className?: string;
}
export declare function ChipPot(props: ChipPotProps): React.ReactElement | null;

/** The round-end announcement: who won and how many chips. */
export interface WinnerWindowProps {
  /** People who took the pot; empty renders nothing. */
  winners: Array<{ userId: string; name: string; chips: number }>;
  /** Id of the current person, to say "You won". */
  currentUserId: string;
  /** Called by the Dismiss button and a backdrop click. */
  onDismiss?: () => void;
  /** Renders in flow, not as a fixed overlay: for previews and artboards. Default: false. */
  inline?: boolean;
}
export declare function WinnerWindow(props: WinnerWindowProps): React.ReactElement | null;

/** A canvas burst of coloured paper that fades over 2.5 s. Draws nothing under reduced motion. */
export interface ConfettiProps {
  /** Fills the nearest positioned parent, not the viewport: for previews and artboards. Default: false. */
  inline?: boolean;
}
export declare function Confetti(props: ConfettiProps): React.ReactElement | null;

/** The numbers after a reveal: mean, median, spread, agreement, per-role max and min, outliers, argued points and chip bonuses. */
export interface ResultsPopupProps {
  /** Round summary. */
  summary: { mean?: number | null; median?: number | null; spread?: number | null; consensus: boolean; high: string[]; low: string[] };
  /** Per-role extremes. */
  roleStats: Array<{ role: string; max: number; min: number }>;
  /** Argued re-votes, keyed by user id. */
  argues: Record<string, string>;
  /** Chip bonuses; shown only when finalised. */
  bonuses: Array<{ userId: string; bonus: number; reason: string[] }>;
  /** Turns a user id into a display name. */
  nameOf: (userId: string) => string;
  /** True once the ticket is finalised. */
  finalised: boolean;
  /** Extra class. */
  className?: string;
}
export declare function ResultsPopup(props: ResultsPopupProps): React.ReactElement | null;

/** The argue step after a reveal: re-vote with a card, enter custom hours, or stay. */
export interface ArguePopupProps {
  /** Card values to offer. */
  deck: string[];
  /** 'hours' adds a custom-hours field. */
  unit: 'hours' | 'points';
  /** The person's revealed card. */
  currentValue?: string;
  /** Their argued card, once chosen. */
  myArgue?: string;
  /** True once the dealer has closed the argue phase. */
  argueClosed: boolean;
  /** Shows the dealer's Close argue and Done buttons. */
  isDealer: boolean;
  /** Disables every control while a choice is saving. */
  pending: boolean;
  /** Called with a card value, a custom number as text, or "stay". */
  onSubmit: (value: string) => void;
  /** Called by the dealer's Close argue and Done. */
  onClose: () => void;
  /** Extra class. */
  className?: string;
}
export declare function ArguePopup(props: ArguePopupProps): React.ReactElement | null;

declare global {
  interface Window {
    PokerArena: { ArenaRoot: typeof ArenaRoot; NavBar: typeof NavBar; Button: typeof Button; Input: typeof Input; Badge: typeof Badge; Chip: typeof Chip; Avatar: typeof Avatar; PlayingCard: typeof PlayingCard; Deck: typeof Deck; Seat: typeof Seat; TicketPanel: typeof TicketPanel; ArgueItem: typeof ArgueItem; Timer: typeof Timer; Toast: typeof Toast; Modal: typeof Modal; ThemeShowcase: typeof ThemeShowcase; ChipStack: typeof ChipStack; ChipPot: typeof ChipPot; WinnerWindow: typeof WinnerWindow; Confetti: typeof Confetti; ResultsPopup: typeof ResultsPopup; ArguePopup: typeof ArguePopup; useArena: typeof useArena; Icon: typeof Icon; THEMES: typeof THEMES; ACCENTS: typeof ACCENTS; DECKS: typeof DECKS };
  }
}
