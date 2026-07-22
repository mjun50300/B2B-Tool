const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const LEADS_FILE = path.join(__dirname, 'leads.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper to read leads
function readLeads() {
  try {
    if (!fs.existsSync(LEADS_FILE)) {
      return [];
    }
    const data = fs.readFileSync(LEADS_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error('Error reading leads:', error);
    return [];
  }
}

// Helper to write leads
function writeLeads(leads) {
  try {
    fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing leads:', error);
    return false;
  }
}

// REST Endpoints
app.get('/api/leads', (req, res) => {
  const leads = readLeads();
  res.json(leads);
});

app.post('/api/leads', (req, res) => {
  const leads = readLeads();
  const newLead = {
    id: Date.now().toString(),
    company: req.body.company || 'Unknown Company',
    industry: req.body.industry || 'Unknown',
    location: req.body.location || 'Unknown',
    size: parseInt(req.body.size) || 100,
    contactName: req.body.contactName || 'N/A',
    contactTitle: req.body.contactTitle || 'N/A',
    email: req.body.email || '',
    phone: req.body.phone || '',
    status: req.body.status || 'Lead Detected',
    notes: req.body.notes || '',
    wellnessFitRating: req.body.wellnessFitRating || 'Medium',
    createdAt: new Date().toISOString()
  };
  leads.push(newLead);
  writeLeads(leads);
  res.status(201).json(newLead);
});

// Bulk add leads
app.post('/api/leads/bulk', (req, res) => {
  const leads = readLeads();
  const incoming = Array.isArray(req.body) ? req.body : [];
  const added = [];

  incoming.forEach(item => {
    const newLead = {
      id: (Date.now() + Math.floor(Math.random() * 100000)).toString(),
      company: item.company || 'Unknown Company',
      industry: item.industry || 'Unknown',
      location: item.location || 'Unknown',
      size: parseInt(item.size) || 100,
      contactName: item.contactName || 'N/A',
      contactTitle: item.contactTitle || 'N/A',
      email: item.email || '',
      phone: item.phone || '',
      status: item.status || 'Lead Detected',
      notes: item.notes || '',
      wellnessFitRating: item.wellnessFitRating || 'Medium',
      createdAt: new Date().toISOString()
    };
    leads.push(newLead);
    added.push(newLead);
  });

  writeLeads(leads);
  res.status(201).json({ count: added.length, leads: added });
});

app.put('/api/leads/:id', (req, res) => {
  const leads = readLeads();
  const index = leads.findIndex(l => l.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Lead not found' });
  }

  const updatedLead = {
    ...leads[index],
    ...req.body,
    id: leads[index].id // Ensure ID does not change
  };

  leads[index] = updatedLead;
  writeLeads(leads);
  res.json(updatedLead);
});

app.delete('/api/leads/:id', (req, res) => {
  const leads = readLeads();
  const filtered = leads.filter(l => l.id !== req.params.id);
  if (leads.length === filtered.length) {
    return res.status(404).json({ error: 'Lead not found' });
  }
  writeLeads(filtered);
  res.json({ success: true, message: 'Lead deleted successfully' });
});

app.listen(PORT, () => {
  console.log(`B2B Lead Capture Platform running on port ${PORT}`);
});
