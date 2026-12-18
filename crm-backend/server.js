const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cycasoft_erp',
  waitForConnections: true,
  connectionLimit: 10
});

function getRole(req) {
  const role = req.header('x-user-role');
  return role === 'Sales Executive' ? 'Sales Executive' : 'Admin';
}

async function logActivity(conn, leadId, activityType, description, oldValue = null, newValue = null, createdBy = null) {
  await conn.query(
    `
    INSERT INTO crm_lead_activities
      (lead_id, activity_type, old_value, new_value, description, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
    `,
    [leadId, activityType, oldValue, newValue, description, createdBy]
  );
}

function buildLeadFilters(query) {
  const where = ['l.is_deleted = 0'];
  const params = [];

  if (query.search && query.search.trim()) {
    const s = `%${query.search.trim()}%`;
    where.push(
      '(l.lead_no LIKE ? OR l.lead_name LIKE ? OR l.company_name LIKE ? OR l.mobile LIKE ? OR l.email LIKE ?)'
    );
    params.push(s, s, s, s, s);
  }
  if (query.fromDate) {
    where.push('DATE(l.created_at) >= ?');
    params.push(query.fromDate);
  }
  if (query.toDate) {
    where.push('DATE(l.created_at) <= ?');
    params.push(query.toDate);
  }
  if (query.sourceId) {
    where.push('l.source_id = ?');
    params.push(Number(query.sourceId));
  }
  if (query.statusId) {
    where.push('l.status_id = ?');
    params.push(Number(query.statusId));
  }
  if (query.priorityId) {
    where.push('l.priority_id = ?');
    params.push(Number(query.priorityId));
  }
  if (query.assignedTo && query.assignedTo.trim()) {
    const raw = query.assignedTo.trim();
    if (/^\d+$/.test(raw)) {
      where.push('l.assigned_to = ?');
      params.push(Number(raw));
    } else {
      where.push('CAST(l.assigned_to AS CHAR) LIKE ?');
      params.push(`%${raw}%`);
    }
  }

  return { whereSql: `WHERE ${where.join(' AND ')}`, params };
}

