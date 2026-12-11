import RestartAltIcon from '@mui/icons-material/RestartAlt';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

const footerLinks = ['Help', 'About', 'Privacy', 'Terms of use', 'Contact'];

type AppFooterProps = {
  onReseed: () => void;
};

export default function AppFooter({ onReseed }: AppFooterProps) {
  return (
    <Box
      component="footer"
      sx={{ mt: 4, py: 3, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Container maxWidth={false}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 1 }}>
            {footerLinks.map((label) => (
              <Link
                key={label}
                href="#"
                underline="hover"
                color="text.secondary"
                variant="body2"
                onClick={(event) => event.preventDefault()}
              >
                {label}
              </Link>
            ))}
          </Stack>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              © {new Date().getFullYear()} Time Tracker
            </Typography>
            <Tooltip describeChild title="Delete all entries and load the sample data again (can be undone)">
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<RestartAltIcon />}
                onClick={onReseed}
              >
                Reset sample data
              </Button>
            </Tooltip>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
