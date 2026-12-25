import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

function readIsDarkMode(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

/**
 * Material UI ThemeProvider synchronized automatically with Red Power's
 * Light Frost / Dark Obsidian toggle (`document.documentElement.classList`)
 * and RTL Arabic Cairo/Tajawal typography.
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
            main: isDark ? '#E03E47' : '#990F17',
            light: '#F28489',
            dark: '#6E0A10',
          },
          secondary: {
            main: isDark ? '#E3BE68' : '#9E741F',
          },
          success: {
            main: isDark ? '#4ADE80' : '#15803D',
          },
          background: {
            default: isDark ? '#0B0D12' : '#F4F6FA',
            paper: isDark ? '#141822' : '#FFFFFF',
          },
          text: {
            primary: isDark ? '#F2F4F8' : '#0F172A',
            secondary: isDark ? '#94A0B4' : '#5B6478',
          },
          divider: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.08)',
        },
        shape: {
          borderRadius: 16,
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
                transition: 'all 160ms ease',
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
          MuiDrawer: {
            styleOverrides: {
              paper: {
                backgroundImage: 'none',
                backgroundColor: isDark ? '#121620' : '#FFFFFF',
                borderRight: isDark
                  ? '1px solid rgba(255,255,255,0.1)'
                  : '1px solid rgba(15,23,42,0.08)',
              },
            },
          },
          MuiDialog: {
            styleOverrides: {
              paper: {
                backgroundImage: 'none',
                borderRadius: 24,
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
