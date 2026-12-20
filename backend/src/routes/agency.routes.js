const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { sendMail } = require('../services/email.service');

const NOTIFY_EMAIL = process.env.AGENCY_NOTIFY_EMAIL || process.env.FROM_EMAIL || 'contact@beassistnow.com';

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// POST /api/agency/quote — capture d'une demande de devis boutique e-commerce
router.post('/quote', async (req, res) => {
  try {
    const { name, email, storeName, monthlyRevenue, message, source } = req.body || {};

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: 'Email valide requis' });
    }

    const lead = await prisma.agencyLead.create({
      data: {
        name: name || null,
        email: String(email),
        storeName: storeName || null,
        monthlyRevenue: monthlyRevenue ? parseFloat(monthlyRevenue) || null : null,
        message: message || null,
        source: source || 'agence',
      },
    });

    // Notification immédiate au propriétaire
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 12px;">
        <h1 style="color: #1e1b4b; margin: 0 0 8px; font-size: 20px;">🚀 Nouvelle demande de devis boutique</h1>
        <p style="color: #6B7280; margin: 0 0 20px;">Un vendeur eBay souhaite être accompagné pour créer sa boutique e-commerce.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px; color: #6B7280; border-bottom: 1px solid #F3F4F6;">Nom</td><td style="padding: 8px; font-weight: bold; color: #111827; border-bottom: 1px solid #F3F4F6;">${escapeHtml(lead.name) || '—'}</td></tr>
          <tr><td style="padding: 8px; color: #6B7280; border-bottom: 1px solid #F3F4F6;">Email</td><td style="padding: 8px; font-weight: bold; color: #111827; border-bottom: 1px solid #F3F4F6;">${escapeHtml(lead.email)}</td></tr>
          <tr><td style="padding: 8px; color: #6B7280; border-bottom: 1px solid #F3F4F6;">Boutique</td><td style="padding: 8px; font-weight: bold; color: #111827; border-bottom: 1px solid #F3F4F6;">${escapeHtml(lead.storeName) || '—'}</td></tr>
          <tr><td style="padding: 8px; color: #6B7280; border-bottom: 1px solid #F3F4F6;">CA mensuel</td><td style="padding: 8px; font-weight: bold; color: #111827; border-bottom: 1px solid #F3F4F6;">${lead.monthlyRevenue ? lead.monthlyRevenue + ' €/mois' : '—'}</td></tr>
          <tr><td style="padding: 8px; color: #6B7280; border-bottom: 1px solid #F3F4F6;">Source</td><td style="padding: 8px; color: #111827; border-bottom: 1px solid #F3F4F6;">${escapeHtml(lead.source)}</td></tr>
          <tr><td style="padding: 8px; color: #6B7280;" colspan="2">Message</td></tr>
        </table>
        <p style="font-size: 14px; color: #374151; background: #F9FAFB; padding: 12px; border-radius: 8px; margin: 8px 0 0;">${escapeHtml(lead.message) || '—'}</p>
      </div>
    `;

    try {
      await sendMail(NOTIFY_EMAIL, `🚀 Nouveau lead agence : ${lead.name || lead.email}`, html);
    } catch (mailErr) {
      console.warn('⚠️ Notification email agence ignorée:', mailErr.message);
    }

    return res.json({ success: true, message: 'Demande envoyée !' });
  } catch (err) {
    console.error('Erreur lead agence:', err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/agency/quotes — liste des leads (réservé à un éventuel back-office)
router.get('/quotes', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Non connecté' });
  const leads = await prisma.agencyLead.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ leads });
});

module.exports = router;
