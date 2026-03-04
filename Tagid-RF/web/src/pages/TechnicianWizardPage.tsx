import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Layout } from '@/components/Layout';
import { useTranslation } from '@/hooks/useTranslation';
import { theme } from '@/styles/theme';
import axios from 'axios';

interface Store {
    id: string;
    name: string;
    address: string;
}

interface Reader {
    id: string;
    name: string;
    ip_address: string;
    type: string;
}

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const Container = styled.div`
  padding: ${theme.spacing.xl};
  max-width: 900px;
  margin: 0 auto;
  min-height: calc(100vh - 64px);
  animation: ${theme.animations.fadeIn};
`;

const WizardCard = styled.div`
  background: white;
  border-radius: ${theme.borderRadius.xl};
  box-shadow: ${theme.shadows.xl};
  overflow: hidden;
`;

const Header = styled.div`
  background: linear-gradient(135deg, ${theme.colors.gray[900]} 0%, ${theme.colors.gray[700]} 100%);
  padding: ${theme.spacing.xl};
  color: white;
  text-align: center;
  position: relative;

  h1 {
    font-size: ${theme.typography.fontSize['3xl']};
    margin: 0;
    color: white;
  }
`;

const Stepper = styled.div`
  display: flex;
  padding: ${theme.spacing.xl};
  background: ${theme.colors.gray[50]};
  border-bottom: 1px solid ${theme.colors.border};
`;

const StepItem = styled.div<{ active: boolean; completed: boolean }>`
  flex: 1;
  text-align: center;
  position: relative;
  
  &:not(:last-child)::after {
    content: '';
    position: absolute;
    top: 15px;
    right: 50%;
    width: 100%;
    height: 3px;
    background: ${props => props.completed ? theme.colors.success : theme.colors.gray[200]};
    z-index: 1;
  }
`;

const StepCircle = styled.div<{ active: boolean; completed: boolean }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${props => props.completed ? theme.colors.success : (props.active ? theme.colors.primary : 'white')};
  border: 2px solid ${props => props.completed ? theme.colors.success : (props.active ? theme.colors.primary : theme.colors.gray[300])};
  color: ${props => (props.completed || props.active) ? 'white' : theme.colors.gray[500]};
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto ${theme.spacing.sm} auto;
  position: relative;
  z-index: 2;
  font-weight: bold;
`;

const StepLabel = styled.div<{ active: boolean }>`
  font-size: ${theme.typography.fontSize.sm};
  color: ${props => props.active ? theme.colors.primary : theme.colors.textMuted};
  font-weight: ${props => props.active ? 'bold' : 'normal'};
`;

const ContentArea = styled.div`
  padding: ${theme.spacing['2xl']};
  min-height: 400px;
`;

const ActionFooter = styled.div`
  padding: ${theme.spacing.xl};
  border-top: 1px solid ${theme.colors.border};
  display: flex;
  justify-content: space-between;
  background: ${theme.colors.gray[50]};
`;

const Button = styled.button<{ variant?: 'primary' | 'secondary' | 'success' }>`
  padding: ${theme.spacing.md} ${theme.spacing.xl};
  border-radius: ${theme.borderRadius.md};
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  border: none;
  font-size: ${theme.typography.fontSize.base};
  transition: all 0.2s;

  ${props => {
        if (props.variant === 'secondary') {
            return `
        background: ${theme.colors.gray[200]};
        color: ${theme.colors.gray[800]};
        &:hover { background: ${theme.colors.gray[300]}; }
      `;
        }
        if (props.variant === 'success') {
            return `
        background: ${theme.colors.success};
        color: white;
        &:hover { background: ${theme.colors.successDark}; }
      `;
        }
        // Default primary
        return `
      background: ${theme.colors.primary};
      color: white;
      &:hover { background: ${theme.colors.primaryDark}; }
    `;
    }}

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Select = styled.select`
  width: 100%;
  padding: ${theme.spacing.md};
  border: 2px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.md};
  font-size: ${theme.typography.fontSize.base};
  margin-top: ${theme.spacing.sm};
  &:focus {
    border-color: ${theme.colors.primary};
    outline: none;
  }
`;

const DiagnosticsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: ${theme.spacing.lg};
  margin-top: ${theme.spacing.xl};
`;

const DiagnosticCard = styled.div<{ success?: boolean }>`
  background: ${props => props.success ? theme.colors.successLight : 'white'};
  border: 2px solid ${props => props.success ? theme.colors.success : theme.colors.border};
  border-radius: ${theme.borderRadius.lg};
  padding: ${theme.spacing.xl};
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${theme.spacing.md};
  box-shadow: ${theme.shadows.sm};
  transition: all 0.3s ease;

  .material-symbols-outlined {
    font-size: 48px;
    color: ${props => props.success ? theme.colors.success : theme.colors.primary};
  }
