import * as React from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import TodayIcon from '@mui/icons-material/Today';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs, { type Dayjs } from 'dayjs';
import useNotifications from './hooks/useNotifications/useNotifications';
import {
  activities,
  compareHours,
  createSeedEntries,
  DAILY_LIMIT,
  formatHours,
  formatLocalDate,
  getCarriedActivity,
  getDailyShortfall,
  getLastActiveProjectId,
  getMonday,
  isProjectActive,
  loadEntries,
  normalizeHours,
  parseLocalDate,
  persistEntries,
  projects,
  projectLabel,
  subtractHours,
  sumHours,
  validateDraft,
  type Activity,
  type EntryDraft,
  type TimeEntry,
} from './data/timeEntries';
import ColorModeIconDropdown from './theme/ColorModeIconDropdown';
import WeeklyGrid from './WeeklyGrid';
import DailyHours from './DailyHours';
import AppFooter from './AppFooter';
import { editorSurfaceSx } from './theme/editorSurface';

const SHOW_WEEKENDS_KEY = 'time-tracker:show-weekends';
const WEEKLY_REFERENCE = '42';

const EMPTY_DRAFT: EntryDraft = {
  date: '',
  projectId: '',
  activity: '',
  hours: '',
  comment: '',
};

function getWeekDays(monday: Dayjs) {
  return Array.from({ length: 7 }, (_, index) => monday.add(index, 'day'));
}

function newEntryId(): string {
  return globalThis.crypto.randomUUID();
}

interface EntryDialogProps {
  open: boolean;
  entry: TimeEntry | null;
  initialDraft: EntryDraft;
  entries: TimeEntry[];
  onClose: () => void;
  onSave: (entry: TimeEntry) => Promise<void>;
  onDelete: (entry: TimeEntry) => void;
}

