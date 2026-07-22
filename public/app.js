// State storage
let leads = [];
let matchedProspects = [];

// API Base URL (Relative path since we serve public on same port)
const API_URL = '';

// On DOM Loaded, fetch leads and perform initial setup
window.addEventListener('DOMContentLoaded', () => {
    switchTab('crm');
    fetchLeads();

    // Set up form submission handler
    const leadForm = document.getElementById('lead-form');
    if (leadForm) {
        leadForm.addEventListener('submit', handleLeadFormSubmit);
    }

    // Run initial calculations for ROI
    calculateROI();

    console.log('PulseFlow B2B CRM Initialized!');
});

// Switch Tab logic
function switchTab(tabId) {
    const tabs = ['crm', 'prospector', 'emails', 'scripts', 'calculator', 'deck'];

    tabs.forEach(tab => {
        const content = document.getElementById(`view-${tab}`);
        const navBtn = document.getElementById(`nav-${tab}`);

        if (content) {
            if (tab === tabId) {
                content.classList.remove('hidden');
                content.classList.add('block');
            } else {
                content.classList.remove('block');
                content.classList.add('hidden');
            }
        }

        if (navBtn) {
            if (tab === tabId) {
                navBtn.className = "tab-btn w-full flex items-center px-3 py-3 rounded-lg text-sm font-medium transition-all bg-brand-600 text-white shadow-md shadow-brand-700/20";
            } else {
                navBtn.className = "tab-btn w-full flex items-center px-3 py-3 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition-all";
            }
        }
    });

    // Update breadcrumbs
    const breadcrumbCategory = document.getElementById('breadcrumb-category');
    const breadcrumbTitle = document.getElementById('breadcrumb-title');

    if (breadcrumbCategory && breadcrumbTitle) {
        if (tabId === 'crm') {
            breadcrumbCategory.innerText = 'Dashboard';
            breadcrumbTitle.innerText = 'CRM Lead Manager';
            fetchLeads(); // Refetch on navigating back to CRM
        } else if (tabId === 'prospector') {
            breadcrumbCategory.innerText = 'Lead Prospecting';
            breadcrumbTitle.innerText = 'Mock AI Prospect Finder';
        } else if (tabId === 'emails') {
            breadcrumbCategory.innerText = 'Outreach & Sales';
            breadcrumbTitle.innerText = 'B2B Email Sequencer';
            populateLeadDropdowns();
        } else if (tabId === 'scripts') {
            breadcrumbCategory.innerText = 'Outreach & Sales';
            breadcrumbTitle.innerText = 'Cold Call Scripts';
            populateLeadDropdowns();
        } else if (tabId === 'calculator') {
            breadcrumbCategory.innerText = 'Enablement & Pitch';
            breadcrumbTitle.innerText = 'Wellness ROI Calculator';
        } else if (tabId === 'deck') {
            breadcrumbCategory.innerText = 'Enablement & Pitch';
            breadcrumbTitle.innerText = 'Program Pitch Deck';
        }
    }
}

// ----------------------------------------------------
// SECTION 3: CRM CORE CRUD OPERATIONS & STATS
// ----------------------------------------------------

async function fetchLeads() {
    try {
        const response = await fetch(`${API_URL}/api/leads`);
        if (!response.ok) throw new Error('Failed to fetch leads');
        leads = await response.json();

        // Render stats & list
        calculateStats();
        renderCRMLeads();
        populateLeadDropdowns();
    } catch (err) {
        console.error('Error fetching leads from B2B CRM:', err);
    }
}

function calculateStats() {
    const total = leads.length;
    const emailed = leads.filter(l => l.status === 'Emailed').length;
    const called = leads.filter(l => l.status === 'Called').length;
    const meetings = leads.filter(l => l.status === 'Meeting Booked' || l.status === 'Proposal Sent' || l.status === 'Closed Won').length;
    const conversionRate = total > 0 ? Math.round((meetings / total) * 100) : 0;

    document.getElementById('stat-total').innerText = total;
    document.getElementById('stat-emailed').innerText = emailed;
    document.getElementById('stat-called').innerText = called;
    document.getElementById('stat-meetings').innerText = meetings;
    document.getElementById('stat-conversion').innerText = `${conversionRate}%`;
}

