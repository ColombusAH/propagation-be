import 'styled-components';

declare module 'styled-components' {
  export interface DefaultTheme {
    colors: Record<string, any>;
    spacing: Record<string, any>;
    typography: Record<string, any>;
    breakpoints: Record<string, any>;
    zIndex: Record<string, any>;
    borderRadius: Record<string, any>;
    transitions: Record<string, any>;
    shadows: Record<string, any>;
    [key: string]: any;
  }
}
