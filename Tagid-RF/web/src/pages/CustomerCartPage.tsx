import { useState } from 'react';
import styled from 'styled-components';
import { Layout } from '@/components/Layout';
import { CameraView } from '@/components/CameraView';
import { useStore } from '@/store';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';
import { theme } from '@/styles/theme';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const Container = styled.div`
  padding: ${theme.spacing.xl};
  max-width: 800px;
  margin: 0 auto;
  background: linear-gradient(180deg, ${theme.colors.gray[50]} 0%, ${theme.colors.gray[100]} 100%);
  min-height: calc(100vh - 64px);
  animation: ${theme.animations.fadeIn};
`;

const Header = styled.div`
  margin-bottom: ${theme.spacing.xl};
  background: ${theme.colors.surface};
  padding: ${theme.spacing.xl};
  border-radius: ${theme.borderRadius.xl};
  box-shadow: ${theme.shadows.sm};
  border: 1px solid ${theme.colors.border};
  text-align: center;
  animation: ${theme.animations.slideUp};
`;

const Title = styled.h1`
  font-size: ${theme.typography.fontSize['3xl']};
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.text};
  margin: 0;
  line-height: 1.2;
`;

const Subtitle = styled.p`
  color: ${theme.colors.textSecondary};
  margin: ${theme.spacing.sm} 0 0 0;
`;

const ScanSection = styled.div`
  background: white;
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.xl};
  padding: ${theme.spacing.xl};
  margin-bottom: ${theme.spacing.xl};
  box-shadow: ${theme.shadows.md};
  text-align: center;
  overflow: hidden;
`;

const ScanButton = styled.button`
  width: 100%;
  max-width: 300px;
  padding: ${theme.spacing.xl};
  background: linear-gradient(135deg, ${theme.colors.primary} 0%, ${theme.colors.primaryDark} 100%);
  color: white;
  border: none;
  border-radius: ${theme.borderRadius.xl};
  font-size: ${theme.typography.fontSize.xl};
  font-weight: ${theme.typography.fontWeight.bold};
  cursor: pointer;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${theme.spacing.md};
  transition: all ${theme.transitions.base};
  box-shadow: ${theme.shadows.lg};

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 40px ${theme.colors.primary}40;
  }

  &:active {
    transform: translateY(-2px);
  }

  .material-symbols-outlined {
    font-size: 48px;
  }
`;

const CartSection = styled.div`
  background: white;
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.xl};
  padding: ${theme.spacing.xl};
  box-shadow: ${theme.shadows.md};
  animation: ${theme.animations.slideUp};
`;

const CartTitle = styled.h2`
  font-size: ${theme.typography.fontSize.xl};
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.text};
  margin: 0 0 ${theme.spacing.lg} 0;
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};

  .material-symbols-outlined {
    font-size: 28px;
    color: ${theme.colors.primary};
  }
`;

const CartItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${theme.spacing.md};
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.borderRadius.lg};
  margin-bottom: ${theme.spacing.sm};
  transition: all ${theme.transitions.fast};

  &:hover {
    background: ${theme.colors.gray[50]};
  }
`;

const ItemInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const ItemName = styled.span`
  font-weight: ${theme.typography.fontWeight.semibold};
  color: ${theme.colors.text};
`;

const ItemMeta = styled.span`
  font-size: ${theme.typography.fontSize.xs};
  color: ${theme.colors.textMuted};
`;

const ItemPrice = styled.span`
  font-size: ${theme.typography.fontSize.lg};
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.primary};
`;

const RemoveButton = styled.button`
  padding: ${theme.spacing.xs};
  color: ${theme.colors.error};
  border-radius: ${theme.borderRadius.sm};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all ${theme.transitions.fast};

  &:hover {
    background: ${theme.colors.errorLight};
  }

  .material-symbols-outlined {
    font-size: 20px;
  }
`;

const TotalSection = styled.div`
  margin-top: ${theme.spacing.xl};
  padding-top: ${theme.spacing.xl};
  border-top: 2px solid ${theme.colors.border};
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const TotalLabel = styled.span`
  font-size: ${theme.typography.fontSize.xl};
  font-weight: ${theme.typography.fontWeight.semibold};
  color: ${theme.colors.text};
`;

const TotalAmount = styled.span`
  font-size: ${theme.typography.fontSize['3xl']};
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.primary};
`;