function EntryDialog({
  open,
  entry,
  initialDraft,
  entries,
  onClose,
  onSave,
  onDelete,
}: EntryDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [draft, setDraft] = React.useState(initialDraft);
  const [errors, setErrors] = React.useState<Partial<Record<keyof EntryDraft, string>>>({});
  const [saveError, setSaveError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const fieldRefs = React.useRef<Partial<Record<keyof EntryDraft, HTMLElement | null>>>({});

  const changeDraft = <K extends keyof EntryDraft>(field: K, value: EntryDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSaveError('');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateDraft(draft, entries, entry?.id);
    setErrors(validationErrors);
    const firstInvalid = (Object.keys(validationErrors) as (keyof EntryDraft)[])[0];
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        id: entry?.id ?? newEntryId(),
        date: draft.date,
        projectId: draft.projectId,
        activity: draft.activity as Activity,
        hours: normalizeHours(draft.hours),
        comment: draft.comment.trim(),
      });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Could not save this entry. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const dateValue = parseLocalDate(draft.date);
  const projectError = errors.projectId;

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby="entry-dialog-title"
      slotProps={{ paper: { sx: editorSurfaceSx } }}
    >
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle id="entry-dialog-title">
          {entry ? 'Edit time entry' : 'Add time'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-end' }}>
              <DatePicker
                label="Date"
                format="DD/MM/YYYY"
                value={dateValue}
                onChange={(value) =>
                  changeDraft('date', value?.isValid() ? formatLocalDate(value) : '')
                }
                slotProps={{
                  textField: {
                    required: true,
                    fullWidth: true,
                    inputRef: (element: HTMLElement | null) => {
                      fieldRefs.current.date = element;
                    },
                    error: Boolean(errors.date),
                    helperText: errors.date,
                  },
                }}
              />
              <Button
                type="button"
                variant="outlined"
                onClick={() => changeDraft('date', formatLocalDate(dayjs().subtract(1, 'day')))}
                sx={{ flexShrink: 0 }}
              >
                Yesterday
              </Button>
            </Stack>
            <FormControl required fullWidth error={Boolean(projectError)}>
              <InputLabel id="entry-project-label">Project</InputLabel>
              <Select
                labelId="entry-project-label"
                id="entry-project"
                label="Project"
                value={draft.projectId}
                inputRef={(element: HTMLElement | null) => {
                  fieldRefs.current.projectId = element;
                }}
                onChange={(event) => {
                  const projectId = event.target.value;
                  const carriedBefore = getCarriedActivity(entries, draft.date, draft.projectId);
                  changeDraft('projectId', projectId);
                  if (!entry && (!draft.activity || draft.activity === carriedBefore)) {
                    changeDraft('activity', getCarriedActivity(entries, draft.date, projectId));
                  }
                }}
              >
                {projects
                  .filter((project) => project.active || project.id === entry?.projectId)
                  .map((project) => (
                    <MenuItem key={project.id} value={project.id} disabled={!project.active}>
                      {project.name} ({project.customer})
                      {!project.active ? ' — inactive (current)' : ''}
                    </MenuItem>
                  ))}
              </Select>
              {projectError && <FormHelperText>{projectError}</FormHelperText>}
            </FormControl>
            <FormControl required fullWidth error={Boolean(errors.activity)}>
              <InputLabel id="entry-activity-label">Activity</InputLabel>
              <Select
                labelId="entry-activity-label"
                id="entry-activity"
                label="Activity"
                value={draft.activity}
                inputRef={(element: HTMLElement | null) => {
                  fieldRefs.current.activity = element;
                }}
                onChange={(event) => changeDraft('activity', event.target.value as Activity)}
              >
                {activities.map((activity) => (
                  <MenuItem key={activity} value={activity}>
                    {activity}
                  </MenuItem>
                ))}
              </Select>
              {errors.activity && <FormHelperText>{errors.activity}</FormHelperText>}
            </FormControl>
            <TextField
              required
              label="Hours"
              type="text"
              value={draft.hours}
              onChange={(event) => changeDraft('hours', event.target.value)}
              autoFocus={!entry}
              onFocus={(event) => event.target.select()}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              inputRef={(element: HTMLElement | null) => {
                fieldRefs.current.hours = element;
              }}
              error={Boolean(errors.hours)}
              helperText={errors.hours ?? 'Enter decimal hours, for example 2.5.'}
              id="entry-hours"
            />
            <TextField
              label="Comment (optional)"
              value={draft.comment}
              onChange={(event) => changeDraft('comment', event.target.value)}
              multiline
              minRows={2}
            />
            {saveError && (
              <Typography role="alert" color="error">
                {saveError}
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap' }}>
          {entry && (
            <Button
              type="button"
              color="error"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => onDelete(entry)}
              disabled={saving}
              sx={{ mr: 'auto' }}
            >
              Delete
            </Button>
          )}
          <Button type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default function TimeTrackerApp() {
  const [entries, setEntries] = React.useState<TimeEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [retry, setRetry] = React.useState(0);
  const [weekStart, setWeekStart] = React.useState(() => getMonday(dayjs()));
  const [entryDialog, setEntryDialog] = React.useState<{
    entry: TimeEntry | null;
    draft: EntryDraft;
  } | null>(null);
  const entriesRef = React.useRef(entries);
  const dayCards = React.useRef<Record<string, HTMLElement | null>>({});
  entriesRef.current = entries;
  const headings = React.useRef<Record<string, HTMLElement | null>>({});
  const notifications = useNotifications();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [desktopView, setDesktopView] = React.useState('week');
  const showWeeklyGrid = isDesktop && desktopView === 'week';
  const [compactHeader, setCompactHeader] = React.useState(false);
  const [pageMinHeight, setPageMinHeight] = React.useState<number | undefined>(undefined);
  const summaryRef = React.useRef<HTMLDivElement | null>(null);
  const headerRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const update = () => {
      const summary = summaryRef.current;
      const header = headerRef.current;
      if (!summary || !header) {
        return;
      }
      // The sticky summary's natural top is just below the title header. Measuring from the
      // header keeps the threshold stable while the summary itself shrinks and sticks.
      const gap = parseFloat(getComputedStyle(summary).marginTop) || 0;
      const naturalTop = header.getBoundingClientRect().bottom + gap;
      setCompactHeader(naturalTop < 0);
      // Keep short pages tall enough to scroll past that point in either state.
      setPageMinHeight(Math.ceil(naturalTop + window.scrollY + window.innerHeight + 2));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [loading, loadError]);
  const [showWeekends, setShowWeekends] = React.useState(() => {
    try {
      return window.localStorage.getItem(SHOW_WEEKENDS_KEY) !== 'false';
    } catch {
      return true;
    }
  });

  const toggleWeekends = () => {
    const next = !showWeekends;
    setShowWeekends(next);
    try {
      window.localStorage.setItem(SHOW_WEEKENDS_KEY, String(next));
    } catch {
      // The preference still applies for this session if storage is unavailable.
    }
  };

  React.useEffect(() => {
    setLoading(true);
    setLoadError('');
    try {
      setEntries(loadEntries());
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Could not load time entries from this browser.',
      );
    } finally {
      setLoading(false);
    }
  }, [retry]);

  const days = React.useMemo(() => getWeekDays(weekStart), [weekStart]);
  const weekEnd = weekStart.add(6, 'day');
  const weekEntries = entries.filter((entry) => entry.date >= formatLocalDate(weekStart) && entry.date <= formatLocalDate(weekEnd));
  const weekdayEntries = entries.filter((entry) => {
    return entry.date >= formatLocalDate(weekStart) && entry.date < formatLocalDate(weekStart.add(5, 'day'));
  });
  const weekdayTotal = sumHours(weekdayEntries.map((entry) => entry.hours));
  const missingHours = compareHours(weekdayTotal, WEEKLY_REFERENCE) < 0
    ? subtractHours(WEEKLY_REFERENCE, weekdayTotal)
    : '0';
  const hasWeekEntries = weekEntries.length > 0;

  const commitEntries = (nextEntries: TimeEntry[], failureMessage: string) => {
    try {
      persistEntries(nextEntries);
    } catch (error) {
      notifications.show(
        `${failureMessage} ${error instanceof Error ? error.message : 'Browser storage is unavailable.'}`,
        { severity: 'error' },
      );
      return false;
    }
    entriesRef.current = nextEntries;
    setEntries(nextEntries);
    return true;
  };

  // Scrolls a day-list card so it sits just below the sticky summary. Repeats for a few frames
  // because the summary switches to its compact layout (changing height) while scrolling.
  const revealDay = (dateKey: string, onDone: () => void) => {
    let attempts = 0;
    const step = () => {
      const card = dayCards.current[dateKey];
      const summary = summaryRef.current;
      if (!card || !summary || attempts >= 8) {
        onDone();
        return;
      }
      attempts += 1;
      const delta = card.getBoundingClientRect().top - (summary.getBoundingClientRect().bottom + 12);
      const before = window.scrollY;
      if (Math.abs(delta) > 1) {
        window.scrollBy(0, delta);
      }
      if (Math.abs(delta) <= 1 || (attempts > 1 && window.scrollY === before)) {
        onDone();
        return;
      }
      window.requestAnimationFrame(() => window.requestAnimationFrame(step));
    };
    window.requestAnimationFrame(step);
  };

  const viewToday = () => {
    const today = dayjs();
    const todayKey = formatLocalDate(today);
    setWeekStart(getMonday(today));
    revealDay(todayKey, () => headings.current[todayKey]?.focus({ preventScroll: true }));
  };

  const addTimeToday = () => {
    const today = dayjs();
    if (showWeeklyGrid) {
      openNewEntry(today);
      return;
    }
    setWeekStart(getMonday(today));
    revealDay(formatLocalDate(today), () => openNewEntry(today));
  };

  const openNewEntry = (date: Dayjs) => {
    const dateKey = formatLocalDate(date);
    const dayTotal = sumHours(entries.filter((entry) => entry.date === dateKey).map((entry) => entry.hours));
    const missing = getDailyShortfall(date, dayTotal);
    const projectId = getLastActiveProjectId(entries, dateKey);
    setEntryDialog({
      entry: null,
      draft: {
        ...EMPTY_DRAFT,
        date: dateKey,
        projectId,
        activity: projectId ? getCarriedActivity(entries, dateKey, projectId) : '',
        hours: missing === '0' ? '' : missing,
      },
    });
  };

  const saveEntry = async (entry: TimeEntry) => {
    const isEditing = entries.some((item) => item.id === entry.id);
    const nextEntries = isEditing
      ? entries.map((item) => (item.id === entry.id ? entry : item))
      : [...entries, entry];
    try {
      persistEntries(nextEntries);
    } catch (error) {
      throw new Error(
        `Could not save this entry. ${
          error instanceof Error ? error.message : 'Browser storage is unavailable.'
        }`,
      );
    }
    setEntries(nextEntries);
    const destinationWeek = getMonday(dayjs(entry.date));
    setWeekStart(destinationWeek);
    setEntryDialog(null);
    notifications.show(isEditing ? 'Time entry updated.' : 'Time entry saved.', {
      severity: 'success',
      autoHideDuration: 3000,
    });
    if (entryDialog?.entry && entryDialog.entry.date !== entry.date) {
      window.requestAnimationFrame(() => headings.current[entry.date]?.focus());
    }
  };

  const cloneToNextDay = (allSourceEntries: TimeEntry[]) => {
    const sourceEntries = allSourceEntries.filter((entry) => isProjectActive(entry.projectId));
    const skipped = allSourceEntries.length - sourceEntries.length;
    if (sourceEntries.length === 0) {
      if (skipped > 0) {
        notifications.show('Entries from inactive projects cannot be copied.', { severity: 'warning' });
      }
      return;
    }
    const sourceDate = sourceEntries[0].date;
    const targetDay = dayjs(sourceDate).add(1, 'day');
    const targetDate = formatLocalDate(targetDay);
    const copies = sourceEntries.map((entry) => ({ ...entry, id: newEntryId(), date: targetDate }));
    const targetTotal = sumHours([
      ...entries.filter((entry) => entry.date === targetDate).map((entry) => entry.hours),
      ...copies.map((entry) => entry.hours),
    ]);
    if (compareHours(targetTotal, DAILY_LIMIT) > 0) {
      notifications.show(
        `Could not copy: ${targetDay.format('DD/MM/YYYY')} would exceed the 24 h daily maximum.`,
        { severity: 'error' },
      );
      return;
    }
    const nextEntries = [...entries, ...copies];
    if (!commitEntries(nextEntries, 'Could not copy.')) {
      return;
    }
    const count = copies.length === 1 ? '1 entry' : `${copies.length} entries`;
    const key = `copied-${copies[0].id}`;
    const copyIds = new Set(copies.map((entry) => entry.id));
    const skippedNote = skipped > 0 ? ` Skipped ${skipped} from inactive projects.` : '';
    notifications.show(`Copied ${count} to ${targetDay.format('ddd DD/MM/YYYY')}.${skippedNote}`, {
      key,
      severity: 'success',
      autoHideDuration: 6000,
      actionText: 'Undo',
      onAction: () => {
        notifications.close(key);
        commitEntries(
          entriesRef.current.filter((entry) => !copyIds.has(entry.id)),
          'Could not undo the copy.',
        );
      },
    });
  };

  const removeEntryWithUndo = (target: TimeEntry) => {
    const nextEntries = entries.filter((entry) => entry.id !== target.id);
    if (!commitEntries(nextEntries, 'Could not delete the entry.')) {
      return;
    }
    setEntryDialog(null);
    const key = `deleted-${target.id}`;
    notifications.show(
      `Deleted ${formatHours(target.hours)} h · ${projectLabel(target.projectId)} · ${dayjs(target.date).format('DD/MM/YYYY')}.`,
      {
        key,
        severity: 'success',
        autoHideDuration: 8000,
        actionText: 'Undo',
        onAction: () => {
          notifications.close(key);
          commitEntries([...entriesRef.current, target], 'Could not restore the entry.');
        },
      },
    );
  };

  const reseedEntries = () => {
    const previous = entriesRef.current;
    if (!commitEntries(createSeedEntries(dayjs()), 'Could not reset the sample data.')) {
      return;
    }
    setEntryDialog(null);
    setWeekStart(getMonday(dayjs()));
    const key = 'reseeded';
    notifications.show('All entries were cleared and the sample data was loaded again.', {
      key,
      severity: 'success',
      autoHideDuration: 8000,
      actionText: 'Undo',
      onAction: () => {
        notifications.close(key);
        commitEntries(previous, 'Could not restore your entries.');
      },
    });
  };

  const changeWeek = (delta: number) => setWeekStart((current) => current.add(delta, 'week'));
  const formatRange = (start: Dayjs, end: Dayjs) => {
    return `${start.format('DD/MM/YYYY')} – ${end.format('DD/MM/YYYY')}`;
  };

  if (loading) {
    return (
      <Box
        role="status"
        aria-label="Loading time entries"
        sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 4, sm: 8 } }}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Typography variant="h5" component="h1">
              Time entries could not be loaded
            </Typography>
            <Typography role="alert" color="error">
              {loadError}
            </Typography>
            <Button variant="contained" onClick={() => setRetry((current) => current + 1)}>
              Retry
            </Button>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container
        maxWidth={showWeeklyGrid ? false : 'md'}
        sx={{ py: { xs: 2, sm: 4 }, minHeight: pageMinHeight, overflowAnchor: 'none' }}
      >
        <Stack spacing={3}>
          <Box
            ref={headerRef}
            component="header"
            sx={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
                Time tracker
              </Typography>
              <Typography color="text.secondary">Your week at a glance</Typography>
            </Box>
            <ColorModeIconDropdown />
          </Box>

          <Paper
            ref={summaryRef}
            variant="outlined"
            sx={{
              position: 'sticky',
              top: 0,
              zIndex: 'appBar',
              ...(compactHeader
                ? {
                    mx: { xs: -2, sm: -3 },
                    px: { xs: 2, sm: 3 },
                    py: 1,
                    borderRadius: 0,
                    borderWidth: '0 0 1px 0',
                    bgcolor: 'background.default',
                    boxShadow: 3,
                  }
                : { p: { xs: 2, sm: 3 } }),
            }}
          >
            {compactHeader ? (
            <Stack
              direction="row"
              useFlexGap
              sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 2.5, rowGap: 1 }}
            >
              <Box sx={{ mr: 'auto' }}>
                <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  Week of {weekStart.format('DD/MM/YYYY')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatRange(weekStart, weekEnd)}
                </Typography>
              </Box>
              <Typography variant="body2">
                <Box component="span" sx={{ fontWeight: 700 }}>{formatHours(missingHours)} h</Box>{' '}
                <Box component="span" sx={{ color: 'text.secondary' }}>missing</Box>
              </Typography>
              <Typography variant="body2">
                <Box component="span" sx={{ fontWeight: 700 }}>{formatHours(weekdayTotal)}</Box>{' '}
                <Box component="span" sx={{ color: 'text.secondary' }}>of 42 h</Box>
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <IconButton size="small" aria-label="Previous week" onClick={() => changeWeek(-1)}>
                  <ArrowBackIosNewIcon sx={{ fontSize: 14 }} />
                </IconButton>
                <Button size="small" variant="outlined" onClick={() => setWeekStart(getMonday(dayjs()))}>
                  This week
                </Button>
                <IconButton size="small" aria-label="Next week" onClick={() => changeWeek(1)}>
                  <ArrowForwardIosIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Stack>
              <Stack direction="row" spacing={0.75} sx={{ '& .MuiButton-root': { whiteSpace: 'nowrap' } }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={addTimeToday}
                >
                  Add time today
                </Button>
                {!isDesktop && (
                  <Button size="small" variant="outlined" startIcon={<TodayIcon />} onClick={viewToday}>
                    View today
                  </Button>
                )}
              </Stack>
            </Stack>
            ) : (
            <Stack spacing={2}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                sx={{
                  alignItems: { sm: 'center' },
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Box>
                  <Typography variant="h5" component="h2">
                    Week of {weekStart.format('DD/MM/YYYY')}
                  </Typography>
                  <Typography color="text.secondary">{formatRange(weekStart, weekEnd)}</Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <IconButton aria-label="Previous week" onClick={() => changeWeek(-1)}>
                    <ArrowBackIosNewIcon fontSize="small" />
                  </IconButton>
                  <Button variant="outlined" onClick={() => setWeekStart(getMonday(dayjs()))}>
                    This week
                  </Button>
                  <IconButton aria-label="Next week" onClick={() => changeWeek(1)}>
                    <ArrowForwardIosIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' },
                  gap: 2,
                  alignItems: 'center',
                  p: 2,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                }}
              >
                <Box>
                  <Typography variant="overline" color="text.secondary">
                    Hours still missing
                  </Typography>
                  <Typography variant="h4" component="p" aria-live="polite">
                    {formatHours(missingHours)} h
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="overline" color="text.secondary">
                    Weekday total
                  </Typography>
                  <Typography variant="h6" component="p">
                    {formatHours(weekdayTotal)} of 42 h
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {compareHours(weekdayTotal, WEEKLY_REFERENCE) === 0
                      ? 'On reference'
                      : `${formatHours(
                          compareHours(weekdayTotal, WEEKLY_REFERENCE) > 0
                            ? subtractHours(weekdayTotal, WEEKLY_REFERENCE)
                            : subtractHours(WEEKLY_REFERENCE, weekdayTotal),
                        )} h ${compareHours(weekdayTotal, WEEKLY_REFERENCE) > 0 ? 'above' : 'below'} reference`}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ '& .MuiButton-root': { px: 1.5, whiteSpace: 'nowrap' } }}>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={addTimeToday}
                  >
                    Add time today
                  </Button>
                  {!isDesktop && (
                    <Button variant="outlined" startIcon={<TodayIcon />} onClick={viewToday}>
                      View today
                    </Button>
                  )}
                </Stack>
              </Box>
            </Stack>
            )}
          </Paper>

          {isDesktop && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <ToggleButtonGroup
                exclusive
                value={desktopView}
                onChange={(_, value: string | null) => {
                  if (value) setDesktopView(value);
                }}
                aria-label="Time entry view"
                size="small"
              >
                <ToggleButton value="week">Week grid</ToggleButton>
                <ToggleButton value="days">Day list</ToggleButton>
              </ToggleButtonGroup>
              {showWeeklyGrid && (
                <FormControlLabel
                  control={<Switch checked={showWeekends} onChange={toggleWeekends} />}
                  label="Show weekends"
                />
              )}
            </Stack>
          )}

          {!hasWeekEntries && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography color="text.secondary">
                No time has been logged this week yet. Choose a day below to add your first entry.
              </Typography>
            </Paper>
          )}

          {showWeeklyGrid ? (
            <WeeklyGrid
              days={showWeekends ? days : days.slice(0, 5)}
              entries={entries}
              onSave={saveEntry}
              onEdit={(entry) => setEntryDialog({ entry, draft: { ...entry } })}
              onDelete={removeEntryWithUndo}
              onClone={cloneToNextDay}
            />
          ) : (
          <Stack spacing={1.5}>
            {days.map((date) => {
              const dateKey = formatLocalDate(date);
              const dateEntries = entries.filter((entry) => entry.date === dateKey);
              const total = sumHours(dateEntries.map((entry) => entry.hours));
              const remaining = getDailyShortfall(date, total);
              const belowReference = remaining !== '0';
              const isToday = date.isSame(dayjs(), 'day');

              return (
                <Paper
                  key={dateKey}
                  ref={(element: HTMLElement | null) => {
                    dayCards.current[dateKey] = element;
                  }}
                  variant="outlined"
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    borderColor: isToday ? 'primary.main' : belowReference ? 'warning.main' : 'divider',
                    borderLeftWidth: belowReference ? 4 : undefined,
                    borderLeftColor: belowReference ? 'warning.main' : undefined,
                    bgcolor: isToday
                      ? alpha(theme.palette.primary.main, 0.12)
                      : belowReference ? alpha(theme.palette.warning.main, 0.06) : undefined,
                  }}
                >
                  <Stack spacing={1.5}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      sx={{
                        alignItems: { sm: 'center' },
                        justifyContent: 'space-between',
                        gap: 1,
                      }}
                    >
                      <Box>
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                          <Typography
                            variant="h6"
                            component="h2"
                            id={`day-${dateKey}`}
                            aria-current={isToday ? 'date' : undefined}
                            tabIndex={-1}
                            ref={(element: HTMLElement | null) => {
                              headings.current[dateKey] = element;
                            }}
                          >
                            {date.format('dddd, MMMM D')}
                          </Typography>
                          <Tooltip title={`Copy all entries to ${date.add(1, 'day').format('ddd DD/MM')}`}>
                            <span>
                              <IconButton
                                size="small"
                                aria-label={`Copy all ${dateKey} entries to next day`}
                                disabled={!dateEntries.some((entry) => isProjectActive(entry.projectId))}
                                onClick={() => cloneToNextDay(dateEntries)}
                                sx={{ width: 28, height: 28, border: 0, bgcolor: 'transparent' }}
                              >
                                <ContentCopyIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                        <DailyHours date={date} total={total} />
                      </Box>
                      <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={() => openNewEntry(date)}
                        sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
                      >
                        {belowReference ? `Add time (${formatHours(remaining)} h missing)` : 'Add time'}
                      </Button>
                    </Stack>
                    {dateEntries.length > 0 ? (
                      <Stack spacing={1}>
                        {dateEntries.map((entry) => {
                          const project = projects.find((item) => item.id === entry.projectId);
                          return (
                            <Box
                              key={entry.id}
                              sx={{
                                display: 'flex',
                                flexDirection: { xs: 'column', sm: 'row' },
                                alignItems: { sm: 'center' },
                                justifyContent: 'space-between',
                                gap: 1,
                                p: 1.5,
                                borderRadius: 1,
                                bgcolor: 'background.default',
                                border: 1,
                                borderColor: 'divider',
                              }}
                            >
                              <Box sx={{ minWidth: 0 }}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                >
                                  <Typography sx={{ fontWeight: 600 }}>
                                    {projectLabel(entry.projectId)}
                                  </Typography>
                                  {project && !project.active && (
                                    <Chip label="Inactive project" size="small" color="warning" />
                                  )}
                                  <Typography>{formatHours(entry.hours)} h</Typography>
                                </Stack>
                                <Typography variant="body2" color="text.secondary">
                                  {entry.activity}
                                  {entry.comment ? ` · ${entry.comment}` : ''}
                                </Typography>
                              </Box>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <Tooltip
                                  title={
                                    project?.active
                                      ? `Copy to ${date.add(1, 'day').format('ddd DD/MM')}`
                                      : 'Inactive project: cannot be copied'
                                  }
                                >
                                  <span>
                                    <IconButton
                                      size="small"
                                      aria-label={`Copy ${entry.hours} hours, ${entry.activity}: ${projectLabel(entry.projectId)}, ${dateKey} to next day`}
                                      disabled={!project?.active}
                                      onClick={() => cloneToNextDay([entry])}
                                      sx={{ width: 28, height: 28, border: 0, bgcolor: 'transparent' }}
                                    >
                                      <ContentCopyIcon sx={{ fontSize: 16 }} />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                                <Button
                                  size="small"
                                  startIcon={<EditOutlinedIcon />}
                                  onClick={() =>
                                    setEntryDialog({
                                      entry,
                                      draft: {
                                        date: entry.date,
                                        projectId: entry.projectId,
                                        activity: entry.activity,
                                        hours: entry.hours,
                                        comment: entry.comment,
                                      },
                                    })
                                  }
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="small"
                                  color="error"
                                  startIcon={<DeleteOutlineIcon />}
                                  onClick={() => removeEntryWithUndo(entry)}
                                >
                                  Delete
                                </Button>
                              </Stack>
                            </Box>
                          );
                        })}
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No entries yet.
                      </Typography>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
          )}
        </Stack>
      </Container>

      <AppFooter onReseed={reseedEntries} />

      {entryDialog && (
        <EntryDialog
          key={entryDialog.entry?.id ?? `new-${entryDialog.draft.date}-${entryDialog.draft.hours}`}
          open
          entry={entryDialog.entry}
          initialDraft={entryDialog.draft}
          entries={entries}
          onClose={() => setEntryDialog(null)}
          onSave={saveEntry}
          onDelete={removeEntryWithUndo}
        />
      )}
    </LocalizationProvider>
  );
}