function renderCRMLeads() {
    const tableBody = document.getElementById('crm-table-body');
    const emptyState = document.getElementById('crm-empty-state');
    const searchQuery = document.getElementById('crm-search').value.toLowerCase().trim();
    const filterStatus = document.getElementById('crm-filter-status').value;

    if (!tableBody) return;

    // Filter leads
    const filteredLeads = leads.filter(lead => {
        const matchesSearch =
            lead.company.toLowerCase().includes(searchQuery) ||
            lead.contactName.toLowerCase().includes(searchQuery) ||
            lead.industry.toLowerCase().includes(searchQuery) ||
            lead.location.toLowerCase().includes(searchQuery);

        const matchesStatus = filterStatus === 'All' || lead.status === filterStatus;

        return matchesSearch && matchesStatus;
    });

    if (filteredLeads.length === 0) {
        tableBody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    tableBody.innerHTML = filteredLeads.map(lead => {
        // Class mapping for status pills
        let statusClass = 'bg-slate-100 text-slate-700 border-slate-300';
        if (lead.status === 'Contacted') statusClass = 'bg-blue-50 text-blue-700 border-blue-200';
        else if (lead.status === 'Emailed') statusClass = 'bg-sky-50 text-sky-700 border-sky-200';
        else if (lead.status === 'Called') statusClass = 'bg-teal-50 text-teal-700 border-teal-200';
        else if (lead.status === 'Meeting Booked') statusClass = 'bg-purple-50 text-purple-700 border-purple-200';
        else if (lead.status === 'Proposal Sent') statusClass = 'bg-amber-50 text-amber-700 border-amber-200';
        else if (lead.status === 'Closed Won') statusClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';

        // Class mapping for fit ratings
        let fitClass = 'bg-slate-100 text-slate-700';
        if (lead.wellnessFitRating === 'Excellent') fitClass = 'bg-emerald-100 text-emerald-800 font-extrabold';
        else if (lead.wellnessFitRating === 'High') fitClass = 'bg-teal-100 text-teal-800 font-bold';
        else if (lead.wellnessFitRating === 'Medium') fitClass = 'bg-amber-100 text-amber-800';
        else if (lead.wellnessFitRating === 'Low') fitClass = 'bg-rose-100 text-rose-800';

        return `
            <tr class="hover:bg-slate-50 transition-colors">
                <td class="p-4">
                    <div class="font-bold text-slate-900">${lead.company}</div>
                    <div class="text-[10px] text-slate-500 flex items-center mt-0.5">
                        <i class="fa-solid fa-location-dot mr-1"></i> ${lead.location}
                        <span class="mx-1.5">•</span>
                        <i class="fa-solid fa-industry mr-1"></i> ${lead.industry}
                        <span class="mx-1.5">•</span>
                        <i class="fa-solid fa-users mr-1"></i> ${lead.size} FTEs
                    </div>
                </td>
                <td class="p-4">
                    <div class="font-semibold text-slate-700">${lead.contactName}</div>
                    <div class="text-[10px] text-slate-500">${lead.contactTitle}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">${lead.email || 'No email'}</div>
                </td>
                <td class="p-4">
                    <span class="px-2 py-0.5 rounded text-[10px] uppercase font-semibold ${fitClass}">
                        ${lead.wellnessFitRating}
                    </span>
                </td>
                <td class="p-4">
                    <select onchange="updateLeadStatus('${lead.id}', this.value)" class="text-[11px] font-bold py-1 px-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-500 ${statusClass}">
                        <option value="Lead Detected" ${lead.status === 'Lead Detected' ? 'selected' : ''}>Lead Detected</option>
                        <option value="Contacted" ${lead.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                        <option value="Emailed" ${lead.status === 'Emailed' ? 'selected' : ''}>Emailed</option>
                        <option value="Called" ${lead.status === 'Called' ? 'selected' : ''}>Called</option>
                        <option value="Meeting Booked" ${lead.status === 'Meeting Booked' ? 'selected' : ''}>Meeting Booked</option>
                        <option value="Proposal Sent" ${lead.status === 'Proposal Sent' ? 'selected' : ''}>Proposal Sent</option>
                        <option value="Closed Won" ${lead.status === 'Closed Won' ? 'selected' : ''}>Closed Won</option>
                    </select>
                </td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center space-x-1">
                        <button onclick="quickActionPitch('${lead.id}', 'emails')" title="Write B2B Pitch Email" class="p-1.5 bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-700 rounded transition-all">
                            <i class="fa-solid fa-envelope"></i>
                        </button>
                        <button onclick="quickActionPitch('${lead.id}', 'scripts')" title="View Cold Calling Script" class="p-1.5 bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-700 rounded transition-all">
                            <i class="fa-solid fa-phone"></i>
                        </button>
                    </div>
                </td>
                <td class="p-4 text-right">
                    <button onclick="deleteLead('${lead.id}')" class="text-slate-400 hover:text-rose-600 transition-all text-xs">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function handleLeadFormSubmit(event) {
    event.preventDefault();

    const company = document.getElementById('form-company').value.trim();
    const industry = document.getElementById('form-industry').value;
    const size = parseInt(document.getElementById('form-size').value) || 100;
    const location = document.getElementById('form-location').value.trim() || 'Chicago, IL';
    const contactName = document.getElementById('form-contactName').value.trim();
    const contactTitle = document.getElementById('form-contactTitle').value.trim();
    const email = document.getElementById('form-email').value.trim();
    const phone = document.getElementById('form-phone').value.trim();
    const notes = document.getElementById('form-notes').value.trim();
    const status = document.getElementById('form-status').value;

    // Auto-calculate Wellness Fit Rating if size-based heuristic applies
    let wellnessFitRating = document.getElementById('form-fit').value;
    if (!wellnessFitRating) {
        if (size >= 2500) wellnessFitRating = 'Excellent';
        else if (size >= 1000) wellnessFitRating = 'High';
        else if (size >= 150) wellnessFitRating = 'Medium';
        else wellnessFitRating = 'Low';
    }

    const payload = {
        company, industry, size, location, contactName, contactTitle, email, phone, notes, status, wellnessFitRating
    };

    try {
        const response = await fetch(`${API_URL}/api/leads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed to create lead');

        // Reset and refresh
        document.getElementById('lead-form').reset();
        await fetchLeads();
    } catch (err) {
        console.error('Error creating manual corporate lead:', err);
    }
}

async function updateLeadStatus(id, newStatus) {
    try {
        const response = await fetch(`${API_URL}/api/leads/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if (!response.ok) throw new Error('Failed to update status');
        await fetchLeads();
    } catch (err) {
        console.error('Error updating lead status:', err);
    }
}

async function deleteLead(id) {
    if (!confirm('Are you sure you want to remove this lead from your CRM?')) return;
    try {
        const response = await fetch(`${API_URL}/api/leads/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete lead');
        await fetchLeads();
    } catch (err) {
        console.error('Error deleting lead:', err);
    }
}

function quickActionPitch(leadId, targetTab) {
    // Navigate to the respective email or script tab and pre-select this lead
    switchTab(targetTab);

    const selectElem = document.getElementById(targetTab === 'emails' ? 'email-lead-select' : 'script-lead-select');
    if (selectElem) {
        selectElem.value = leadId;
        // Trigger matching change update routines
        if (targetTab === 'emails') {
            updateDynamicEmail();
        } else {
            updateScriptPlaceholders();
        }
    }
}

function exportCRMToCSV() {
    if (leads.length === 0) {
        alert('There are no leads in the CRM to export.');
        return;
    }

    const headers = ['Company', 'Industry', 'Size', 'Location', 'Contact Name', 'Contact Title', 'Email', 'Phone', 'Status', 'Wellness Fit Rating', 'Notes'];
    const rows = leads.map(l => [
        `"${l.company.replace(/"/g, '""')}"`,
        `"${l.industry.replace(/"/g, '""')}"`,
        l.size,
        `"${l.location.replace(/"/g, '""')}"`,
        `"${l.contactName.replace(/"/g, '""')}"`,
        `"${l.contactTitle.replace(/"/g, '""')}"`,
        `"${(l.email || '').replace(/"/g, '""')}"`,
        `"${(l.phone || '').replace(/"/g, '""')}"`,
        `"${l.status.replace(/"/g, '""')}"`,
        `"${l.wellnessFitRating.replace(/"/g, '""')}"`,
        `"${(l.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
        + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `PulseFlow_B2B_Leads_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ----------------------------------------------------
// SECTION 4: MOCK AI PROSPECT INTELLIGENCE DATABASE
// ----------------------------------------------------

const MOCK_COMPANIES = [
    {
        company: "Vektor CyberSec",
        industry: "Tech",
        location: "San Francisco, CA",
        size: 1450,
        contactName: "Marcus Thorne",
        contactTitle: "VP of People Operations",
        email: "m.thorne@vektorcyber.io",
        phone: "415-555-0129",
        notes: "High engineering pressure, 14-hour work days reported. Prime candidate for mindfulness/somatic stress coaching to reduce burnout.",
        wellnessFitRating: "High"
    },
    {
        company: "Zenith Softworks",
        industry: "Tech",
        location: "Austin, TX",
        size: 3200,
        contactName: "Evelyn Vance",
        contactTitle: "Chief Human Resources Officer",
        email: "evelyn.vance@zenithsoft.com",
        phone: "512-555-8930",
        notes: "Rapidly scaling development teams. Facing high developer turnover. Needs interactive Team Fitness Challenges to build morale.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "Invenio AI Research",
        industry: "Tech",
        location: "Seattle, WA",
        size: 850,
        contactName: "Rajesh Koothra",
        contactTitle: "Director of Employee Experience",
        email: "r.koothra@invenio.ai",
        phone: "206-555-4491",
        notes: "Remote-first workforce. Reporting high isolation indices and low engagement. Perfect for virtual mindfulness sessions.",
        wellnessFitRating: "Medium"
    },
    {
        company: "CloudScale Networks",
        industry: "Tech",
        location: "Boston, MA",
        size: 5100,
        contactName: "Gillian Jacobs",
        contactTitle: "VP of Benefits & Well-being",
        email: "gillian.j@cloudscale.net",
        phone: "617-555-7720",
        notes: "Enterprise cloud provider. Facing increased medical insurance premium claims. Prefers preventative biometrics/screenings.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "Apex WallStreet Advisors",
        industry: "Finance",
        location: "New York, NY",
        size: 4200,
        contactName: "Hamilton Sterling",
        contactTitle: "Global Head of Human Capital",
        email: "h.sterling@apexwallst.com",
        phone: "212-555-3311",
        notes: "Wall Street high tension trading. Intense desk fatigue and posture complaints. Immediate fit for ergonomics audits and stretching.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "Sovereign Trust Bank",
        industry: "Finance",
        location: "Chicago, IL",
        size: 6800,
        contactName: "Beatrice DuPont",
        contactTitle: "Director of HR & Compensation",
        email: "b.dupont@sovereigntrust.com",
        phone: "312-555-9011",
        notes: "Legacy banking institution looking to modernize health benefits. High absenteeism rates in administrative hubs.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "Global Clearing Corp",
        industry: "Finance",
        location: "Charlotte, NC",
        size: 980,
        contactName: "Arthur Pendelton",
        contactTitle: "VP of Compensation & Benefits",
        email: "a.pendelton@globalclear.org",
        phone: "704-555-1256",
        notes: "Mid-scale transaction clearing house. Employees sitting 10+ hours a day. Highly interested in ergonomics audits.",
        wellnessFitRating: "Medium"
    },
    {
        company: "Aegis Hospital Systems",
        industry: "Healthcare",
        location: "Boston, MA",
        size: 8900,
        contactName: "Dr. Clara Barton",
        contactTitle: "Chief People & Nursing Officer",
        email: "c.barton@aegishealthcare.org",
        phone: "617-555-0012",
        notes: "Severe clinical nurse burnout. Low retention. Crucial demand for mental decompression sessions & on-site quiet rooms.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "BioPharma Lab Innovations",
        industry: "Healthcare",
        location: "San Diego, CA",
        size: 1100,
        contactName: "Nicholas Tesla",
        contactTitle: "VP of HR & Facilities",
        email: "n.tesla@biopharmalab.com",
        phone: "858-555-3039",
        notes: "Biotech researchers facing repetitive pipetting strain. Needs customized ergonomics audits and stretching clinics.",
        wellnessFitRating: "High"
    },
    {
        company: "TheraCare Health Network",
        industry: "Healthcare",
        location: "Denver, CO",
        size: 2400,
        contactName: "Miriam Hopkins",
        contactTitle: "Director of Well-being Benefits",
        email: "m.hopkins@theracare.net",
        phone: "303-555-6670",
        notes: "Large clinical system looking to lower preventative care premiums. Ideal fit for biometrics and health screenings.",
        wellnessFitRating: "High"
    },
    {
        company: "TrendWeave Apparel",
        industry: "Retail",
        location: "Los Angeles, CA",
        size: 1350,
        contactName: "Gigi Hadid",
        contactTitle: "VP of Talent & HR",
        email: "gigi.hadid@trendweave.com",
        phone: "310-555-0992",
        notes: "Fashion design and distribution headquarters. Needs physical team challenge engagement models to connect siloed staff.",
        wellnessFitRating: "High"
    },
    {
        company: "OmniCart Express",
        industry: "Retail",
        location: "Seattle, WA",
        size: 7800,
        contactName: "Jeffery Preston",
        contactTitle: "Director of Employee Compensation",
        email: "j.preston@omnicart.com",
        phone: "206-555-2018",
        notes: "E-commerce powerhouse. Huge warehousing and logistics staff. Looking for postural ergonomics audits to curb worker comp claims.",
        wellnessFitRating: "Excellent"
    },
    {
        company: "PrimeMart Global",
        industry: "Retail",
        location: "Dallas, TX",
        size: 12500,
        contactName: "Wanda Walton",
        contactTitle: "Global Benefits VP",
        email: "w.walton@primemart.com",
        phone: "214-555-4920",
        notes: "Retail giant. Facing escalating healthcare insurance costs and high turnover. Seeking comprehensive wellness offerings.",
        wellnessFitRating: "Excellent"
    }
];

function triggerMockSearch() {
    const industry = document.getElementById('search-industry').value;
    const size = document.getElementById('search-size').value;
    const location = document.getElementById('search-location').value.toLowerCase().trim();

    const resultsContainer = document.getElementById('results-container');
    const resultsCount = document.getElementById('results-count');
    const addAllBtn = document.getElementById('add-all-btn');

    if (!resultsContainer) return;

    // Filter MOCK_COMPANIES
    matchedProspects = MOCK_COMPANIES.filter(comp => {
        const matchesIndustry = industry === 'All' || comp.industry === industry;

        let matchesSize = true;
        if (size === 'Mega') matchesSize = comp.size >= 5000;
        else if (size === 'Large') matchesSize = comp.size >= 1000 && comp.size < 5000;
        else if (size === 'Mid') matchesSize = comp.size < 1000;

        const matchesLocation = location === '' || comp.location.toLowerCase().includes(location);

        return matchesIndustry && matchesSize && matchesLocation;
    });

    if (matchedProspects.length === 0) {
        resultsContainer.innerHTML = `
            <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center h-full space-y-3">
                <i class="fa-solid fa-face-frown text-4xl text-slate-300"></i>
                <h5 class="font-bold text-slate-600">No Prospects Matched</h5>
                <p class="text-xs text-slate-400 max-w-sm">No simulated corporate HR profiles matched your exact search criteria. Broaden your location input or select 'All Sectors' to try again.</p>
            </div>
        `;
        resultsCount.innerText = "No corporate directories matched.";
        addAllBtn.classList.add('hidden');
        return;
    }

    resultsCount.innerText = `Matched ${matchedProspects.length} B2B Corporate HR Targets.`;
    addAllBtn.classList.remove('hidden');

    resultsContainer.innerHTML = `
        <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            ${matchedProspects.map((comp, idx) => {
                // Style fit ratings
                let fitClass = 'bg-slate-100 text-slate-700';
                if (comp.wellnessFitRating === 'Excellent') fitClass = 'bg-emerald-100 text-emerald-800';
                else if (comp.wellnessFitRating === 'High') fitClass = 'bg-teal-100 text-teal-800';
                else if (comp.wellnessFitRating === 'Medium') fitClass = 'bg-amber-100 text-amber-800';

                // Check if already in leads
                const alreadyExists = leads.some(l => l.company.toLowerCase() === comp.company.toLowerCase());
                const btnState = alreadyExists
                    ? `disabled class="bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed font-bold py-1.5 px-3 rounded-lg flex items-center justify-center text-xs w-full"`
                    : `onclick="addProspectToCRM(${idx}, this)" class="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold py-1.5 px-3 rounded-lg flex items-center justify-center text-xs w-full transition-all"`;
                const btnText = alreadyExists
                    ? `<i class="fa-solid fa-check mr-1.5"></i> Added to CRM`
                    : `<i class="fa-solid fa-plus mr-1.5"></i> Import Lead to CRM`;

                return `
                    <div class="border border-slate-200 rounded-xl p-5 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all space-y-3.5 flex flex-col justify-between">
                        <div>
                            <div class="flex items-start justify-between">
                                <div>
                                    <h5 class="font-bold text-slate-900 text-sm flex items-center">
                                        <i class="fa-solid fa-building text-slate-400 mr-2"></i> ${comp.company}
                                    </h5>
                                    <p class="text-[10px] text-slate-500 mt-0.5">
                                        <i class="fa-solid fa-location-dot mr-1"></i> ${comp.location}
                                        <span class="mx-1">•</span>
                                        <i class="fa-solid fa-users mr-1"></i> ${comp.size} FTEs
                                    </p>
                                </div>
                                <span class="px-2 py-0.5 rounded text-[9px] uppercase font-bold ${fitClass}">
                                    ${comp.wellnessFitRating} Fit
                                </span>
                            </div>

                            <div class="p-2.5 bg-slate-100 rounded-lg border border-slate-200 text-[11px] mt-2.5 space-y-1">
                                <div class="font-bold text-slate-700 flex items-center">
                                    <i class="fa-solid fa-id-badge text-indigo-500 mr-1.5"></i> ${comp.contactName}
                                </div>
                                <div class="text-slate-500 font-medium text-[10px]">${comp.contactTitle}</div>
                                <div class="text-slate-400 text-[10px] select-all flex items-center justify-between">
                                    <span>${comp.email}</span>
                                    <span class="text-slate-300">|</span>
                                    <span>${comp.phone}</span>
                                </div>
                            </div>

                            <div class="text-[10px] text-slate-500 bg-amber-50 border border-amber-100 p-2 rounded-md mt-2 flex items-start space-x-1.5">
                                <i class="fa-solid fa-circle-exclamation text-amber-500 mt-0.5"></i>
                                <span><strong>HR Wellness Challenge:</strong> ${comp.notes}</span>
                            </div>
                        </div>

                        <div class="pt-2">
                            <button ${btnState}>${btnText}</button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

async function addProspectToCRM(index, btnElement) {
    if (index < 0 || index >= matchedProspects.length) return;
    const prospect = matchedProspects[index];

    const payload = {
        company: prospect.company,
        industry: prospect.industry,
        size: prospect.size,
        location: prospect.location,
        contactName: prospect.contactName,
        contactTitle: prospect.contactTitle,
        email: prospect.email,
        phone: prospect.phone,
        notes: prospect.notes,
        status: 'Lead Detected',
        wellnessFitRating: prospect.wellnessFitRating
    };

    try {
        const response = await fetch(`${API_URL}/api/leads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed to import prospect');

        // Disable button visually
        if (btnElement) {
            btnElement.disabled = true;
            btnElement.className = "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed font-bold py-1.5 px-3 rounded-lg flex items-center justify-center text-xs w-full";
            btnElement.innerHTML = `<i class="fa-solid fa-check mr-1.5"></i> Added to CRM`;
        }

        // Fetch leads to update stats
        await fetchLeads();
    } catch (err) {
        console.error('Error importing prospect to CRM:', err);
    }
}

async function bulkAddProspects() {
    if (matchedProspects.length === 0) return;
    if (!confirm(`Are you sure you want to import all ${matchedProspects.length} targets into your Active CRM?`)) return;

    const payload = matchedProspects.map(prospect => ({
        company: prospect.company,
        industry: prospect.industry,
        size: prospect.size,
        location: prospect.location,
        contactName: prospect.contactName,
        contactTitle: prospect.contactTitle,
        email: prospect.email,
        phone: prospect.phone,
        notes: prospect.notes,
        status: 'Lead Detected',
        wellnessFitRating: prospect.wellnessFitRating
    }));

    try {
        const response = await fetch(`${API_URL}/api/leads/bulk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed bulk import');

        // Re-fetch leads
        await fetchLeads();

        // Refresh UI results to show disabled "Added" states
        triggerMockSearch();

        alert(`Successfully imported all ${payload.length} corporate leads into CRM!`);
    } catch (err) {
        console.error('Error in bulk importing leads:', err);
    }
}

// ----------------------------------------------------
// SECTION 5: DYNAMIC B2B PITCH EMAIL DRAFTS & COLD CALL LINK
// ----------------------------------------------------

function populateLeadDropdowns() {
    const emailSelect = document.getElementById('email-lead-select');
    const scriptSelect = document.getElementById('script-lead-select');

    if (!emailSelect || !scriptSelect) return;

    if (leads.length === 0) {
        const emptyOpt = '<option value="">-- No Leads Available. Please capture some first --</option>';
        emailSelect.innerHTML = emptyOpt;
        scriptSelect.innerHTML = emptyOpt;

        const detailsBox = document.getElementById('email-selected-lead-details');
        if (detailsBox) detailsBox.innerHTML = '<span class="text-rose-500 font-bold"><i class="fa-solid fa-triangle-exclamation"></i> CRM is empty. Go back to CRM Dashboard or AI Finder to add targets.</span>';
        return;
    }

    const optionsHTML = leads.map(l => `
        <option value="${l.id}">${l.company} (${l.contactName} - ${l.contactTitle})</option>
    `).join('');

    // Maintain selected values if possible
    const prevEmailVal = emailSelect.value;
    const prevScriptVal = scriptSelect.value;

    emailSelect.innerHTML = optionsHTML;
    scriptSelect.innerHTML = optionsHTML;

    if (prevEmailVal && leads.some(l => l.id === prevEmailVal)) emailSelect.value = prevEmailVal;
    if (prevScriptVal && leads.some(l => l.id === prevScriptVal)) scriptSelect.value = prevScriptVal;

    updateDynamicEmail();
    updateScriptPlaceholders();
}

function updateDynamicEmail() {
    const emailSelect = document.getElementById('email-lead-select');
    const subjectBox = document.getElementById('email-subject-box');
    const bodyBox = document.getElementById('email-body-box');
    const detailsBox = document.getElementById('email-selected-lead-details');

    if (!emailSelect || !subjectBox || !bodyBox) return;

    const leadId = emailSelect.value;
    const selectedLead = leads.find(l => l.id === leadId);

    if (!selectedLead) {
        subjectBox.innerText = 'Select a lead to preview subject line...';
        bodyBox.innerText = 'Select a lead to preview body template...';
        return;
    }

    // Render details box
    if (detailsBox) {
        detailsBox.innerHTML = `
            <div class="grid grid-cols-2 gap-2 text-slate-600">
                <div><strong>Industry:</strong> ${selectedLead.industry}</div>
                <div><strong>Size:</strong> ${selectedLead.size} Employees</div>
                <div><strong>Location:</strong> ${selectedLead.location}</div>
                <div><strong>Fit Rating:</strong> <span class="font-bold text-brand-600">${selectedLead.wellnessFitRating}</span></div>
            </div>
        `;
    }

    // Determine template ID
    const templates = document.getElementsByName('email-template-id');
    let templateId = 'roi';
    for (const t of templates) {
        if (t.checked) {
            templateId = t.value;
            break;
        }
    }

    // Calculate dynamic math metrics to align with the ROI Calculator
    const size = selectedLead.size;
    const avgSalary = 85000;
    const sickDays = 5.2;
    const costPerDay = avgSalary / 260;

    // Total Absenteeism Cost = FTEs * avgSalary/260 * sickDays
    const totalAbsenteeismCost = Math.round(size * costPerDay * sickDays);
    const reclaimedAbsenteeism = Math.round(totalAbsenteeismCost * 0.22);
    const turnoverSavings = Math.round(size * 120); // standard baseline turnover savings
    const annualProgramCost = Math.round(size * 12 * 12); // PEPM
    const netSavings = Math.round((reclaimedAbsenteeism + turnoverSavings) - annualProgramCost);

    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

    const formattedAbsenteeCost = formatter.format(totalAbsenteeismCost);
    const formattedNetSavings = formatter.format(netSavings > 0 ? netSavings : reclaimedAbsenteeism);

    let subject = '';
    let body = '';

    if (templateId === 'roi') {
        subject = `Reducing ${selectedLead.company}'s Corporate Absenteeism Costs by 22%`;
        body = `Dear ${selectedLead.contactName},

I hope this email finds you well.

As the ${selectedLead.contactTitle} at ${selectedLead.company}, I imagine managing rising corporate benefit premiums and employee absenteeism are high on your strategic priority list for this upcoming quarter.

With over ${selectedLead.size} employees, average industry benchmarks suggest that ${selectedLead.company} is losing upwards of ${formattedAbsenteeCost} annually due to preventable employee sick days, workplace ergonomics strain, and clinical burnout.

At PulseFlow, we’ve developed an integrated, medical-grade corporate wellness and ergonomics audit program designed specifically to mitigate this issue. Our proactive department challenges, posture assessments, and live stress mitigation clinics average a 78% staff participation rate and reliably reduce health-related absenteeism by 22% within the first 6 months.

For a company of your scale, this is estimated to reclaim over ${formattedNetSavings} in lost EBITDA this year.

I’d love to schedule a brief, 10-minute web presentation next Tuesday at 10 AM or Wednesday at 2 PM to walk you through a customized B2B wellness ROI dashboard designed specifically for ${selectedLead.company}.

Would either of those slots fit your schedule?

Warm regards,

John Salesperson
PulseFlow Enterprise Advisor
john.salesperson@pulseflow.io
+1 (800) 555-0199`;
    }
    else if (templateId === 'stress') {
        subject = `Supporting Mental Well-being & Musculoskeletal Ergonomics at ${selectedLead.company}`;
        body = `Dear ${selectedLead.contactName},

I am reaching out because I was studying ${selectedLead.company}'s corporate goals and talent-focused culture initiatives.

Supporting a thriving workforce of ${selectedLead.size} employees across the ${selectedLead.industry} sector comes with real challenges, particularly concerning heavy computer desk workloads, cumulative fatigue, and remote-first physical isolation.

PulseFlow partners with HR leaders like yourself to deploy a proactive mental fitness and ergonomics program:
1. Live somatic breathing clinics & mindfulness modules to curb workplace anxiety.
2. Personal digital ergonomics assessments to prevent repetitive desk strain claims.
3. Interactive mental decompression tools built for the hybrid workspace.

We'd love to help ${selectedLead.company} build a highly supportive workspace, boost employee retention by an estimated 14%, and lower long-term absenteeism.

Could we grab exactly 10 minutes next Tuesday or Wednesday morning to review our structured mental health program and outline a quick corporate trial?

Sincerely,

John Salesperson
PulseFlow Enterprise Advisor
john.salesperson@pulseflow.io
+1 (800) 555-0199`;
    }
    else if (templateId === 'challenge') {
        subject = `Launching a Custom Fit-Challenge for ${selectedLead.company}`;
        body = `Hi ${selectedLead.contactName},

Employee engagement is one of the hardest corporate metrics to move, especially in the busy ${selectedLead.industry} vertical.

At PulseFlow, we've developed a department-level corporate step and activity challenge platform that integrates seamlessly with consumer wearables (Apple Watch, Fitbit, Garmin) to get ${selectedLead.company}'s ${selectedLead.size} employees active, healthy, and highly connected.

We configure company-wide leaderboards, weekly fitness achievements, and physical team milestones that boost cross-departmental camaraderie by over 45% while directly curbing healthcare risk claims.

I'd love to show you a quick, 5-minute visual walkthrough of our gamified portal on Tuesday morning. Do you have a few minutes to spare?

Sincerely,

John Salesperson
PulseFlow Enterprise Advisor
john.salesperson@pulseflow.io
+1 (800) 555-0199`;
    }

    subjectBox.innerText = subject;
    bodyBox.innerText = body;
}

function copyEmailToClipboard() {
    const subject = document.getElementById('email-subject-box').innerText;
    const body = document.getElementById('email-body-box').innerText;

    if (subject.includes('Select a lead') || body.includes('Select a lead')) {
        alert('Please select a valid CRM lead first.');
        return;
    }

    const fullText = `Subject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(fullText).then(() => {
        alert('Dynamic email subject and body copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy text:', err);
        // Fallback for environment constraints
        const el = document.createElement('textarea');
        el.value = fullText;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        alert('Email copied to clipboard (fallback success)!');
    });
}

async function simulateSendEmail() {
    const emailSelect = document.getElementById('email-lead-select');
    if (!emailSelect || !emailSelect.value) {
        alert('Please select a valid CRM lead first.');
        return;
    }

    const leadId = emailSelect.value;
    const selectedLead = leads.find(l => l.id === leadId);

    try {
        const response = await fetch(`${API_URL}/api/leads/${leadId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Emailed' })
        });

        if (!response.ok) throw new Error('Failed to update status to Emailed');

        await fetchLeads(); // Refresh data and stats
        alert(`Outreach simulation complete! Standard email was logged to ${selectedLead.company}. Status updated to "Emailed" in CRM.`);
    } catch (err) {
        console.error('Error simulating email outreach:', err);
    }
}

// ----------------------------------------------------
// SECTION 6: COLD CALLING SCRIPTS & INTERACTIVE OBJECTIONS
// ----------------------------------------------------

function updateScriptPlaceholders() {
    const scriptSelect = document.getElementById('script-lead-select');
    if (!scriptSelect) return;

    const leadId = scriptSelect.value;
    const selectedLead = leads.find(l => l.id === leadId);

    const placeholders = document.querySelectorAll('.tab-content span bg-amber-100'); // query placeholders

    // Find and update spans with text content
    const cNameSpans = document.querySelectorAll('span.bg-amber-100');
    cNameSpans.forEach(span => {
        const text = span.innerText;
        if (selectedLead) {
            if (text.includes('{Contact Name}')) span.innerText = selectedLead.contactName;
            else if (text.includes('{Company}')) span.innerText = selectedLead.company;
            else if (text.includes('{Size}')) span.innerText = `${selectedLead.size}`;
        }
    });

    // We can also do a direct template substitution inside the view for robust display
    const viewSection = document.getElementById('view-scripts');
    if (!viewSection || !selectedLead) return;

    // Save initial templates in data-attributes or just do a regex replace on placeholders
    const replacements = {
        '{Contact Name}': selectedLead.contactName,
        '{Company}': selectedLead.company,
        '{Size}': selectedLead.size
    };

    // Replace occurrences dynamically by refreshing the steps
    // Since we want it robust, we can just let users select and we inject specifically
    const steps = viewSection.querySelectorAll('p.text-slate-600');
    steps.forEach(step => {
        let html = step.innerHTML;
        // Strip previous replacement tags if any
        html = html.replace(/<span class="bg-amber-100[^>]*>[^<]*<\/span>/g, (matched) => {
            if (matched.includes('Contact Name')) return '{Contact Name}';
            if (matched.includes('Company')) return '{Company}';
            if (matched.includes('Size')) return '{Size}';
            return matched;
        });

        // Apply new highlighted spans
        html = html.replace(/{Contact Name}/g, `<span class="bg-amber-100 text-amber-800 font-semibold px-1 rounded">${selectedLead.contactName}</span>`);
        html = html.replace(/{Company}/g, `<span class="bg-amber-100 text-amber-800 font-semibold px-1 rounded">${selectedLead.company}</span>`);
        html = html.replace(/{Size}/g, `<span class="bg-amber-100 text-amber-800 font-semibold px-1 rounded">${selectedLead.size}</span>`);

        step.innerHTML = html;
    });
}

function toggleObjection(id) {
    const answer = document.getElementById(`obj-answer-${id}`);
    const icon = document.getElementById(`obj-icon-${id}`);

    if (!answer || !icon) return;

    if (answer.classList.contains('hidden')) {
        answer.classList.remove('hidden');
        icon.className = "fa-solid fa-chevron-up transition-transform";
    } else {
        answer.classList.add('hidden');
        icon.className = "fa-solid fa-chevron-down transition-transform";
    }
}

// ----------------------------------------------------
// SECTION 7: WELLNESS ROI CALCULATOR
// ----------------------------------------------------

function calculateROI() {
    const empCountInput = document.getElementById('calc-emp-count');
    const avgSalaryInput = document.getElementById('calc-avg-salary');
    const absentDaysInput = document.getElementById('calc-absent-days');
    const pepmCostInput = document.getElementById('calc-pepm-cost');

    if (!empCountInput || !avgSalaryInput || !absentDaysInput || !pepmCostInput) return;

    const ftes = parseInt(empCountInput.value) || 0;
    const avgSalary = parseFloat(avgSalaryInput.value) || 0;
    const absentDays = parseFloat(absentDaysInput.value) || 0;
    const pepmCost = parseFloat(pepmCostInput.value) || 0;

    // Formulas
    const workDaysYear = 260;
    const dailySalary = avgSalary / workDaysYear;

    // Total Absenteeism Cost = FTEs * dailySalary * absentDays
    const grossAbsenteeismCost = Math.round(ftes * dailySalary * absentDays);

    // PulseFlow cuts absenteeism by 22%
    const reclaimedAbsenteeism = Math.round(grossAbsenteeismCost * 0.22);

    // Turnover mitigation (retention benefits) - e.g. 1.2% turnover reduction
    // replacing standard recruitment cost of $10,000 per employee
    const turnoverSavings = Math.round(ftes * 0.012 * 10000);

    const grossAnnualBenefits = reclaimedAbsenteeism + turnoverSavings;

    // Annual Program Cost = FTEs * PEPM * 12
    const annualProgramCost = Math.round(ftes * pepmCost * 12);

    // Net Annual Savings
    const netAnnualSavings = grossAnnualBenefits - annualProgramCost;

    // Net ROI % = (Net Savings / Program Cost) * 100
    const netROI = annualProgramCost > 0 ? Math.round((netAnnualSavings / annualProgramCost) * 100) : 0;

    // Formatter
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

    // Update Dashboard Indicators
    const roiAbsentCost = document.getElementById('roi-absent-cost');
    const roiNetSavings = document.getElementById('roi-net-savings');

    if (roiAbsentCost) roiAbsentCost.innerText = formatter.format(grossAbsenteeismCost);
    if (roiNetSavings) roiNetSavings.innerText = formatter.format(netAnnualSavings > 0 ? netAnnualSavings : 0);

    // Update detailed breakdown
    const bdAbsent = document.getElementById('roi-breakdown-absent');
    const bdReclaimed = document.getElementById('roi-breakdown-reclaimed');
    const bdTurnover = document.getElementById('roi-breakdown-turnover');
    const bdTotalBenefits = document.getElementById('roi-breakdown-total-benefits');
    const bdProgramCost = document.getElementById('roi-breakdown-program-cost');
    const bdNet = document.getElementById('roi-breakdown-net');
    const roiPill = document.getElementById('roi-percentage-pill');

    if (bdAbsent) bdAbsent.innerText = formatter.format(grossAbsenteeismCost);
    if (bdReclaimed) bdReclaimed.innerText = formatter.format(reclaimedAbsenteeism);
    if (bdTurnover) bdTurnover.innerText = formatter.format(turnoverSavings);
    if (bdTotalBenefits) bdTotalBenefits.innerText = formatter.format(grossAnnualBenefits);
    if (bdProgramCost) bdProgramCost.innerText = formatter.format(annualProgramCost);

    if (bdNet) {
        bdNet.innerText = formatter.format(netAnnualSavings);
        if (netAnnualSavings < 0) {
            bdNet.className = "font-black text-rose-600 text-lg";
        } else {
            bdNet.className = "font-black text-brand-600 text-lg";
        }
    }

    if (roiPill) {
        roiPill.innerText = `${netROI}% Net ROI`;
        if (netROI < 0) {
            roiPill.className = "text-[10px] bg-rose-50 text-rose-700 font-extrabold uppercase px-2 py-0.5 rounded-full";
        } else {
            roiPill.className = "text-[10px] bg-emerald-50 text-emerald-700 font-extrabold uppercase px-2 py-0.5 rounded-full";
        }
    }
}
