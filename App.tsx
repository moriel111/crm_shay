
import React, { useState, useEffect, useCallback } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { LeadList } from './components/LeadList';
import { Pipeline } from './components/Pipeline';
import { Calendar } from './components/Calendar';
import { AgentInbox } from './components/AgentInbox';
import { Lead, LeadStatus } from './types';
import { isSupabaseConfigured } from './lib/supabase';
import { fetchLeads, persistLeadUpdate, subscribeToLeads, hardDeleteLead, setBotPaused } from './lib/leads';
import { MOCK_LEADS } from './lib/mockData';
import { INSURANCE_LINES } from './constants';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'leads' | 'pipeline' | 'calendar' | 'inbox'>('dashboard');
  // When Supabase is wired up we start empty and load real leads; otherwise we
  // fall back to local mock data so the UI still works in dev.
  const [leads, setLeads] = useState<Lead[]>(isSupabaseConfigured ? [] : MOCK_LEADS);
  // "department" is repurposed as the insurance line (סוג ביטוח) in this CRM.
  const [departments, setDepartments] = useState<string[]>(INSURANCE_LINES);

  const loadLeads = useCallback(() => {
    if (!isSupabaseConfigured) return;
    fetchLeads()
      .then(setLeads)
      .catch(() => {/* error already logged in fetchLeads */});
  }, []);

  useEffect(() => {
    loadLeads();
    // Live refresh whenever the WhatsApp bot writes a new/updated lead.
    const unsubscribe = subscribeToLeads(loadLeads);
    return unsubscribe;
  }, [loadLeads]);

  const updateLeadStatus = (leadId: string, newStatus: LeadStatus) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
    persistLeadUpdate(leadId, { status: newStatus });
  };

  const updateLeadDepartment = (leadId: string, newDepartment: string) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, department: newDepartment } : l));
    persistLeadUpdate(leadId, { department: newDepartment });
  };

  const updateLeadDetails = (leadId: string, updates: Partial<Lead>) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, ...updates } : l));
    persistLeadUpdate(leadId, updates);
  };

  // Human handoff: pause/resume the bot for a single lead (agent takes control).
  const updateBotPaused = (leadId: string, paused: boolean) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, botPaused: paused } : l));
    setBotPaused(leadId, paused);
  };

  // Permanent removal — drops the row from Supabase and from local state.
  const permanentlyDeleteLead = (leadId: string) => {
    setLeads(prev => prev.filter(l => l.id !== leadId));
    hardDeleteLead(leadId);
  };

  const addDepartment = (department: string) => {
    const cleanDepartment = department.trim();
    if (!cleanDepartment) return;

    setDepartments(prev => {
      if (prev.some(dep => dep.toLowerCase() === cleanDepartment.toLowerCase())) return prev;
      return [...prev, cleanDepartment];
    });
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && <Dashboard leads={leads} />}
      {activeTab === 'leads' && (
        <LeadList
          leads={leads}
          departments={departments}
          onUpdateStatus={updateLeadStatus}
          onUpdateDepartment={updateLeadDepartment}
          onAddDepartment={addDepartment}
          onUpdateLeadDetails={updateLeadDetails}
          onPermanentDelete={permanentlyDeleteLead}
        />
      )}
      {activeTab === 'pipeline' && <Pipeline leads={leads} onUpdateStatus={updateLeadStatus} />}
      {activeTab === 'calendar' && <Calendar leads={leads} />}
      {activeTab === 'inbox' && <AgentInbox leads={leads} onSetBotPaused={updateBotPaused} />}
    </Layout>
  );
}