`;

export default function TechnicianWizardPage() {
    const { t } = useTranslation();
    const [currentStep, setCurrentStep] = useState(1);
    const [stores, setStores] = useState<Store[]>([]);
    const [readers, setReaders] = useState<Reader[]>([]);

    // Wizard State
    const [selectedStore, setSelectedStore] = useState<string>('');
    const [activeBathId, setActiveBathId] = useState<string>('');
    const [activeGateId, setActiveGateId] = useState<string>('');
    const [technicianName, setTechnicianName] = useState<string>('');

    // Validation State
    const [passedBeep, setPassedBeep] = useState(false);
    const [passedPush, setPassedPush] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        fetchStores();
        fetchReaders();
    }, []);

    const fetchStores = async () => {
        try {
            const resp = await axios.get(`${API_URL}/network/stores`);
            setStores(resp.data);
        } catch (e) {
            console.error(e);
        }
    };

    const fetchReaders = async () => {
        try {
            const resp = await axios.get(`${API_URL}/readers`);
            setReaders(resp.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleTestBeep = async () => {
        if (!activeGateId) return alert('Select Gate first');
        setActionLoading('beep');
        try {
            await axios.post(`${API_URL}/readers/${activeGateId}/test-beep`);
            setPassedBeep(true);
        } catch (e) {
            alert('Beep test failed. Is the hardware connected?');
            console.error(e);
        } finally {
            setActionLoading(null);
        }
    };

    const handleTestPush = async () => {
        setActionLoading('push');
        try {
            await axios.post(`${API_URL}/notifications/test-push`);
            setPassedPush(true);
        } catch (e) {
            alert('Push test failed. Have you enabled push notifications?');
            console.error(e);
        } finally {
            setActionLoading(null);
        }
    };

    const handleSignOff = async () => {
        setActionLoading('signoff');
        // Simulate updating store status to active and recording sign off
        try {
            // Intentionally simulated - in a real app, this would hit an API
            await new Promise(r => setTimeout(r, 1500));
            alert(`תודה ${technicianName}! חנות ${stores.find(s => s.id === selectedStore)?.name} סומנה כפעילה.`);
            window.location.href = '/dashboard';
        } catch (e) {
            console.error(e);
        } finally {
            setActionLoading(null);
        }
    };

    const steps = [
        { id: 1, title: 'בחירת חנות', subtitle: 'Store Selection' },
        { id: 2, title: 'שיוך חומרה', subtitle: 'Hardware Setup' },
        { id: 3, title: 'בדיקות תקינות', subtitle: 'Diagnostics' },
        { id: 4, title: 'אישור טכנאי', subtitle: 'Sign-off' }
    ];

    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <div>
                        <h3>בחירת חנות קיימת או ייעוד להקמה</h3>
                        <p style={{ color: theme.colors.textMuted, marginBottom: theme.spacing.xl }}>
                            בחר את החנות שבה מתבצעת התקנת החומרה.
                        </p>
                        <label style={{ fontWeight: 600 }}>חנות:</label>
                        <Select value={selectedStore} onChange={(e) => setSelectedStore(e.target.value)}>
                            <option value="">-- בחר חנות --</option>
                            {stores.map(s => (
                                <option key={s.id} value={s.id}>{s.name} ({s.address})</option>
                            ))}
                        </Select>
                    </div>
                );
            case 2:
                return (
                    <div>
                        <h3>שיוך חומרה לחנות (Assign Hardware)</h3>
                        <p style={{ color: theme.colors.textMuted, marginBottom: theme.spacing.xl }}>
                            אילו קוראים מותקנים בחנות זו?
                        </p>
                        <div style={{ marginBottom: theme.spacing.xl }}>
                            <label style={{ fontWeight: 600 }}>קורא אמבט (BATH Reader):</label>
                            <Select value={activeBathId} onChange={(e) => setActiveBathId(e.target.value)}>
                                <option value="">-- בחר קורא אמבט --</option>
                                {readers.filter(r => r.type === 'BATH' || r.type === 'UNKNOWN').map(r => (
                                    <option key={r.id} value={r.id}>{r.name} - {r.ip_address} {r.type === 'BATH' ? '(מוגדר כאמבט)' : ''}</option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <label style={{ fontWeight: 600 }}>קורא שער (GATE Reader):</label>
                            <Select value={activeGateId} onChange={(e) => setActiveGateId(e.target.value)}>
                                <option value="">-- בחר קורא שער --</option>
                                {readers.filter(r => r.type === 'GATE' || r.type === 'UNKNOWN').map(r => (
                                    <option key={r.id} value={r.id}>{r.name} - {r.ip_address} {r.type === 'GATE' ? '(מוגדר כשער)' : ''}</option>
                                ))}
                            </Select>
                        </div>
                    </div>
                );
            case 3:
                return (
                    <div>
                        <h3>בדיקת תקינות חומרה (Hardware Diagnostics)</h3>
                        <p style={{ color: theme.colors.textMuted }}>
                            יש לבדוק את חיבורי החומרה כדי לוודא שכל המרכיבים מתקשרים עם השרת.
                        </p>

                        <DiagnosticsGrid>
                            <DiagnosticCard success={passedBeep}>
                                <span className="material-symbols-outlined">{passedBeep ? 'check_circle' : 'volume_up'}</span>
                                <h4>בדיקת צפצוף שער</h4>
                                <p style={{ fontSize: '12px', color: theme.colors.textMuted }}>מפעיל את Relay 1 בשער</p>
                                <Button
                                    onClick={handleTestBeep}
                                    disabled={!activeGateId || passedBeep || actionLoading === 'beep'}
                                    variant={passedBeep ? 'success' : 'primary'}
                                >
                                    {passedBeep ? 'תקין!' : (actionLoading === 'beep' ? 'בודק...' : 'הפעל צפצוף')}
                                </Button>
                            </DiagnosticCard>

                            <DiagnosticCard success={passedPush}>
                                <span className="material-symbols-outlined">{passedPush ? 'check_circle' : 'notifications_active'}</span>
                                <h4>בדיקת התראות Push</h4>
                                <p style={{ fontSize: '12px', color: theme.colors.textMuted }}>שולח למכשיר שלך בדיקת גניבה</p>
                                <Button
                                    onClick={handleTestPush}
                                    disabled={passedPush || actionLoading === 'push'}
                                    variant={passedPush ? 'success' : 'primary'}
                                >
                                    {passedPush ? 'תקין!' : (actionLoading === 'push' ? 'שולח...' : 'שלח התראה')}
                                </Button>
                            </DiagnosticCard>

                            <DiagnosticCard success={false}>
                                <span className="material-symbols-outlined">network_check</span>
                                <h4>בדיקת טווח קריאה</h4>
                                <p style={{ fontSize: '12px', color: theme.colors.textMuted }}>יסומן אוטומטית בעת סריקת תג (בקרוב)</p>
                                <Button disabled variant="secondary">
                                    ממתין לסריקה...
                                </Button>
                            </DiagnosticCard>
                        </DiagnosticsGrid>
                    </div>
                );
            case 4:
                return (
                    <div style={{ textAlign: 'center' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '64px', color: theme.colors.success, marginBottom: theme.spacing.md }}>verified</span>
                        <h3>אישור תקינות סופי</h3>
                        <p style={{ color: theme.colors.textMuted, marginBottom: theme.spacing.xl, maxWidth: '500px', margin: '0 auto 24px auto' }}>
                            חתימה זו מאשרת שכל בדיקות החומרה עברו בהצלחה והחנות מוכנה לפעילות מסחרית.
                        </p>

                        <div style={{ maxWidth: '400px', margin: '0 auto', textAlign: 'right' }}>
                            <label style={{ fontWeight: 600, display: 'block', marginBottom: '8px' }}>שם הטכנאי המאשר:</label>
                            <input
                                type="text"
                                value={technicianName}
                                onChange={(e) => setTechnicianName(e.target.value)}
                                placeholder="הכנס שם מלא"
                                style={{
                                    width: '100%',
                                    padding: theme.spacing.md,
                                    border: `2px solid ${theme.colors.border}`,
                                    borderRadius: theme.borderRadius.md,
                                    fontSize: theme.typography.fontSize.base
                                }}
                            />
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    const isNextDisabled = () => {
        if (currentStep === 1) return !selectedStore;
        if (currentStep === 2) return !activeBathId || !activeGateId;
        if (currentStep === 3) return !passedBeep || !passedPush;
        if (currentStep === 4) return !technicianName;
        return false;
    };

    return (
        <Layout>
            <Container>
                <WizardCard>
                    <Header>
                        <span className="material-symbols-outlined" style={{ fontSize: '48px', marginBottom: theme.spacing.sm }}>engineering</span>
                        <h1>אשף הקמת חנות - טכנאי</h1>
                        <p style={{ opacity: 0.8, margin: 0, marginTop: '4px' }}>Store Validation & Hardware Setup Wizard</p>
                    </Header>

                    <Stepper>
                        {steps.map(step => (
                            <StepItem key={step.id} active={currentStep === step.id} completed={currentStep > step.id}>
                                <StepCircle active={currentStep === step.id} completed={currentStep > step.id}>
                                    {currentStep > step.id ? <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check</span> : step.id}
                                </StepCircle>
                                <StepLabel active={currentStep === step.id}>{step.title}</StepLabel>
                            </StepItem>
                        ))}
                    </Stepper>

                    <ContentArea>
                        {renderStepContent()}
                    </ContentArea>

                    <ActionFooter>
                        <Button
                            variant="secondary"
                            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                            disabled={currentStep === 1}
                        >
                            <span className="material-symbols-outlined">arrow_forward</span>
                            {t('common.back')}
                        </Button>

                        {currentStep < 4 ? (
                            <Button
                                onClick={() => setCurrentStep(prev => Math.min(4, prev + 1))}
                                disabled={isNextDisabled()}
                            >
                                הבא
                                <span className="material-symbols-outlined">arrow_back</span>
                            </Button>
                        ) : (
                            <Button
                                variant="success"
                                onClick={handleSignOff}
                                disabled={isNextDisabled() || actionLoading === 'signoff'}
                            >
                                {actionLoading === 'signoff' ? 'שומר...' : 'אשר הפעלת חנות'}
                                <span className="material-symbols-outlined">task_alt</span>
                            </Button>
                        )}
                    </ActionFooter>
                </WizardCard>
            </Container>
        </Layout>
    );
}