// Masters
app.get('/api/leads/masters', async (req, res) => {
  try {
    const [sources] = await pool.query(
      'SELECT id, name FROM crm_lead_sources WHERE status = 1 ORDER BY name'
    );
    const [statuses] = await pool.query(
      'SELECT id, name FROM crm_lead_statuses WHERE status = 1 ORDER BY sequence_no, id'
    );
    const [priorities] = await pool.query(
      'SELECT id, name FROM crm_lead_priorities WHERE status = 1 ORDER BY sequence_no, id'
    );
    const [lostReasons] = await pool.query(
      'SELECT id, name FROM crm_lead_lost_reasons WHERE status = 1 ORDER BY name'
    );
    res.json({ sources, statuses, priorities, lostReasons, employees: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard KPI Stats
app.get('/api/leads/stats', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS totalLeads,
        SUM(CASE WHEN s.name = 'New' THEN 1 ELSE 0 END) AS newCount,
        SUM(CASE WHEN s.name = 'Contacted' THEN 1 ELSE 0 END) AS contactedCount,
        SUM(CASE WHEN s.name = 'Qualified' THEN 1 ELSE 0 END) AS qualifiedCount,
        SUM(CASE WHEN s.name = 'Proposal Sent' THEN 1 ELSE 0 END) AS proposalSentCount,
        SUM(CASE WHEN s.name = 'Negotiation' THEN 1 ELSE 0 END) AS negotiationCount,
        SUM(CASE WHEN s.name = 'Converted' THEN 1 ELSE 0 END) AS convertedCount,
        SUM(CASE WHEN s.name = 'Lost' THEN 1 ELSE 0 END) AS lostCount
      FROM crm_leads l
      LEFT JOIN crm_lead_statuses s ON s.id = l.status_id
      WHERE l.is_deleted = 0
    `);
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CSV Export (must stay BEFORE /api/leads/:id)
app.get('/api/leads/export', async (req, res) => {
  try {
    const { whereSql, params } = buildLeadFilters(req.query);
    const [rows] = await pool.query(
      `
      SELECT
        l.lead_no, l.lead_name, l.company_name, l.mobile, l.email,
        src.name AS source_name, l.assigned_to,
        p.name AS priority_name, st.name AS status_name,
        lr.name AS lost_reason, l.created_at
      FROM crm_leads l
      LEFT JOIN crm_lead_sources src ON src.id = l.source_id
      LEFT JOIN crm_lead_priorities p ON p.id = l.priority_id
      LEFT JOIN crm_lead_statuses st ON st.id = l.status_id
      LEFT JOIN crm_lead_lost_reasons lr ON lr.id = l.lost_reason_id
      ${whereSql}
      ORDER BY l.id DESC
      `,
      params
    );

    const headers = [
      'Lead No', 'Lead Name', 'Company', 'Mobile', 'Email',
      'Source', 'Assigned To ID', 'Priority', 'Status', 'Lost Reason', 'Created At'
    ];
    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) =>
        [
          r.lead_no, r.lead_name, r.company_name, r.mobile, r.email,
          r.source_name, r.assigned_to, r.priority_name, r.status_name,
          r.lost_reason, r.created_at
        ]
          .map(escapeCsv)
          .join(',')
      )
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="crm_leads.csv"');
    res.send(lines.join('\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List Leads
app.get('/api/leads', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 10)));
    const offset = (page - 1) * limit;

    const sortMap = {
      id: 'l.id',
      lead_no: 'l.lead_no',
      lead_name: 'l.lead_name',
      created_at: 'l.created_at'
    };
    const sortCol = sortMap[req.query.sortBy] || 'l.id';
    const sortOrder = String(req.query.sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { whereSql, params } = buildLeadFilters(req.query);

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM crm_leads l ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `
      SELECT
        l.*,
        src.name AS source_name,
        st.name AS status_name,
        p.name AS priority_name,
        (
          SELECT MAX(f.next_followup_date)
          FROM crm_lead_followups f
          WHERE f.lead_id = l.id
        ) AS next_followup_date
      FROM crm_leads l
      LEFT JOIN crm_lead_sources src ON src.id = l.source_id
      LEFT JOIN crm_lead_statuses st ON st.id = l.status_id
      LEFT JOIN crm_lead_priorities p ON p.id = l.priority_id
      ${whereSql}
      ORDER BY ${sortCol} ${sortOrder}
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    res.json({ data: rows, total: countRows[0]?.total || 0, page, limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Single Lead Details + Follow-ups + Activities
app.get('/api/leads/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `
      SELECT l.*, src.name AS source_name, st.name AS status_name, p.name AS priority_name
      FROM crm_leads l
      LEFT JOIN crm_lead_sources src ON src.id = l.source_id
      LEFT JOIN crm_lead_statuses st ON st.id = l.status_id
      LEFT JOIN crm_lead_priorities p ON p.id = l.priority_id
      WHERE l.id = ? AND l.is_deleted = 0
      `,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found' });

    const [followups] = await pool.query(
      'SELECT * FROM crm_lead_followups WHERE lead_id = ? ORDER BY id DESC',
      [id]
    );
    const [activities] = await pool.query(
      'SELECT * FROM crm_lead_activities WHERE lead_id = ? ORDER BY id DESC',
      [id]
    );

    res.json({ lead: rows[0], followups, activities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Lead
app.post('/api/leads', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      lead_name, company_name, mobile, email,
      source_id, status_id, priority_id, assigned_to,
      expected_value, remarks, lost_reason_id, lost_reason_text, created_by
    } = req.body;

    if (!lead_name || !mobile || !status_id || !priority_id) {
      return res.status(400).json({ error: 'lead_name, mobile, status_id, priority_id are required' });
    }

    await conn.beginTransaction();

    const year = new Date().getFullYear();
    const [last] = await conn.query('SELECT id FROM crm_leads ORDER BY id DESC LIMIT 1');
    const nextNum = String((last[0]?.id || 0) + 1).padStart(4, '0');
    const leadNo = `LD-${year}-${nextNum}`;

    const [result] = await conn.query(
      `
      INSERT INTO crm_leads (
        lead_no, lead_name, company_name, mobile, email,
        source_id, status_id, priority_id, assigned_to,
        expected_value, remarks, lost_reason_id, lost_reason_text, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        leadNo, lead_name.trim(), company_name || null, mobile.trim(), email || null,
        source_id || null, status_id, priority_id, assigned_to || null,
        Number(expected_value || 0), remarks || null, lost_reason_id || null,
        lost_reason_text || null, created_by || null
      ]
    );

    await logActivity(conn, result.insertId, 'Lead Created', `Lead ${leadNo} created`, null, leadNo, created_by || null);
    if (assigned_to) {
      await logActivity(conn, result.insertId, 'Lead Assigned', `Assigned to user ID ${assigned_to}`, null, String(assigned_to), created_by || null);
    }

    await conn.commit();
    res.status(201).json({ id: result.insertId, lead_no: leadNo });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Update Lead
app.put('/api/leads/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const [existingRows] = await conn.query(
      'SELECT * FROM crm_leads WHERE id = ? AND is_deleted = 0',
      [id]
    );
    if (!existingRows.length) return res.status(404).json({ error: 'Lead not found' });
    const oldLead = existingRows[0];

    const {
      lead_name, company_name, mobile, email,
      source_id, status_id, priority_id, assigned_to,
      expected_value, remarks, lost_reason_id, lost_reason_text, converted_by
    } = req.body;

    const [statusRows] = await conn.query('SELECT name FROM crm_lead_statuses WHERE id = ?', [status_id]);
    const statusName = statusRows[0]?.name || '';

    if (statusName === 'Lost' && !lost_reason_id && !lost_reason_text) {
      return res.status(400).json({ error: 'Lost reason is required when marking lead as Lost' });
    }

    await conn.beginTransaction();

    let convertedDate = oldLead.converted_date;
    let convertedBy = oldLead.converted_by;
    if (statusName === 'Converted' && !convertedDate) {
      convertedDate = new Date();
      convertedBy = converted_by || oldLead.assigned_to || null;
    }

    await conn.query(
      `
      UPDATE crm_leads SET
        lead_name = ?, company_name = ?, mobile = ?, email = ?,
        source_id = ?, status_id = ?, priority_id = ?, assigned_to = ?,
        expected_value = ?, remarks = ?, lost_reason_id = ?, lost_reason_text = ?,
        converted_date = ?, converted_by = ?
      WHERE id = ?
      `,
      [
        lead_name ?? oldLead.lead_name,
        company_name ?? oldLead.company_name,
        mobile ?? oldLead.mobile,
        email ?? oldLead.email,
        source_id ?? oldLead.source_id,
        status_id ?? oldLead.status_id,
        priority_id ?? oldLead.priority_id,
        assigned_to !== undefined ? assigned_to : oldLead.assigned_to,
        expected_value ?? oldLead.expected_value,
        remarks ?? oldLead.remarks,
        lost_reason_id ?? oldLead.lost_reason_id,
        lost_reason_text ?? oldLead.lost_reason_text,
        convertedDate,
        convertedBy,
        id
      ]
    );

    await logActivity(conn, id, 'Lead Updated', `Lead ${oldLead.lead_no} updated`);

    if (Number(oldLead.status_id) !== Number(status_id)) {
      await logActivity(conn, id, 'Status Changed', `Status changed to ${statusName}`, String(oldLead.status_id), String(status_id));
      if (statusName === 'Converted') {
        await logActivity(conn, id, 'Lead Converted', `Lead ${oldLead.lead_no} marked Converted`);
      }
      if (statusName === 'Lost') {
        await logActivity(conn, id, 'Lead Lost', lost_reason_text || `Lost reason ID ${lost_reason_id}`);
      }
    }
    if (Number(oldLead.priority_id) !== Number(priority_id)) {
      await logActivity(conn, id, 'Priority Changed', `Priority changed`, String(oldLead.priority_id), String(priority_id));
    }
    if (String(oldLead.assigned_to || '') !== String(assigned_to || '')) {
      await logActivity(conn, id, 'Lead Assigned', `Assigned to ${assigned_to || 'None'}`, String(oldLead.assigned_to || ''), String(assigned_to || ''));
    }

    await conn.commit();
    res.json({ message: 'Lead updated' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Add Follow-up
app.post('/api/leads/:id/followups', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const leadId = Number(req.params.id);
    const { followup_type, followup_date, followup_time, next_followup_date, next_followup_time, remarks, created_by } = req.body;
    if (!followup_type || !followup_date) {
      return res.status(400).json({ error: 'followup_type and followup_date are required' });
    }

    await conn.beginTransaction();
    const [result] = await conn.query(
      `
      INSERT INTO crm_lead_followups
        (lead_id, followup_type, followup_date, followup_time, next_followup_date, next_followup_time, remarks, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        leadId, followup_type, followup_date, followup_time || null,
        next_followup_date || null, next_followup_time || null, remarks || null, created_by || null
      ]
    );
    await logActivity(conn, leadId, 'Follow-up Added', `${followup_type} follow-up added`, null, followup_type, created_by || null);
    await conn.commit();
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Soft Delete (Admin only)
app.delete('/api/leads/:id', async (req, res) => {
  const role = getRole(req);
  if (role !== 'Admin') {
    return res.status(403).json({ error: 'Only Admin can delete leads' });
  }

  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    await conn.beginTransaction();
    const [result] = await conn.query(
      'UPDATE crm_leads SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
      [id]
    );
    if (!result.affectedRows) {
      await conn.rollback();
      return res.status(404).json({ error: 'Lead not found' });
    }
    await logActivity(conn, id, 'Lead Updated', 'Lead soft-deleted by Admin');
    await conn.commit();
    res.json({ message: 'Lead soft deleted' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  console.log(`CRM API running on http://localhost:${port}`);
});