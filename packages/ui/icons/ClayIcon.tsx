import Svg, { Path } from 'react-native-svg';

const PATHS = {
  dumbbell: ['M6.5 6.5v11M3 8.5v7M17.5 6.5v11M21 8.5v7M6.5 12h11'],
  camera: [
    'M3 8a2 2 0 0 1 2-2h3l2-2h4l2 2h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
    'M12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  ],
  flame: [
    'M12 3c.7 2.5-1.2 3.8-2.4 5.4C8.3 10 8 11.5 8 13a4 4 0 0 0 8 0c0-1.6-.7-2.9-1.7-4 .2 1.2-.4 2-1.1 2.4.6-2.6-1.2-4.9-1.2-8.4Z',
  ],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 7.5V12l3 2'],
  chevron: ['M9 5l7 7-7 7'],
  chevronDown: ['M5 9l7 7 7-7'],
  back: ['M15 5l-7 7 7 7'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 6.5'],
  x: ['M6 6l12 12M18 6 6 18'],
  arrowUp: ['M7 17L17 7M9 7h8v8'],
  bolt: ['M13 3 5 13h6l-1 8 8-10h-6l1-8Z'],
  calendar: [
    'M6.5 5h11a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z',
    'M3.5 9.5h17M8 3v4M16 3v4',
  ],
  pulse: ['M3 12h4l2.5 7 4-15 2.5 8H21'],
  play: ['M7 4.5l12 7.5-12 7.5V4.5Z'],
  target: [
    'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  ],
  trend: ['M3 17l5-5 3.5 3.5L20 7M20 7h-4.5M20 7v4.5'],
  settings: [
    'M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z',
    'M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3',
  ],
  home: ['M4 11.5 12 4l8 7.5M6 10v9h12v-9'],
  history: ['M4.5 8.5A8.5 8.5 0 1 1 3.8 14', 'M4.5 4.5v4h4', 'M12 7.5V12l3 2'],
  crown: ['M3 6l5 4 4-7 4 7 5-4-2 11H5L3 6z', 'M6 20h12'],
  heart: [
    'M20.5 5.5a5.5 5.5 0 0 0-7.8 0L12 6.2l-.7-.7a5.5 5.5 0 0 0-7.8 7.8L12 21l8.5-7.7a5.5 5.5 0 0 0 0-7.8z',
  ],
  award: [
    'M12 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z',
    'M8.5 13.5 7 21l5-2.6L17 21l-1.5-7.5',
  ],
  skip: ['M6 5l9 7-9 7V5ZM18 5v14'],
  rest: ['M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z', 'M12 13V9M9 2.5h6'],
  // Sichel als ein Zug, damit sie mit derselben Strichstärke gezeichnet wird
  // wie der Rest des Sets — zwei überlagerte Kreise ergäben eine Kontur zu viel.
  moon: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'],
  swap: ['M4 8h13l-3-3M20 16H7l3 3'],
  edit: ['M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z', 'M14 7l3 3'],
  trash: [
    'M4.5 7h15',
    'M9 3.5h6l1 3.5H8l1-3.5Z',
    'M7 7l.8 13h8.4L17 7',
    'M10 10.5v6M14 10.5v6',
  ],
  filter: [
    'M3 6h10m4 0h4M3 18h10m4 0h4M3 12h4m4 0h10',
    'M13 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  ],
  search: [
    'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z',
    'M15.2 15.2 20 20',
  ],
  archive: ['M4 7.5h16v12H4v-12Z', 'M3 4h18v3.5H3V4Z', 'M9 11h6'],
  more: ['M5 12h.01M12 12h.01M19 12h.01'],
  pause: ['M8 5v14M16 5v14'],
  dot: ['M12 12h.01'],
  user: [
    'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    'M5 20c0-3.3 2.7-6 7-6s7 2.7 7 6',
  ],
  scale: ['M4 18h16', 'M5 18v-2a7 7 0 0 1 14 0v2', 'M12 4v3'],
  percent: [
    'M19 5 5 19',
    'M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    'M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  ],
  ruler: ['M3 5v14h4V5H3Z', 'M7 8h3M7 12h5M7 16h3'],
  warning: ['M12 3 2 21h20L12 3Z', 'M12 10v4M12 17h.01'],
  star: [
    'M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9L12 3.5Z',
  ],
  copy: [
    'M9 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
    'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  ],
  drag: ['M4 9h16M4 15h16'],
};

/**
 * Die Namen kommen aus `PATHS` selbst.
 *
 * Mit einer `Record<string, string[]>`-Annotation wäre das `string`: Jeder
 * Tippfehler typecheckte und lieferte zur Laufzeit ein leeres Icon, ohne dass
 * irgendetwas dagegen sprach. Ohne die Annotation trägt jeder Schlüssel seinen
 * eigenen Literaltyp, und ein unbekannter Name fällt beim Kompilieren auf.
 */
export type IconName = keyof typeof PATHS;

/**
 * Ob eine freie Zeichenkette ein bekanntes Icon benennt.
 *
 * Für Namen, die nicht im Code stehen, sondern aus der Datenbank kommen —
 * eigene Set-Typen etwa tragen ihren Icon-Namen als Text. Ohne die Prüfung
 * landet ein Tippfehler als leere Fläche im Layout.
 */
export function isIconName(name: string | null | undefined): name is IconName {
  return name != null && name in PATHS;
}

type ClayIconProps = {
  name: IconName;
  size?: number;
  stroke?: number;
  color?: string;
};

export function ClayIcon({
  name,
  size = 24,
  stroke = 1.75,
  color = 'currentColor',
}: ClayIconProps) {
  const paths = PATHS[name];
  if (!paths) return null;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <Path key={i} d={d} />
      ))}
    </Svg>
  );
}
