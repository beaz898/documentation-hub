'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import ChatMessage from '@/components/ChatMessage';
import DocumentsSidebar from '@/components/DocumentsSidebar';
import AnalysisModal from '@/components/AnalysisModal';
import ImprovementModal from '@/components/ImprovementModal';
import ChatHeader from '@/components/chat/ChatHeader';
import ChatInput from '@/components/chat/ChatInput';
import SubscriptionBanners from '@/components/chat/SubscriptionBanners';
import EmptyState from '@/components/chat/EmptyState';
import { useSession } from '@/contexts/SessionContext';
import { useAccount } from '@/contexts/AccountContext';
import { useChat } from '@/hooks/chat/useChat';
import { useDocuments } from '@/hooks/chat/useDocuments';
import { useDrive } from '@/hooks/chat/useDrive';
import { useUploadLock } from '@/hooks/chat/useUploadLock';
import { useVisualViewportHeight } from '@/hooks/useVisualViewportHeight';

export default function ChatPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [analysisMinimized, setAnalysisMinimized] = useState(false);
  const [improvementMinimized, setImprovementMinimized] = useState(false);
  const [improvementRunning, setImprovementRunning] = useState(false);
  const [improvementRunPhase, setImprovementRunPhase] = useState('');
  const searchParams = useSearchParams();

  const vvHeight = useVisualViewportHeight();

  // Core hooks
  const { session } = useSession();
  const { credits, features, refresh } = useAccount();
  const {
    messages, setMessages, input, sending,
    messagesEndRef, inputRef,
    handleSend, handleKeyDown, handleInputChange,
    appendToInput, addMessage, clearMessages, avisarDelCorpus,
  } = useChat(session, refresh);

  const { lockState, showReminder, toggleLock, activateLock, releaseLock, dismissReminder } = useUploadLock(session);

  const {
    documents, docsLoading, loadDocuments,
    pendingAnalysis, improvementTarget, improvementLoading,
    analysisProgress, analysisPhase,
    handleUpload, handleDelete,
    handleAnalysisConfirm, handleAnalysisCancel, handleAnalysisImprove, handleExhaustiveAnalysis, handleSeguirComparando,
    handleImprovementClose, handleImprovementIndexed,
  } = useDocuments(session, addMessage, refresh, releaseLock, avisarDelCorpus);

  const {
    driveStatus, syncing,
    loadDriveStatus,
    handleConnectDrive, handleSyncDrive, handleDisconnectDrive,
  } = useDrive(session, addMessage, loadDocuments, avisarDelCorpus);

  const didInitSidebarRef = useRef(false);

  // Detect mobile + abrir sidebar en escritorio al montar (una sola vez)
  useEffect(() => {
    function checkMobile() {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!didInitSidebarRef.current) {
        didInitSidebarRef.current = true;
        if (!mobile) setSidebarOpen(true);
      }
    }
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Load data on session ready
  useEffect(() => {
    if (session) { loadDocuments(); loadDriveStatus(); }
  }, [session, loadDocuments, loadDriveStatus]);

  // Resetear estado minimizado cuando el modal correspondiente desaparece
  useEffect(() => { if (!pendingAnalysis) setAnalysisMinimized(false); }, [pendingAnalysis]);
  useEffect(() => { if (!improvementTarget) setImprovementMinimized(false); }, [improvementTarget]);

  // Handle Drive OAuth callback
  const driveAutoSyncTriggeredRef = useRef(false);
  useEffect(() => {
    if (searchParams.get('drive_connected') === 'true' && !driveAutoSyncTriggeredRef.current && session) {
      driveAutoSyncTriggeredRef.current = true;
      const driveProviderLabel = searchParams.get('drive_provider') === 'onedrive' ? 'OneDrive' : 'Google Drive';
      addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `${driveProviderLabel} conectado correctamente. Trayendo tus archivos...` });
      loadDriveStatus();
      window.history.replaceState({}, '', '/chat');
      setTimeout(() => { handleSyncDrive(); }, 400);
    }
    if (searchParams.get('drive_error')) {
      addMessage({ id: crypto.randomUUID(), role: 'error', content: `Error conectando Google Drive: ${searchParams.get('drive_error')}` });
      window.history.replaceState({}, '', '/chat');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, session]);

  // Estado del indicador del sidebar para modales minimizados o análisis en curso
  const activeModalForSidebar = improvementTarget && improvementMinimized && improvementRunning
    ? { status: 'running' as const, label: improvementRunPhase || 'Reanalizando...' }
    : improvementTarget && improvementMinimized
      ? { status: 'ready' as const, label: 'Chat de mejora activo' }
      : pendingAnalysis && analysisMinimized
        ? { status: 'ready' as const, label: 'Resultados listos' }
        : analysisProgress > 0
          ? { status: 'running' as const, label: analysisPhase || 'Analizando...' }
          : undefined;

  function handleRestoreModal() {
    if (improvementMinimized) setImprovementMinimized(false);
    else if (analysisMinimized) setAnalysisMinimized(false);
  }

  // El layout (SessionGate) garantiza que esta página solo se monta con sesión.
  // Esta guarda satisface a TypeScript y es defensiva; en la práctica no se ejecuta.
  if (!session) return null;

  return (
    <div style={{ display: 'flex', height: vvHeight != null ? `${vvHeight}px` : '100dvh', overflow: 'hidden' }}>
      {isMobile && sidebarOpen && <div className="sidebar-mobile-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Strip colapsado (desktop, sidebar cerrado) */}
      {!isMobile && !sidebarOpen && (
        <div style={{
          width: 36, flexShrink: 0, height: '100%',
          background: 'var(--bg-secondary)', borderRight: '0.5px solid var(--border)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 12,
        }}>
          <button
            onClick={() => setSidebarOpen(true)}
            title="Expandir panel"
            aria-label="Expandir panel"
            style={{
              width: 26, height: 26, borderRadius: 6, border: 'none',
              background: 'transparent', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-muted)',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
              <polyline points="12 9 15 12 12 15" />
            </svg>
          </button>
        </div>
      )}

      {/* Sidebar */}
      <div className={`chat-sidebar${sidebarOpen ? ' is-open' : ' is-collapsed'}`}>
        <div style={{ width: '100%', height: '100%' }}>
          <DocumentsSidebar
            documents={documents} loading={docsLoading}
            driveStatus={driveStatus} syncing={syncing}
            onUpload={async (file: File) => { await activateLock(); await handleUpload(file); }} onDelete={handleDelete}
            onConnectDrive={handleConnectDrive} onSyncDrive={handleSyncDrive} onDisconnectDrive={handleDisconnectDrive}
            onClose={isMobile ? () => setSidebarOpen(false) : undefined}
            onCollapseSidebar={!isMobile ? () => setSidebarOpen(false) : undefined}
            analysisProgress={analysisProgress}
            analysisPhase={analysisPhase}
            credits={credits}
            hasDrive={features?.hasDrive ?? false}
            uploadLock={lockState}
            onToggleUploadLock={toggleLock}
            showLockReminder={showReminder}
            onDismissLockReminder={dismissReminder}
            activeModal={activeModalForSidebar}
            onRestoreModal={handleRestoreModal}
            modalActive={!!pendingAnalysis || !!improvementTarget}
          />
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <ChatHeader
          sidebarOpen={sidebarOpen} isMobile={isMobile}
          credits={credits}
          accessToken={session.access_token}
          hasMessages={messages.length > 0}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onClearChat={clearMessages}
        />

        <SubscriptionBanners credits={credits} />

        {/* Messages area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {messages.length === 0 ? (
            <EmptyState hasDocuments={documents.length > 0} />
          ) : (
            messages.map(msg => <ChatMessage key={msg.id} role={msg.role} content={msg.content} sources={msg.sources} question={msg.question} noContext={msg.noContext} relevantDocsFound={msg.relevantDocsFound} documentsUsed={msg.documentsUsed} />)
          )}
          <div ref={messagesEndRef} />
        </div>

        <ChatInput
          input={input} sending={sending}
          hasDocuments={documents.length > 0}
          inputRef={inputRef}
          onInputChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onAppendText={appendToInput}
          onSend={() => {
            if (documents.length === 0) {
              addMessage({ id: crypto.randomUUID(), role: 'error', content: 'Sube o sincroniza documentos primero.' });
              return;
            }
            handleSend();
          }}
        />
      </div>

      {/* Modals — se mantienen montados al minimizar para preservar el estado */}
      {pendingAnalysis && (
        <div style={{ display: analysisMinimized ? 'none' : undefined }}>
          <AnalysisModal
            fileName={pendingAnalysis.fileName}
            analysis={pendingAnalysis.analysis}
            guardado={pendingAnalysis.guardado}
            onConfirm={handleAnalysisConfirm}
            onCancel={handleAnalysisCancel}
            onImprove={handleAnalysisImprove}
            onExhaustive={handleExhaustiveAnalysis}
            onSeguir={handleSeguirComparando}
            onMinimize={() => setAnalysisMinimized(true)}
          />
        </div>
      )}

      {improvementLoading && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', padding: '20px 28px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, border: '0.5px solid var(--border)' }}>
            <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid var(--brand)', borderTopColor: 'transparent', borderRadius: '50%' }} />
            <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Preparando el modo mejora...</span>
          </div>
        </div>
      )}

      {improvementTarget && session && (
        <div style={{ display: improvementMinimized ? 'none' : undefined }}>
          <ImprovementModal
            fileName={improvementTarget.fileName}
            initialText={improvementTarget.initialText}
            analysis={improvementTarget.analysis}
            documentSources={improvementTarget.documentSources}
            storagePath={improvementTarget.storagePath}
            refDeSubida={improvementTarget.ref}
            existingDocWithSameName={improvementTarget.existingDocWithSameName}
            onClose={handleImprovementClose}
            onIndexed={handleImprovementIndexed}
            onMinimize={() => setImprovementMinimized(true)}
            onReanalysisChange={(running, phase) => { setImprovementRunning(running); setImprovementRunPhase(phase); }}
          />
        </div>
      )}
    </div>
  );
}