const PayButton = styled.button`
  width: 100%;
  margin-top: ${theme.spacing.xl};
  padding: ${theme.spacing.xl};
  background: linear-gradient(135deg, ${theme.colors.success} 0%, ${theme.colors.successDark} 100%);
  color: white;
  border: none;
  border-radius: ${theme.borderRadius.xl};
  font-size: ${theme.typography.fontSize.xl};
  font-weight: ${theme.typography.fontWeight.bold};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${theme.spacing.md};
  transition: all ${theme.transitions.base};
  box-shadow: ${theme.shadows.lg};

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 40px ${theme.colors.success}40;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

  .material-symbols-outlined {
    font-size: 28px;
  }
`;

const EmptyCart = styled.div`
  text-align: center;
  padding: ${theme.spacing['3xl']};
  color: ${theme.colors.textMuted};

  .material-symbols-outlined {
    font-size: 80px;
    color: ${theme.colors.primary}40;
    margin-bottom: ${theme.spacing.md};
  }

  p {
    margin: ${theme.spacing.sm} 0;
  }
`;

const SuccessOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: ${theme.colors.success}F2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  color: white;
  animation: ${theme.animations.fadeIn};

  .material-symbols-outlined {
    font-size: 120px;
    margin-bottom: ${theme.spacing.xl};
  }

  h1 {
    font-size: ${theme.typography.fontSize['4xl']};
    margin: 0 0 ${theme.spacing.md} 0;
  }

  p {
    font-size: ${theme.typography.fontSize.xl};
    opacity: 0.9;
  }
