import { useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Card,
  CardContent,
} from '@mui/material';
import {
  Extension as ExtensionIcon,
  History as HistoryIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';
import { ExtensionList } from '@/components/admin/ExtensionList';
import { VersionHistory } from '@/components/admin/VersionHistory';
import { UploadForm } from '@/components/admin/UploadForm';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <Box role="tabpanel" hidden={value !== index} sx={{ mt: 3 }}>
      {value === index && children}
    </Box>
  );
}

export const AdminPage = () => {
  const [tab, setTab] = useState(0);

  return (
    <Box sx={{ display: 'grid', gap: 4 }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          Admin Panel
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage Chrome extensions and version releases
        </Typography>
      </Box>

      <Card>
        <CardContent>
          <Tabs
            value={tab}
            onChange={(_, newValue) => setTab(newValue)}
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab icon={<ExtensionIcon />} iconPosition="start" label="Extensions" />
            <Tab icon={<HistoryIcon />} iconPosition="start" label="Version History" />
            <Tab icon={<CloudUploadIcon />} iconPosition="start" label="Upload New Version" />
          </Tabs>
          <TabPanel value={tab} index={0}>
            <ExtensionList />
          </TabPanel>
          <TabPanel value={tab} index={1}>
            <VersionHistory />
          </TabPanel>
          <TabPanel value={tab} index={2}>
            <UploadForm />
          </TabPanel>
        </CardContent>
      </Card>
    </Box>
  );
};
