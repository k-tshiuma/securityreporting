import pool from '../config/db.js';

const INITIAL_INCIDENTS = [
  {
    id: 'SK-482019',
    title: 'Armed Robbery Reported',
    type: 'Armed Robbery',
    severity: 'HIGH',
    time: '2 mins ago',
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    commune: 'Gombe',
    quartier: 'Haut-Gombe',
    avenue: 'Avenue de la Justice',
    houseNumber: '14A',
    latitude: -4.3160,
    longitude: 15.3120,
    status: 'Awaiting Dispatch',
    casualties: false,
    reporterName: 'Marcel Kabamba',
    reporterPhone: '+243 812 345 678'
  },
  {
    id: 'SK-910283',
    title: 'Property Vandalism',
    type: 'KULUNA Activity',
    severity: 'LOW',
    time: '14 mins ago',
    timestamp: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    commune: 'Lingwala',
    quartier: 'Singa Mopepe',
    avenue: 'Avenue Kabinda',
    houseNumber: '112',
    latitude: -4.3245,
    longitude: 15.3012,
    status: 'Under Review',
    casualties: false,
    reporterName: 'Jeanne Masengo',
    reporterPhone: '+243 899 112 233'
  },
  {
    id: 'SK-374921',
    title: 'Traffic Obstruction',
    type: 'Other',
    severity: 'MEDIUM',
    time: '28 mins ago',
    timestamp: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
    commune: 'Bandalungwa',
    quartier: 'Bandal-Synkin',
    avenue: 'Avenue Kasa-Vubu',
    houseNumber: '489',
    latitude: -4.3310,
    longitude: 15.2980,
    status: 'Units Responding',
    casualties: false,
    reporterName: 'Alain Mpoyi',
    reporterPhone: '+243 821 556 778'
  },
  {
    id: 'SK-829103',
    title: 'Structure Fire Alert',
    type: 'Civil Unrest',
    severity: 'HIGH',
    time: '45 mins ago',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    commune: 'Limete',
    quartier: 'Quartier Industriel',
    avenue: 'Avenue des Poids Lourds',
    houseNumber: '12',
    latitude: -4.3420,
    longitude: 15.3210,
    status: 'On-Site Assistance',
    casualties: true,
    casualtyCount: 3,
    casualtyDetails: 'Smoke inhalation, non-critical burns',
    reporterName: 'Chef de Brigade Limete',
    reporterPhone: '+243 855 001 002'
  }
];

export const getIncidents = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM incidents ORDER BY timestamp DESC');
    
    // Self-bootstrap if table is empty
    if (rows.length === 0) {
      console.log('Populating empty incidents table with initial bootstrap data...');
      for (const inc of INITIAL_INCIDENTS) {
        const sqlDate = new Date(inc.timestamp).toISOString().slice(0, 19).replace('T', ' ');
        await pool.query(
          `INSERT INTO incidents (
            id, title, type, severity, timestamp, commune, quartier, avenue, house_number, 
            latitude, longitude, status, casualties, casualty_count, casualty_details, 
            reporter_name, reporter_phone
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            inc.id, inc.title, inc.type, inc.severity, sqlDate, inc.commune, inc.quartier, inc.avenue, inc.houseNumber,
            inc.latitude, inc.longitude, inc.status, inc.casualties ? 1 : 0, inc.casualtyCount || 0, inc.casualtyDetails || '',
            inc.reporterName || '', inc.reporterPhone || ''
          ]
        );
      }
      const [newRows] = await pool.query('SELECT * FROM incidents ORDER BY timestamp DESC');
      return res.json(newRows.map(mapIncidentRow));
    }
    
    return res.json(rows.map(mapIncidentRow));
  } catch (error) {
    console.error('Error fetching incidents:', error);
    return res.status(500).json({ error: error.message });
  }
};

export const createIncident = async (req, res) => {
  try {
    const { 
      id, title, type, severity, timestamp, commune, quartier, avenue, houseNumber,
      latitude, longitude, status, casualties, casualtyCount, casualtyDetails,
      reporterName, reporterPhone 
    } = req.body;
    
    if (!title || !type || !commune) {
      return res.status(400).json({ error: 'Title, Type and Commune are required.' });
    }

    const sqlDate = new Date(timestamp || Date.now()).toISOString().slice(0, 19).replace('T', ' ');
    
    await pool.query(
      `INSERT INTO incidents (
        id, title, type, severity, timestamp, commune, quartier, avenue, house_number, 
        latitude, longitude, status, casualties, casualty_count, casualty_details, 
        reporter_name, reporter_phone
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, title, type, severity, sqlDate, commune, quartier || null, avenue || null, houseNumber || null,
        latitude, longitude, status || 'Awaiting Dispatch', casualties ? 1 : 0, casualtyCount || 0, casualtyDetails || null,
        reporterName || null, reporterPhone || null
      ]
    );

    return res.status(201).json({ message: 'Incident reported successfully.', incident: req.body });
  } catch (error) {
    console.error('Error reporting incident:', error);
    return res.status(500).json({ error: error.message });
  }
};

// Helper mapper to transform database snake_case columns to camelCase for the react frontend
const mapIncidentRow = (row) => ({
  id: row.id,
  title: row.title,
  type: row.type,
  severity: row.severity,
  timestamp: new Date(row.timestamp).toISOString(),
  time: getRelativeTimeString(row.timestamp), // Compute dynamic friendly time string
  commune: row.commune,
  quartier: row.quartier || undefined,
  avenue: row.avenue || undefined,
  houseNumber: row.house_number || undefined,
  latitude: parseFloat(row.latitude),
  longitude: parseFloat(row.longitude),
  status: row.status,
  casualties: !!row.casualties,
  casualtyCount: row.casualty_count,
  casualtyDetails: row.casualty_details || undefined,
  reporterName: row.reporter_name || undefined,
  reporterPhone: row.reporter_phone || undefined
});

// Helper to compute relative time string dynamically
function getRelativeTimeString(dateVal) {
  const diffMs = Date.now() - new Date(dateVal).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} days ago`;
}
