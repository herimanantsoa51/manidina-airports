import { Routes, Route } from 'react-router-dom'
import {MapView} from "./pages/MapView";
import RouteDetailsPage from "./pages/RouteDetailsPage";
import AirlineDetailsPage from "./pages/AirlineDetailsPage";
import AircraftDetailsPage from "./pages/AircraftDetailsPage";
import RunwayDetailsPage from "./pages/RunwayDetailsPage";
import NavaidDetailsPage from "./pages/NavaidDetailsPage";
import WaypointDetailsPage from "./pages/WaypointDetailsPage";
import { AirportDetailPage } from './pages/AirportDetailsPage';
import  RegionDetailsPage  from './pages/RegionDetailsPage';
import  CountryDetailsPage  from './pages/CountryDetailsPage';

export function AppRoutes() {
  return (
      <Routes>
        <Route path="/" element={<MapView />} />
        <Route path="/airport/:ident" element={<AirportDetailPage />} />
        <Route path="/route/:source/:destination" element={<RouteDetailsPage />} />
        <Route path="/airline/:id" element={<AirlineDetailsPage />} />
        <Route path="/aircraft/:id" element={<AircraftDetailsPage />} />
        <Route path="/runway/:id" element={<RunwayDetailsPage />} />
        <Route path="/navaid/:id" element={<NavaidDetailsPage />} />
        <Route path="/waypoint/:id" element={<WaypointDetailsPage />} />
        <Route path="/region/:code" element={<RegionDetailsPage />} />
        <Route path="/country/:code" element={<CountryDetailsPage />} />
      </Routes>
  )
}

