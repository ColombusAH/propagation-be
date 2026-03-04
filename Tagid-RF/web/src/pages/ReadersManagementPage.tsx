import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { theme } from '@/styles/theme';

const Container = styled.div`
  padding: ${theme.spacing.xl};
  max-width: 1200px;
  margin: 0 auto;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  min-height: calc(100vh - 64px);
  animation: ${theme.animations.fadeIn};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${theme.spacing.xl};
  flex-wrap: wrap;
  gap: ${theme.spacing.md};
  background: ${theme.colors.surface};
  padding: ${theme.spacing.lg} ${theme.spacing.xl};
  border-radius: ${theme.borderRadius.xl};
  box-shadow: ${theme.shadows.sm};
  border: 1px solid ${theme.colors.border};
`;

const HeaderLeft = styled.div``;

const Title = styled.h1`
  font-size: ${theme.typography.fontSize['3xl']};
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.text};
  margin: 0 0 ${theme.spacing.xs} 0;
`;

const Subtitle = styled.p`
  color: ${theme.colors.textSecondary};
  margin: 0;
`;

const Button = styled.button<{ $variant?: 'primary' | 'secondary' | 'danger' }>`
  background-color: ${props => {
        switch (props.$variant) {
            case 'secondary': return theme.colors.backgroundAlt;
            case 'danger': return theme.colors.error;
            default: return theme.colors.primary;
        }
    }};
  color: ${props => props.$variant === 'secondary' ? theme.colors.text : 'white'};
  border: 1px solid ${props => {
        switch (props.$variant) {
            case 'secondary': return theme.colors.border;
            case 'danger': return theme.colors.error;
            default: return theme.colors.primary;
        }
    }};
  border-radius: ${theme.borderRadius.md};
  padding: ${theme.spacing.sm} ${theme.spacing.lg};
  font-weight: ${theme.typography.fontWeight.medium};
  font-size: ${theme.typography.fontSize.base};
  cursor: pointer;
  transition: all ${theme.transitions.fast};
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};

  &:hover { opacity: 0.9; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const ReadersGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: ${theme.spacing.lg};
`;

const ReaderCard = styled.div`
  background: white;
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.xl};
  padding: ${theme.spacing.xl};
  display: flex;
  flex-direction: column;
  box-shadow: ${theme.shadows.sm};
  border-top: 4px solid ${theme.colors.primary};
`;

const ReaderHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: start;
  margin-bottom: ${theme.spacing.md};
`;

const ReaderName = styled.h3`
  font-size: ${theme.typography.fontSize.xl};
  font-weight: ${theme.typography.fontWeight.semibold};
  margin: 0;
`;

const ReaderType = styled.span<{ $type: string }>`
  background: ${theme.colors.gray[100]};
  color: ${theme.colors.textSecondary};
  padding: ${theme.spacing.xs} ${theme.spacing.sm};
  border-radius: ${theme.borderRadius.sm};
  font-size: ${theme.typography.fontSize.xs};
  font-weight: ${theme.typography.fontWeight.bold};
`;

const ReaderDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.sm};
  margin-bottom: ${theme.spacing.md};
`;

const DetailRow = styled.div`
  display: flex;
  gap: ${theme.spacing.sm};
  font-size: ${theme.typography.fontSize.sm};
`;

const DetailLabel = styled.span`
  color: ${theme.colors.textSecondary};
  min-width: 80px;
`;
const DetailValue = styled.span`
  color: ${theme.colors.text};
`;

const ReaderActions = styled.div`
  display: flex;
  gap: ${theme.spacing.sm};
  margin-top: auto;
`;

const Modal = styled.div`
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center; justify-content: center;
  z-index: 1000;
`;
const ModalContent = styled.div`
  background: ${theme.colors.surface};
  border-radius: ${theme.borderRadius.lg};
  padding: ${theme.spacing.xl};
  max-width: 500px; width: 90%;
  max-height: 90vh; overflow-y: auto;
`;
const ModalTitle = styled.h2`
  margin: 0 0 ${theme.spacing.lg} 0;
`;
const FormGroup = styled.div`
  margin-bottom: ${theme.spacing.md};
`;
const Label = styled.label`
  display: block;
  margin-bottom: ${theme.spacing.xs};
`;
const Input = styled.input`
  width: 100%;
  padding: ${theme.spacing.sm} ${theme.spacing.md};
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.md};
`;
const Select = styled.select`
  width: 100%;
  padding: ${theme.spacing.sm} ${theme.spacing.md};
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.md};
`;
const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${theme.spacing.md};
  margin-top: ${theme.spacing.lg};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${theme.spacing['2xl']};
  background: ${theme.colors.surface};
  border: 2px dashed ${theme.colors.border};
  border-radius: ${theme.borderRadius.lg};
