-- OPTIMISATION PERFORMANCE - INDEX SQL
-- Ces index vont accélérer considérablement les requêtes

-- INDEX POUR WAYPOINTS
CREATE INDEX IF NOT EXISTS idx_waypoints_latitude ON waypoints(latitude);
CREATE INDEX IF NOT EXISTS idx_waypoints_longitude ON waypoints(longitude);
CREATE INDEX IF NOT EXISTS idx_waypoints_lat_lon ON waypoints(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_waypoints_country ON waypoints(country_code);
CREATE INDEX IF NOT EXISTS idx_waypoints_ident ON waypoints(ident);

-- INDEX POUR NAVAIDS
CREATE INDEX IF NOT EXISTS idx_navaids_latitude ON navaids(latitude_deg);
CREATE INDEX IF NOT EXISTS idx_navaids_longitude ON navaids(longitude_deg);
CREATE INDEX IF NOT EXISTS idx_navaids_lat_lon ON navaids(latitude_deg, longitude_deg);
CREATE INDEX IF NOT EXISTS idx_navaids_type ON navaids(type);
CREATE INDEX IF NOT EXISTS idx_navaids_country ON navaids(iso_country);
CREATE INDEX IF NOT EXISTS idx_navaids_airport ON navaids(associated_airport);
CREATE INDEX IF NOT EXISTS idx_navaids_ident ON navaids(ident);

-- INDEX POUR AIRPORTS
CREATE INDEX IF NOT EXISTS idx_airports_latitude ON airports(latitude_deg);
CREATE INDEX IF NOT EXISTS idx_airports_longitude ON airports(longitude_deg);
CREATE INDEX IF NOT EXISTS idx_airports_lat_lon ON airports(latitude_deg, longitude_deg);
CREATE INDEX IF NOT EXISTS idx_airports_type ON airports(type);
CREATE INDEX IF NOT EXISTS idx_airports_country ON airports(iso_country);
CREATE INDEX IF NOT EXISTS idx_airports_scheduled ON airports(scheduled_service);

-- ANALYZE pour mettre à jour les statistiques
ANALYZE waypoints;
ANALYZE navaids;
ANALYZE airports;

SELECT 'Index créés avec succès!' AS status;
