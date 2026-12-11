import type { Theme } from '@mui/material/styles';

// Shared "you are editing" surface so every editor (grid quick-add, entry dialog) looks the same.
// A violet hue is used because blue (today) and amber (hours missing) already carry meaning.
export const editorSurfaceSx = (theme: Theme) => ({
  backgroundColor: 'hsl(265, 90%, 97%)',
  border: '1px solid hsl(265, 70%, 62%)',
  ...theme.applyStyles('dark', {
    backgroundColor: 'hsl(265, 40%, 15%)',
    border: '1px solid hsl(265, 55%, 55%)',
  }),
});