`;

interface Reader {
    id: string;
    name: string;
    ip_address: string;
    location: string | null;
    type: string;
    status: string;
    qr_code: string | null;
    store_id: string | null;
}

export function ReadersManagementPage() {
    const { userRole, token } = useAuth();
    const [readers, setReaders] = useState<Reader[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        name: '',
        ip_address: '',
        location: '',
        type: 'BATH',
    });

    const isNetworkAdmin = userRole === 'SUPER_ADMIN' || userRole === 'NETWORK_ADMIN';

    useEffect(() => {
        const fetchReaders = async () => {
            try {
                const response = await fetch('/api/v1/readers', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setReaders(data);
                }
            } catch (err) {
                console.error('Failed to fetch readers', err);
            }
        };

        if (isNetworkAdmin && token) {
            void fetchReaders();
        }
    }, [isNetworkAdmin, token]);

    if (!isNetworkAdmin) {
        return (
            <Layout>
                <Container>
                    <div style={{ textAlign: 'center', padding: '4rem' }}>
                        <h1>אין גישה</h1>
                        <p>עמוד זה זמין רק למנהל רשת</p>
                    </div>
                </Container>
            </Layout>
        );
    }

    const handleOpenCreate = () => {
        setEditingId(null);
        setFormData({ name: '', ip_address: '', location: '', type: 'BATH' });
        setShowModal(true);
    };

    const handleOpenEdit = (r: Reader) => {
        setEditingId(r.id);
        setFormData({
            name: r.name,
            ip_address: r.ip_address,
            location: r.location || '',
            type: r.type,
        });
        setShowModal(true);
    };

    const handleSave = async () => {
        if (!formData.name || !formData.ip_address) return;

        try {
            const isEdit = !!editingId;
            const url = isEdit ? `/api/v1/readers/${editingId}` : '/api/v1/readers';
            const method = isEdit ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                // trigger full reload instead
                window.location.reload();
            } else {
                const errorData = await response.json();
                alert(`שגיאה בשמירה: ${errorData.detail || 'שגיאה כללית'}`);
            }
        } catch (err) {
            console.error(err);
            alert('שגיאת תקשורת');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('האם אתה בטוח שברצונך למחוק קורא זה?')) return;
        try {
            const response = await fetch(`/api/v1/readers/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                window.location.reload();
            } else {
                alert('שגיאה במחיקה');
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <Layout>
            <Container>
                <Header>
                    <HeaderLeft>
                        <Title>ניהול קוראי RFID</Title>
                        <Subtitle>הצג, ערוך, והוסף קוראים ფიზיים למערכת</Subtitle>
                    </HeaderLeft>
                    <Button onClick={handleOpenCreate}>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>add</span>
                        הוסף קורא
                    </Button>
                </Header>

                {readers.length === 0 ? (
                    <EmptyState>
                        <div style={{ fontSize: 48, color: theme.colors.gray[300] }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 'inherit' }}>sensors</span>
                        </div>
                        <h2>אין קוראים במערכת</h2>
                        <p>צור קורא חדש כדי להתחיל להתחבר לחומרה</p>
                        <Button onClick={handleOpenCreate} style={{ margin: '0 auto' }}>
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>add</span>
                            הוסף קורא
                        </Button>
                    </EmptyState>
                ) : (
                    <ReadersGrid>
                        {readers.map(r => (
                            <ReaderCard key={r.id}>
                                <ReaderHeader>
                                    <ReaderName>{r.name}</ReaderName>
                                    <ReaderType $type={r.type}>{r.type}</ReaderType>
                                </ReaderHeader>
                                <ReaderDetails>
                                    <DetailRow>
                                        <DetailLabel>IP Address:</DetailLabel>
                                        <DetailValue>{r.ip_address}</DetailValue>
                                    </DetailRow>
                                    <DetailRow>
                                        <DetailLabel>מיקום:</DetailLabel>
                                        <DetailValue>{r.location || 'לא הוגדר'}</DetailValue>
                                    </DetailRow>
                                    <DetailRow>
                                        <DetailLabel>סטטוס:</DetailLabel>
                                        <DetailValue>{r.status}</DetailValue>
                                    </DetailRow>
                                </ReaderDetails>
                                <ReaderActions>
                                    <Button $variant="secondary" onClick={() => handleOpenEdit(r)}>ערוך</Button>
                                    <Button $variant="danger" onClick={() => handleDelete(r.id)}>מחק</Button>
                                </ReaderActions>
                            </ReaderCard>
                        ))}
                    </ReadersGrid>
                )}

                {showModal && (
                    <Modal onClick={() => setShowModal(false)}>
                        <ModalContent onClick={e => e.stopPropagation()}>
                            <ModalTitle>{editingId ? 'ערוך קורא' : 'הוסף קורא חדש'}</ModalTitle>

                            <FormGroup>
                                <Label>שם *</Label>
                                <Input
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="לדוגמה: שער יציאה ראשי"
                                />
                            </FormGroup>

                            <FormGroup>
                                <Label>כתובת IP *</Label>
                                <Input
                                    value={formData.ip_address}
                                    onChange={e => setFormData({ ...formData, ip_address: e.target.value })}
                                    placeholder="192.168.1.100"
                                />
                            </FormGroup>

                            <FormGroup>
                                <Label>מיקום</Label>
                                <Input
                                    value={formData.location}
                                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                                    placeholder="אזור חנות"
                                />
                            </FormGroup>

                            <FormGroup>
                                <Label>סוג הציוד</Label>
                                <Select
                                    value={formData.type}
                                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                                >
                                    <option value="BATH">לוגיקה / גיגית (BATH)</option>
                                    <option value="GATE">שער יציאה (GATE)</option>
                                    <option value="REGISTER">קופה (REGISTER)</option>
                                </Select>
                            </FormGroup>

                            <ModalActions>
                                <Button $variant="secondary" onClick={() => setShowModal(false)}>ביטול</Button>
                                <Button onClick={handleSave} disabled={!formData.name || !formData.ip_address}>
                                    שמירה
                                </Button>
                            </ModalActions>
                        </ModalContent>
                    </Modal>
                )}
            </Container>
        </Layout>
    );
}