`;

interface CartProduct {
  id: string;
  epc: string;
  name: string;
  price: number;
  category: string;
  isBathItem?: boolean;
}

export function CustomerCartPage() {
  const { addByBarcode, getProductByBarcode } = useStore();
  const { t } = useTranslation();
  const { storeName, setStoreContext } = useAuth();

  const [cartItems, setCartItems] = useState<CartProduct[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [activeBathId, setActiveBathId] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<{ title: string, msg: string, type: 'success' | 'error' | 'info' } | null>(null);

  const showFeedback = (title: string, msg: string, type: 'success' | 'error' | 'info') => {
    setScanMessage({ title, msg, type });
    setTimeout(() => setScanMessage(null), 3500);
  };

  const handleScan = async (barcode: string) => {
    setShowCamera(false); // Hide camera after scan for better UX

    // Handle Bathtub QR Codes
    if (barcode.startsWith('BATH:')) {
      try {
        const response = await axios.get(`${API_URL}/bath/${barcode}/cart`);
        const bathData = response.data;

        if (bathData.store_id) {
          setStoreContext(bathData.store_id, bathData.store_name);
        }

        setActiveBathId(bathData.bath_id);

        const newItems: CartProduct[] = bathData.items.map((item: { tag_id: string, epc: string, product_name: string | null, product_price: number | null }) => ({
          id: item.tag_id,
          epc: item.epc,
          name: item.product_name || 'מוצר לא ידוע',
          price: item.product_price || 0,
          category: 'אמבט',
          isBathItem: true
        }));

        // Merge without duplicates based on EPC
        setCartItems(prev => {
          const epcs = new Set(prev.map(i => i.epc));
          const uniqueNew = newItems.filter(i => !epcs.has(i.epc));
          return [...prev, ...uniqueNew];
        });

        showFeedback(t('scan.containerFound', { container: bathData.bath_name }), t('scan.containerAdded', { count: bathData.total_items }), 'success');
      } catch (error) {
        console.error('Failed to fetch bath cart', error);
        showFeedback('שגיאה בסריקת אמבט', 'לא הצלחנו לייבא את נתוני האמבט.', 'error');
      }
      return;
    }

    // Handle normal single product scan
    const success = addByBarcode(barcode);
    const product = getProductByBarcode(barcode);

    if (success && product) {
      // Background check for store association
      try {
        const verifyRes = await axios.get(`${API_URL}/products/verify/${barcode}`);
        if (verifyRes.data.is_authentic && verifyRes.data.store_id) {
          setStoreContext(verifyRes.data.store_id, verifyRes.data.store_name);
        }
      } catch (e) {
        console.error("Verification failed", e);
      }
      const newItem: CartProduct = {
        id: crypto.randomUUID(),
        epc: barcode,
        name: product.name,
        price: product.priceInCents / 100, // Handle Zustand format
        category: 'מוצר מהחנות',
      };

      setCartItems(prev => {
        if (!prev.find(item => item.epc === newItem.epc)) {
          return [...prev, newItem];
        }
        return prev;
      });
      showFeedback(t('scan.productFound'), product.name, 'success');
    } else {
      showFeedback(t('scan.productNotFound'), t('scan.barcodeNotRecognized'), 'error');
    }
  };

  const removeItem = async (id: string, isBathItem?: boolean) => {
    if (isBathItem && activeBathId) {
      // Optioanl: remove from backend bath
      try {
        await axios.delete(`${API_URL}/bath/${activeBathId}/cart/${id}`);
      } catch (e) {
        console.error("Could not remove item from backend bath cart", e);
      }
    }
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + item.price, 0);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      if (activeBathId) {
        // Complete checkout for the bathtub
        await axios.post(`${API_URL}/bath/${activeBathId}/checkout`, {
          payment_method: 'card'
        });
      }

      setIsProcessing(false);
      setShowSuccess(true);
      setCartItems([]);
      setActiveBathId(null);

      setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
    } catch (err) {
      console.error('Checkout failed', err);
      setIsProcessing(false);
      showFeedback('שגיאה בתשלום', 'חלה שגיאה בתהליך התשלום.', 'error');
    }
  };

  if (showSuccess) {
    return (
      <SuccessOverlay>
        <span className="material-symbols-outlined">check_circle</span>
        <h1>התשלום הושלם!</h1>
        <p>תודה על הקנייה</p>
      </SuccessOverlay>
    );
  }

  return (
    <Layout>
      <Container>
        <Header>
          <Title>{storeName ? `ברוכים הבאים ל${storeName}` : 'עגלת קניות'}</Title>
          <Subtitle>סרוק מוצרים והוסף לעגלה</Subtitle>
        </Header>

        <ScanSection>
          {showCamera ? (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowCamera(false)}
                style={{ position: 'absolute', top: 10, right: 10, zIndex: 10, padding: theme.spacing.sm, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.5)', color: 'white', cursor: 'pointer' }}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
              <CameraView onScan={handleScan} />
            </div>
          ) : (
            <>
              <ScanButton onClick={() => setShowCamera(true)}>
                <span className="material-symbols-outlined">qr_code_scanner</span>
                סרוק מוצר או אמבט
              </ScanButton>
              <p style={{ marginTop: theme.spacing.md, color: theme.colors.textMuted, fontSize: theme.typography.fontSize.sm }}>
                סרוק את קוד ה-QR של האמבט או ברקוד של מוצר בודד
              </p>
            </>
          )}

          {scanMessage && (
            <div style={{
              marginTop: theme.spacing.md,
              padding: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              background: scanMessage.type === 'error' ? theme.colors.errorLight : theme.colors.successLight,
              color: scanMessage.type === 'error' ? theme.colors.errorDark : theme.colors.successDark,
              animation: theme.animations.fadeIn
            }}>
              <strong>{scanMessage.title}</strong><br />
              {scanMessage.msg}
            </div>
          )}
        </ScanSection>

        <CartSection>
          <CartTitle>
            <span className="material-symbols-outlined">shopping_cart</span>
            המוצרים שלך ({cartItems.length})
          </CartTitle>

          {cartItems.length === 0 ? (
            <EmptyCart>
              <span className="material-symbols-outlined">shopping_cart</span>
              <p style={{ fontSize: theme.typography.fontSize.lg, fontWeight: 500 }}>העגלה ריקה</p>
              <p>סרוק מוצרים כדי להוסיף לעגלה</p>
            </EmptyCart>
          ) : (
            <>
              {cartItems.map(item => (
                <CartItem key={item.id}>
                  <ItemInfo>
                    <ItemName>{item.name}</ItemName>
                    <ItemMeta>{item.category}</ItemMeta>
                  </ItemInfo>
                  <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.md }}>
                    <ItemPrice>{item.price.toFixed(2)} ש&quot;ח</ItemPrice>
                    <RemoveButton onClick={() => removeItem(item.id, item.isBathItem)}>
                      <span className="material-symbols-outlined">close</span>
                    </RemoveButton>
                  </div>
                </CartItem>
              ))}

              <TotalSection>
                <TotalLabel>סה&quot;כ לתשלום:</TotalLabel>
                <TotalAmount>{totalAmount.toFixed(2)} ש&quot;ח</TotalAmount>
              </TotalSection>

              <PayButton
                onClick={handlePayment}
                disabled={isProcessing}
              >
                <span className="material-symbols-outlined">
                  {isProcessing ? 'autorenew' : 'credit_card'}
                </span>
                {isProcessing ? 'מעבד תשלום...' : 'לתשלום'}
              </PayButton>
            </>
          )}
        </CartSection>
      </Container>
    </Layout>
  );
}
