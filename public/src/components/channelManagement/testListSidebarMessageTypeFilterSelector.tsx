import { FormControl, InputLabel, MenuItem, Select, SelectChangeEvent } from '@mui/material';
import { styled } from '@mui/material/styles';
import React from 'react';
import type { Inline1MessageTypeFilter } from './inline1Tests/utils/filterTestsByMessageType';

const Container = styled(FormControl)({ marginTop: '8px' });

interface TestListSidebarMessageTypeFilterSelectorProps {
  messageTypeFilter: Inline1MessageTypeFilter;
  handleMessageTypeFilterChange: (messageType: Inline1MessageTypeFilter) => void;
}

const TestListSidebarMessageTypeFilterSelector: React.FC<
  TestListSidebarMessageTypeFilterSelectorProps
> = ({ messageTypeFilter, handleMessageTypeFilterChange }) => {
  return (
    <Container fullWidth>
      <InputLabel id="filter-message-type-select-label" htmlFor="filter-message-type-select">
        Filter by Message Type
      </InputLabel>
      <Select<Inline1MessageTypeFilter>
        labelId="filter-message-type-select-label"
        name="filter-message-type-select"
        value={messageTypeFilter}
        label="Filter by Message Type"
        inputProps={{ id: 'filter-message-type-select' }}
        onChange={(event: SelectChangeEvent<Inline1MessageTypeFilter>): void =>
          handleMessageTypeFilterChange(event.target.value as Inline1MessageTypeFilter)
        }
      >
        <MenuItem value="ALL">Show all tests</MenuItem>
        <MenuItem value="Inline1SupportMessage">Supporter revenue / App download</MenuItem>
        <MenuItem value="Inline1PuzzlesMessage">Puzzles</MenuItem>
        <MenuItem value="Inline1NewsletterMessage">Newsletter sign ups</MenuItem>
      </Select>
    </Container>
  );
};

export default TestListSidebarMessageTypeFilterSelector;
