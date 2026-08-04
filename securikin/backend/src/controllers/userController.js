import pool from '../config/db.js';

const INITIAL_USERS = [
  { id: 'usr-1', name: 'John Doe', email: 'john.doe@securikin.gov', role: 'ADMIN', status: 'ACTIVE', lastActivity: 'Just now', avatarInitials: 'JD' },
  { id: 'usr-2', name: 'Sarah Connor', email: 's.connor@securikin.gov', role: 'RESPONDER', status: 'ACTIVE', lastActivity: '14 mins ago', avatarInitials: 'SC' },
  { id: 'usr-3', name: 'Marcus Bell', email: 'm.bell@securikin.gov', role: 'DISPATCHER', status: 'OFFLINE', lastActivity: '2 hours ago', avatarInitials: 'MB' },
  { id: 'usr-4', name: 'Elena Wright', email: 'e.wright@securikin.gov', role: 'RESPONDER', status: 'ACTIVE', lastActivity: '45 mins ago', avatarInitials: 'EW' },
  { id: 'usr-5', name: 'David Miller', email: 'd.miller@securikin.gov', role: 'ADMIN', status: 'ACTIVE', lastActivity: '1 hour ago', avatarInitials: 'DM' },
  { id: 'usr-6', name: 'Liam Carter', email: 'l.carter@securikin.gov', role: 'DISPATCHER', status: 'ACTIVE', lastActivity: '3 hour ago', avatarInitials: 'LC' },
  { id: 'usr-7', name: 'Sophia Gomez', email: 's.gomez@securikin.gov', role: 'RESPONDER', status: 'ACTIVE', lastActivity: '5 hours ago', avatarInitials: 'SG' },
  { id: 'usr-8', name: 'Jackson Vance', email: 'j.vance@securikin.gov', role: 'RESPONDER', status: 'OFFLINE', lastActivity: '1 day ago', avatarInitials: 'JV' },
  { id: 'usr-9', name: 'Olivia Nkosi', email: 'o.nkosi@securikin.gov', role: 'DISPATCHER', status: 'ACTIVE', lastActivity: '10 mins ago', avatarInitials: 'ON' },
  { id: 'usr-10', name: 'Ethan Hunt', email: 'e.hunt@securikin.gov', role: 'RESPONDER', status: 'ACTIVE', lastActivity: '12 hours ago', avatarInitials: 'EH' },
  { id: 'usr-11', name: 'Chloe Kabele', email: 'c.kabele@securikin.gov', role: 'ADMIN', status: 'OFFLINE', lastActivity: '2 days ago', avatarInitials: 'CK' },
  { id: 'usr-12', name: 'Lucas Mpolo', email: 'l.mpolo@securikin.gov', role: 'RESPONDER', status: 'ACTIVE', lastActivity: 'Just now', avatarInitials: 'LM' }
];

export const getUsers = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users');
    
    // Self-bootstrap database if table is empty
    if (rows.length === 0) {
      console.log('Populating empty users table with initial bootstrap data...');
      for (const u of INITIAL_USERS) {
        await pool.query(
          'INSERT INTO users (id, name, email, role, status, last_activity, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [u.id, u.name, u.email, u.role, u.status, u.lastActivity, u.avatarInitials]
        );
      }
      const [newRows] = await pool.query('SELECT * FROM users');
      return res.json(newRows.map(mapUserRow));
    }
    
    return res.json(rows.map(mapUserRow));
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ error: error.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const { id, name, email, role, status, lastActivity, avatarInitials } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and Email are required.' });
    }
    
    await pool.query(
      'INSERT INTO users (id, name, email, role, status, last_activity, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, email, role, status, lastActivity, avatarInitials]
    );
    
    return res.status(201).json({ message: 'User created successfully.', user: req.body });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({ error: error.message });
  }
};

export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    await pool.query(
      'UPDATE users SET status = ?, last_activity = ? WHERE id = ?',
      [status, 'Just now', id]
    );
    
    return res.json({ message: 'User status updated successfully.' });
  } catch (error) {
    console.error('Error updating user status:', error);
    return res.status(500).json({ error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({ error: error.message });
  }
};

// Helper mapper to transform snake_case columns back to camelCase properties for frontend typescript compatibility
const mapUserRow = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  status: row.status,
  lastActivity: row.last_activity,
  avatarInitials: row.avatar_initials
});
