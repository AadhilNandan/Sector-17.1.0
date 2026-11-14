import { createBrowserRouter, Navigate } from 'react-router-dom';
import { MainMenuScreen } from '../features/screens/MainMenuScreen';
import { MissionSelectionScreen } from '../features/screens/MissionSelectionScreen';
import { SpacecraftWorkshopScreen } from '../features/screens/SpacecraftWorkshopScreen';
import { TrajectoryPlannerScreen } from '../features/screens/TrajectoryPlannerScreen';
import { MissionOperationsScreen } from '../features/screens/MissionOperationsScreen';
import { MissionDecisionScreen } from '../features/screens/MissionDecisionScreen';
import { SurfaceExplorationScreen } from '../features/screens/SurfaceExplorationScreen';
import { AnomalyDetectedScreen } from '../features/screens/AnomalyDetectedScreen';
import { MissionDebriefScreen } from '../features/screens/MissionDebriefScreen';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainMenuScreen />,
  },
  {
    path: '/missions',
    element: <MissionSelectionScreen />,
  },
  {
    path: '/workshop',
    element: <SpacecraftWorkshopScreen />,
  },
  {
    path: '/trajectory',
    element: <TrajectoryPlannerScreen />,
  },
  {
    path: '/operations',
    element: <MissionOperationsScreen />,
  },
  {
    path: '/decisions',
    element: <MissionDecisionScreen />,
  },
  {
    path: '/surface',
    element: <SurfaceExplorationScreen />,
  },
  {
    path: '/anomaly',
    element: <AnomalyDetectedScreen />,
  },
  {
    path: '/debrief',
    element: <MissionDebriefScreen />,
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
