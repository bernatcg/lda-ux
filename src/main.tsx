import * as React from 'react';
import * as ReactDOM from 'react-dom/client';
import CssBaseline from '@mui/material/CssBaseline';
import TimeTrackerApp from './TimeTrackerApp';
import NotificationsProvider from './hooks/useNotifications/NotificationsProvider';
import AppTheme from './theme/AppTheme';
import { datePickersCustomizations } from './theme/customizations/datePickers';
import { formInputCustomizations } from './theme/customizations/formInput';

const themeComponents = {
  ...datePickersCustomizations,
  ...formInputCustomizations,
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppTheme themeComponents={themeComponents}>
      <CssBaseline enableColorScheme />
      <NotificationsProvider>
        <TimeTrackerApp />
      </NotificationsProvider>
    </AppTheme>
  </React.StrictMode>,
);
