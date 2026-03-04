import 'styled-components';

declare module 'styled-components' {
  export interface DefaultTheme {
    colors: Record<string, string | Record<string, string>>;
    spacing: Record<string, string>;
    typography: Record<string, string | Record<string, string | number>>;
    breakpoints: Record<string, string>;
    zIndex: Record<string, number>;
    borderRadius: Record<string, string>;
    transitions: Record<string, string>;
    shadows: Record<string, string>;
    [key: string]: unknown;
  }
}
