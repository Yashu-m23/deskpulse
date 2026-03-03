import { BrowserRouter } from 'react-router-dom';

import { AuthBootstrapContainer } from '@/features/auth';
import { AppRoutes } from '@/routes';

function App() {
  return (
    <BrowserRouter>
      <AuthBootstrapContainer />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
