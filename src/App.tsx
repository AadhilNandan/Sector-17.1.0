import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { ExpeditionProvider } from './context/ExpeditionContext';

export const App: React.FC = () => {
  return (
    <ExpeditionProvider>
      <RouterProvider router={router} />
    </ExpeditionProvider>
  );
};

export default App;
