import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import type { BootstrapPayload } from './types';
import { Navbar, type TabKey } from './components/Navbar';
import { DiscoverView } from './components/DiscoverView';
import { ExploreView } from './components/ExploreView';
import { TravelView } from './components/TravelView';
import { CreatePlanView } from './components/CreatePlanView';
import { ChatsView } from './components/ChatsView';
import { SafetyCentreView } from './components/SafetyCentreView';
import { ProfileView } from './components/ProfileView';
import { SosModal } from './components/SosModal';
import { ReportModal } from './components/ReportModal';

export const App: React.FC = () => {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('explore');
  const [createMode, setCreateMode] = useState<'activity' | 'trip'>('activity');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedDmId, setSelectedDmId] = useState<string | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [toast, setToast] = useState<string>('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const refresh = useCallback(async () => {
    const payload = (await api.bootstrap()) as BootstrapPayload;
    setData(payload);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!data) {
    return (
      <div className="main-container" style={{ textAlign: 'center', paddingTop: 80 }}>
        <h2>Loading TRIBE...</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Connecting to modular social discovery &amp; safety backend</p>
      </div>
    );
  }

  const activeSos = data.sosIncidents.filter((i) => i.status === 'active');

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        me={data.me}
        activeSosCount={activeSos.length}
        unreadGroupCount={data.groups.length}
        onOpenSos={() => setSosOpen(true)}
      />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 90,
            background: 'var(--bg-ink)',
            color: '#fff',
            padding: '11px 16px',
            borderRadius: 12,
            boxShadow: 'var(--shadow-lg)',
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          {toast}
        </div>
      )}

      <main className="main-container">
        {activeTab === 'discover' && (
          <DiscoverView
            me={data.me}
            matchedIds={data.swipes.matchedIds}
            onSwipeDone={refresh}
            onOpenChat={(partnerId) => {
              setSelectedDmId(partnerId);
              setSelectedGroupId(null);
              setActiveTab('chats');
            }}
            onReportUser={(id, name) => setReportTarget({ id, name })}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreView
            me={data.me}
            users={data.users}
            activities={data.activities}
            onRequestJoin={async (id) => {
              await api.requestActivityJoin(id);
              await refresh();
              notify('Join request sent to host!');
            }}
            onApproveJoin={async (id, userId, decision) => {
              await api.approveActivityJoin(id, userId, decision);
              await refresh();
              notify(decision === 'reject' ? 'Request declined.' : 'Approved! Added to private group chat.');
            }}
            onOpenGroup={(groupId) => {
              setSelectedGroupId(groupId);
              setSelectedDmId(null);
              setActiveTab('chats');
            }}
            onGoToCreate={() => {
              setCreateMode('activity');
              setActiveTab('create');
            }}
          />
        )}

        {activeTab === 'travel' && (
          <TravelView
            me={data.me}
            users={data.users}
            trips={data.trips}
            onRequestTripJoin={async (id) => {
              await api.requestTripJoin(id);
              await refresh();
              notify('Trip request sent for mutual review!');
            }}
            onApproveTripJoin={async (id, userId) => {
              await api.approveTripJoin(id, userId);
              await refresh();
              notify('Mutual approval complete! Joined trip group.');
            }}
            onOpenGroup={(groupId) => {
              setSelectedGroupId(groupId);
              setSelectedDmId(null);
              setActiveTab('chats');
            }}
            onGoToCreateTrip={() => {
              setCreateMode('trip');
              setActiveTab('create');
            }}
          />
        )}

        {activeTab === 'create' && (
          <CreatePlanView
            me={data.me}
            initialMode={createMode}
            onCreateActivity={async (payload) => {
              await api.createActivity(payload);
              await refresh();
              setActiveTab('explore');
              notify('Activity published with private group & meetup code!');
            }}
            onCreateTrip={async (payload) => {
              await api.createTrip(payload);
              await refresh();
              setActiveTab('travel');
              notify('Solo travel plan published!');
            }}
          />
        )}

        {activeTab === 'chats' && (
          <ChatsView
            me={data.me}
            users={data.users}
            groups={data.groups}
            directMessages={data.directMessages}
            matchedIds={data.swipes.matchedIds}
            selectedGroupId={selectedGroupId}
            selectedDmId={selectedDmId}
            onSelectGroup={(id) => {
              setSelectedGroupId(id);
              setSelectedDmId(null);
            }}
            onSelectDm={(id) => {
              setSelectedDmId(id);
              setSelectedGroupId(null);
            }}
            onRefresh={refresh}
            onReportUser={(id, name) => setReportTarget({ id, name })}
          />
        )}

        {activeTab === 'safety' && (
          <SafetyCentreView
            me={data.me}
            users={data.users}
            trustedContacts={data.trustedContacts}
            sosIncidents={data.sosIncidents}
            locationSessions={data.locationSessions}
            safetyCheckIns={data.safetyCheckIns}
            firstMeetingSafety={data.firstMeetingSafety}
            reports={data.reports}
            auditLogs={data.auditLogs}
            onOpenSos={() => setSosOpen(true)}
            onRefresh={refresh}
          />
        )}

        {activeTab === 'profile' && <ProfileView me={data.me} onRefresh={refresh} />}
      </main>

      <SosModal
        isOpen={sosOpen}
        onClose={() => setSosOpen(false)}
        trustedContacts={data.trustedContacts}
        activeIncidents={activeSos}
        city={data.me.city}
        neighborhood={data.me.neighborhood}
        onTriggerSos={async (note, locationLabel) => {
          await api.triggerSos({ note, locationLabel });
          await refresh();
          notify('SOS Incident logged & trusted contacts notified.');
        }}
        onResolveSos={async (id) => {
          await api.resolveSos(id);
          await refresh();
          notify('SOS incident marked safe & resolved.');
        }}
      />

      <ReportModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={async () => {
          await refresh();
          notify('Safety report recorded.');
        }}
      />
    </div>
  );
};

export default App;
