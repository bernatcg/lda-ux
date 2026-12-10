import * as React from 'react';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, type Theme } from '@mui/material/styles';
import dayjs, { type Dayjs } from 'dayjs';
import {
  activities,
  formatHours,
  formatLocalDate,
  getDailyShortfall,
  normalizeHours,
  projects,
  sumHours,
  validateDraft,
  type EntryDraft,
  type TimeEntry,
} from './data/timeEntries';
import DailyHours from './DailyHours';

interface WeeklyGridProps {
  days: Dayjs[];
  entries: TimeEntry[];
  onSave: (entry: TimeEntry) => Promise<void>;
  onEdit: (entry: TimeEntry) => void;
  onDelete: (entry: TimeEntry) => void;
  onClone: (entries: TimeEntry[]) => void;
}

const smallIconButton = {
  width: 24,
  height: 24,
  minWidth: 0,
  p: 0,
  border: 0,
  bgcolor: 'transparent',
} as const;

function NewCellEntry({
  date,
  projectId,
  entries,
  onSave,
}: {
  date: string;
  projectId: string;
  entries: TimeEntry[];
  onSave: WeeklyGridProps['onSave'];
}) {
  const [draft, setDraft] = React.useState<EntryDraft | null>(null);
  const [error, setError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const project = projects.find((item) => item.id === projectId)!;
  const label = `${project.name}, ${date}`;

  const startEntry = () => {
    const previous = entries
      .filter((entry) => entry.projectId === projectId && entry.date < date)
      .reduce<TimeEntry | undefined>(
        (latest, entry) => !latest || entry.date >= latest.date ? entry : latest,
        undefined,
      );
    setDraft({ date, projectId, activity: previous?.activity ?? '', hours: '', comment: '' });
    setError('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) {
      return;
    }
    const errors = validateDraft(draft, entries);
    const validationError = errors.hours ?? errors.activity ?? errors.projectId ?? errors.date;
    if (validationError || !draft.activity) {
      setError(validationError ?? 'Choose an activity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...draft,
        id: globalThis.crypto.randomUUID(),
        activity: draft.activity,
        hours: normalizeHours(draft.hours),
      });
      setDraft(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this entry.');
    } finally {
      setSaving(false);
    }
  };

  if (!draft) {
    return (
      <Button
        size="small"
        startIcon={<AddIcon />}
        disabled={!project.active}
        aria-label={`Add time: ${label}`}
        onClick={startEntry}
      >
        Add time
      </Button>
    );
  }

  return (
    <Box component="form" onSubmit={submit} aria-label={`New time: ${label}`} noValidate>
      <Stack spacing={1}>
        <TextField
          autoFocus
          size="small"
          label="Hours"
          value={draft.hours}
          disabled={saving}
          onChange={(event) => {
            setDraft({ ...draft, hours: event.target.value });
            setError('');
          }}
          slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Hours: ${label}` } }}
        />
        <TextField
          select
          size="small"
          label="Activity"
          value={draft.activity}
          disabled={saving}
          onChange={(event) => {
            const activity = activities.find((item) => item === event.target.value);
            setDraft({ ...draft, activity: activity ?? '' });
            setError('');
          }}
          sx={{ '& .MuiSelect-select': { whiteSpace: 'normal', fontSize: '0.75rem' } }}
        >
          {activities.map((activity) => (
            <MenuItem key={activity} value={activity}>{activity}</MenuItem>
          ))}
        </TextField>
        {error && <Typography variant="caption" color="error" role="alert">{error}</Typography>}
        <Button type="submit" variant="contained" size="small" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button size="small" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button>
      </Stack>
    </Box>
  );
}

export default function WeeklyGrid({ days, entries, onSave, onEdit, onDelete, onClone }: WeeklyGridProps) {
  const todayKey = formatLocalDate(dayjs());
  const columnBackground = (theme: Theme, date: Dayjs, belowReference = false) => {
    if (formatLocalDate(date) === todayKey) {
      return alpha(theme.palette.primary.main, 0.12);
    }
    if (belowReference) {
      return alpha(theme.palette.warning.main, 0.1);
    }
    return date.day() === 0 || date.day() === 6 ? theme.palette.action.hover : undefined;
  };
  const dailyTotals = days.map((date) => {
    const dateKey = formatLocalDate(date);
    const total = sumHours(entries.filter((entry) => entry.date === dateKey).map((entry) => entry.hours));
    return {
      date,
      dateKey,
      total,
      belowReference: getDailyShortfall(date, total) !== '0',
      isToday: dateKey === todayKey,
    };
  });

  return (
    <Stack spacing={1.5} sx={{ minWidth: 0, width: '100%' }}>
      <Typography variant="body2" color="text.secondary">
        Add hours and an activity in any cell. Activities default to the most recent earlier
        entry for that project. Select an entry to edit its details.
      </Typography>
      <TableContainer
        role="region"
        aria-label="Scrollable weekly grid"
        tabIndex={0}
        sx={{
          width: '100%',
          maxWidth: '100%',
          overflowX: 'auto',
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        <Table
          aria-label="Weekly time entries by project"
          sx={{
            minWidth: 210 + days.length * 130,
            tableLayout: 'fixed',
            '& th, & td': { p: 1.25, verticalAlign: 'top', borderRight: 1, borderRightColor: 'divider' },
            '& th:first-of-type': {
              position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper', width: 210,
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell scope="col">Project / customer</TableCell>
              {dailyTotals.map(({ date, dateKey, total, belowReference, isToday }) => (
                <TableCell
                  key={dateKey}
                  scope="col"
                  aria-current={isToday ? 'date' : undefined}
                  sx={{
                    bgcolor: (theme) => columnBackground(theme, date, belowReference),
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography sx={{ fontWeight: 600 }}>{date.format('ddd')}</Typography>
                    <Tooltip title="Copy day to next day">
                      <span>
                        <IconButton
                          size="small"
                          aria-label={`Copy ${dateKey} to next day`}
                          disabled={!entries.some((entry) => entry.date === dateKey)}
                          onClick={() => onClone(entries.filter((entry) => entry.date === dateKey))}
                          sx={smallIconButton}
                        >
                          <ContentCopyIcon sx={{ fontSize: 15 }} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">{date.format('MMM D')}</Typography>
                  <DailyHours date={date} total={total} />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell component="th" scope="row">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{project.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{project.customer}</Typography>
                  {!project.active && <Chip label="Inactive project" size="small" color="warning" />}
                </TableCell>
                {days.map((date) => {
                  const dateKey = formatLocalDate(date);
                  const cellEntries = entries.filter(
                    (entry) => entry.date === dateKey && entry.projectId === project.id,
                  );
                  return (
                    <TableCell key={dateKey} sx={{ bgcolor: (theme) => columnBackground(theme, date) }}>
                      <Stack spacing={1}>
                        {cellEntries.map((entry) => (
                          <Box key={entry.id} sx={{ position: 'relative', border: 1, borderColor: 'divider', borderRadius: 1 }}>
                            <Button
                              fullWidth
                              onClick={() => onEdit(entry)}
                              aria-label={`Edit ${entry.hours} hours, ${entry.activity}: ${project.name}, ${dateKey}`}
                              sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', pl: 1, pr: 6.5 }}
                            >
                              <Typography component="span" variant="body2" sx={{ fontWeight: 600 }}>{formatHours(entry.hours)} h</Typography>
                              <Typography component="span" variant="caption">{entry.activity}</Typography>
                              {entry.comment && <Typography component="span" variant="caption" color="text.secondary">{entry.comment}</Typography>}
                            </Button>
                            <Tooltip title="Copy to next day">
                              <span style={{ position: 'absolute', top: 4, right: 30 }}>
                                <IconButton
                                  size="small"
                                  aria-label={`Copy ${entry.hours} hours, ${entry.activity}: ${project.name}, ${dateKey} to next day`}
                                  onClick={() => onClone([entry])}
                                  sx={smallIconButton}
                                >
                                  <ContentCopyIcon sx={{ fontSize: 15 }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <IconButton
                              size="small"
                              color="error"
                              aria-label={`Delete ${entry.hours} hours, ${entry.activity}: ${project.name}, ${dateKey}`}
                              onClick={() => onDelete(entry)}
                              sx={{
                                ...smallIconButton,
                                position: 'absolute',
                                top: 4,
                                right: 4,
                              }}
                            >
                              <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Box>
                        ))}
                        <NewCellEntry date={dateKey} projectId={project.id} entries={entries} onSave={onSave} />
                      </Stack>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell component="th" scope="row">Daily total</TableCell>
              {dailyTotals.map(({ date, dateKey, total }) => (
                <TableCell key={dateKey} sx={{ bgcolor: (theme) => columnBackground(theme, date) }}>
                  <DailyHours date={date} total={total} />
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
    </Stack>
  );
}
