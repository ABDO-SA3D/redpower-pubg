import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

function readIsDarkMode(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

/**
 * Material UI ThemeProvider synchronized automatically with Red Power's
 * Light / Dark mode toggle (`document.documentElement.classList`) and RTL Arabic typography.
 */
export function WorkforceMuiProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState<boolean>(readIsDarkMode);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      setIsDark(readIsDarkMode());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const theme = useMemo(
    () =>
      createTheme({
        direction: 'rtl',
        palette: {
          mode: isDark ? 'dark' : 'light',
          primary: {
            main: isDark ? '#D6363F' : '#8C0C10',
            light: '#F28489',
            dark: '#5A060A',
          },
          secondary: {
            main: isDark ? '#DFB962' : '#9A6E1B',
          },
          success: {
            main: isDark ? '#4ADE80' : '#15803D',
          },
          background: {
            default: isDark ? '#0B0D12' : '#F3F5F8',
            paper: isDark ? '#141822' : '#FFFFFF',
          },
          text: {
            primary: isDark ? '#F2F4F8' : '#14171F',
            secondary: isDark ? '#94A0B4' : '#5A6476',
          },
          divider: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(20,23,31,0.09)',
        },
        shape: {
          borderRadius: 14,
        },
        typography: {
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
          button: {
            fontWeight: 800,
            textTransform: 'none',
          },
        },
        components: {
          MuiTabs: {
            styleOverrides: {
              root: {
                minHeight: 42,
              },
              indicator: {
                height: 3,
                borderRadius: 99,
              },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                minHeight: 42,
                fontWeight: 800,
                fontSize: '0.78rem',
                borderRadius: 12,
                paddingInline: 14,
                paddingBlock: 8,
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                fontWeight: 800,
                borderRadius: 10,
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
              },
            },
          },
        },
      }),
    [isDark],
  );

  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
