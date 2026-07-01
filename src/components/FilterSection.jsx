import { Box, Button } from '@mui/material'
import { primaryButtonSx } from '../utils/layout'

const FilterSection = ({ children, showActions = false, onSearch, onReset }) => (
  <Box
  className="filter-section"
  sx={{
    display: 'flex',
    flexWrap: { xs: 'wrap', lg: 'nowrap' },
    alignItems: 'center',
    gap: 2,

    // Desktop
    p: { xs: 0, lg: 2.5 },
    mb: 2.5,

    bgcolor: { xs: 'transparent', lg: '#fff' },
    border: { xs: 'none', lg: '1px solid #e2e8f0' },
    borderRadius: { xs: 0, lg: 2 },
    boxShadow: { xs: 'none', lg: 'inherit' },
  }}
>
    <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', lg: 'nowrap' }, alignItems: 'center', gap: 2, flex: 1, minWidth: 0, width: '100%' }}>
      {children}
    </Box>
    {showActions && (
      <Box sx={{ display: 'flex', gap: 1, flexShrink: 0, width: { xs: '100%', lg: 'auto' }, justifyContent: { xs: 'flex-end', lg: 'flex-start' } }}>
        <Button variant="contained" onClick={onSearch} sx={primaryButtonSx}>Search</Button>
        <Button variant="outlined" onClick={onReset} sx={{ height: 44, px: 3 }}>Reset</Button>
      </Box>
    )}
  </Box>
)

export default FilterSection
