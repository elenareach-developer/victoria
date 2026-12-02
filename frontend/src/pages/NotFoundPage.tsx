import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { PageHeader } from '../components/common/PageHeader'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Тропинка заросла" />
      <Typography sx={{ mb: 2 }}>Такой страницы в оранжерее нет.</Typography>
      <Button component={RouterLink} to="/" variant="contained">
        Вернуться на главную
      </Button>
    </>
  )
}
