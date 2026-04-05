
import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { LeadList } from './components/LeadList';
import { Integrations } from './components/Integrations';
import { Pipeline } from './components/Pipeline';
import { Lead, LeadStatus, LeadSource } from './types';

const MOCK_LEADS: Lead[] = [
  { id: '1', name: 'ישראל ישראלי', email: 'israel@example.com', phone: '050-1234567', source: LeadSource.FACEBOOK, status: LeadStatus.NEW, department: 'PPC', createdAt: '2023-10-24T10:00:00Z', value: 1200 },
  { id: '2', name: 'מיכל כהן', email: 'michal@example.com', phone: '052-7654321', source: LeadSource.WORDPRESS, status: LeadStatus.QUALIFIED, department: 'פיתוח AI', createdAt: '2023-10-24T09:30:00Z', value: 5000 },
  { id: '3', name: 'דניאל לוי', email: 'daniel@example.com', phone: '054-1112223', source: LeadSource.TIKTOK, status: LeadStatus.PROPOSAL, department: 'מכירות', createdAt: '2023-10-23T14:20:00Z', value: 2500 },
  { id: '4', name: 'נועה אברהם', email: 'noa@example.com', phone: '058-4445556', source: LeadSource.WIX, status: LeadStatus.WON, department: 'שירות לקוחות', createdAt: '2023-10-22T11:15:00Z', value: 10000 },
  { id: '5', name: 'יוסי מזרחי', email: 'yossi@example.com', phone: '050-9998887', source: LeadSource.LINKEDIN, status: LeadStatus.LOST, department: 'PPC', createdAt: '2023-10-21T16:45:00Z', value: 0 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'leads' | 'integrations' | 'pipeline'>('dashboard');
  const [leads, setLeads] = useState<Lead[]>(MOCK_LEADS);
  const [departments, setDepartments] = useState<string[]>(['PPC', 'פיתוח AI', 'מכירות', 'שירות לקוחות']);

  const updateLeadStatus = (leadId: string, newStatus: LeadStatus) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
  };

  const updateLeadDepartment = (leadId: string, newDepartment: string) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, department: newDepartment } : l));
  };

  const updateLeadDetails = (leadId: string, updates: Partial<Lead>) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, ...updates } : l));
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
        />
      )}
      {activeTab === 'integrations' && <Integrations />}
      {activeTab === 'pipeline' && <Pipeline leads={leads} onUpdateStatus={updateLeadStatus} />}
    </Layout>
  );
}
