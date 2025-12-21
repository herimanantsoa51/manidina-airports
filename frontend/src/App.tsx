// src/App.tsx
import { NavigationLayout } from './components/NavigationLayout';
import { AppRoutes } from './AppRoutes';

function App() {
  return (
      <NavigationLayout>
        <AppRoutes />
      </NavigationLayout>
  );
}

export default App;