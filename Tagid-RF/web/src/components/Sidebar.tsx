import { NavLink } from 'react-router-dom';
import styled from 'styled-components';
import { theme } from '@/styles/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const Overlay = styled.div<{ $isOpen: boolean }>`
  display: none;
  
  @media (max-width: ${theme.breakpoints.mobile}) {
    display: ${props => props.$isOpen ? 'block' : 'none'};
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 99;
  }
`;

const SidebarContainer = styled.aside<{ $isRTL: boolean; $isOpen?: boolean }>`
  width: 200px;
  min-width: 200px;
  height: calc(100vh - 56px);
  background: ${theme.colors.surface};
  border-left: ${props => props.$isRTL ? `1px solid ${theme.colors.border}` : 'none'};
  border-right: ${props => !props.$isRTL ? `1px solid ${theme.colors.border}` : 'none'};
  padding: ${theme.spacing.sm} 0;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 56px;
  overflow-y: auto;
  box-shadow: ${theme.shadows.sm};
  z-index: 100;
  transition: transform ${theme.transitions.base};

  @media (max-width: ${theme.breakpoints.mobile}) {
    position: fixed;
    top: 56px;
    height: calc(100vh - 56px);
    transform: ${props => props.$isOpen
    ? 'translateX(0)'
    : (props.$isRTL ? 'translateX(100%)' : 'translateX(-100%)')};
    display: flex; // Force display flex even on mobile, visibility controlled by transform
  }
`;

const Section = styled.div`
  margin-bottom: ${theme.spacing.xs};
`;

const SectionTitle = styled.div`
  font-size: 10px;
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: ${theme.spacing.sm} ${theme.spacing.md} ${theme.spacing.xs};
`;

const NavItem = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  padding: 9px ${theme.spacing.md};
  color: ${theme.colors.textSecondary};
  text-decoration: none;
  font-size: 13px;
  font-weight: ${theme.typography.fontWeight.medium};
  transition: all ${theme.transitions.fast};
  border-inline-start: 3px solid transparent;

  &:hover {
    background: ${theme.colors.surfaceHover};
    color: ${theme.colors.text};
  }

  &.active {
    background: ${theme.colors.info};
    color: white;
    border-inline-start-color: ${theme.colors.infoDark};
    font-weight: ${theme.typography.fontWeight.semibold};
    
    .material-symbols-outlined {
      color: white;
    }
  }

  .material-symbols-outlined {
    font-size: 18px;
    width: 22px;
    text-align: center;
  }
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  padding: ${theme.spacing.md};
  margin-bottom: ${theme.spacing.xs};
  border-bottom: 1px solid ${theme.colors.border};
`;

const LogoIcon = styled.div`
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, ${theme.colors.primary} 0%, ${theme.colors.primaryDark} 100%);
  border-radius: ${theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${theme.colors.textInverse};

  .material-symbols-outlined {
    font-size: 18px;
  }
`;

const LogoText = styled.div`
  font-size: 14px;
  font-weight: ${theme.typography.fontWeight.bold};
  color: ${theme.colors.text};
`;

const Spacer = styled.div`
  flex: 1;
`;

const MaterialIcon = ({ name }: { name: string }) => (
  <span className="material-symbols-outlined">{name}</span>
);

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { userRole } = useAuth();
  const { t, isRTL } = useTranslation();

  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const isNetworkAdmin = userRole === 'NETWORK_ADMIN';
  const isStoreManager = userRole === 'STORE_MANAGER';
  const isSeller = userRole === 'SELLER';

  const isAdmin = isSuperAdmin || isNetworkAdmin;
  const isStaff = isSuperAdmin || isNetworkAdmin || isStoreManager || isSeller;
  const canManageStore = isSuperAdmin || isNetworkAdmin || isStoreManager;

  const handleNavClick = () => {
    if (window.innerWidth <= 768 && onClose) {
      onClose();
    }
  };

  return (
    <>
      <Overlay $isOpen={!!isOpen} onClick={onClose} />
      <SidebarContainer $isRTL={isRTL} $isOpen={isOpen}>
        <Logo>
          <LogoIcon>
            <MaterialIcon name="sensors" />
          </LogoIcon>
          <LogoText>{t('app.name')}</LogoText>
        </Logo>

        <Section>
          <SectionTitle>{t('nav.main')}</SectionTitle>
          {isStaff && (
            <NavItem to="/dashboard" onClick={handleNavClick}>
              <MaterialIcon name="space_dashboard" />
              {t('nav.dashboard')}
            </NavItem>
          )}
          <NavItem to="/catalog" onClick={handleNavClick}>
            <MaterialIcon name="storefront" />
            {t('nav.catalog')}
          </NavItem>
        </Section>

        {(isSeller || !isStaff) && (
          <Section>
            <SectionTitle>{t('nav.shopping')}</SectionTitle>
            <NavItem to="/customer-cart" onClick={handleNavClick}>
              <MaterialIcon name="qr_code_scanner" />
              {t('nav.scan')} / {t('nav.cart')}
            </NavItem>
            <NavItem to="/orders" onClick={handleNavClick}>
              <MaterialIcon name="package_2" />
              {t('nav.orders')}
            </NavItem>
          </Section>
        )}

        {canManageStore && (
          <Section>
            <SectionTitle>{t('nav.tagManagement')}</SectionTitle>
            <NavItem to="/tag-scanner" onClick={handleNavClick}>
              <MaterialIcon name="contactless" />
              {t('nav.tagScanner')}
            </NavItem>
            <NavItem to="/tag-linking" onClick={handleNavClick}>
              <MaterialIcon name="link" />
              {t('nav.tagLinking')}
            </NavItem>
            {isAdmin && (
              <NavItem to="/stores" onClick={handleNavClick}>
                <MaterialIcon name="store" />
                {t('nav.branches')}
              </NavItem>
            )}
          </Section>
        )}

        {canManageStore && (
          <Section>
            <SectionTitle>{t('nav.operations')}</SectionTitle>
            <NavItem to="/bath-setup" onClick={handleNavClick}>
              <MaterialIcon name="shopping_basket" />
              {t('nav.bathSetup')}
            </NavItem>
            <NavItem to="/exit-gate" onClick={handleNavClick}>
              <MaterialIcon name="door_sensor" />
              {t('nav.exitGate')}
            </NavItem>
            <NavItem to="/transactions" onClick={handleNavClick}>
              <MaterialIcon name="receipt_long" />
              {t('nav.transactions')}
            </NavItem>

          </Section>
        )}

        <Spacer />

        <Section>
          <SectionTitle>{t('nav.settings')}</SectionTitle>
          {(isSuperAdmin || isNetworkAdmin) && (
            <>
              <NavItem to="/readers" onClick={handleNavClick}>
                <MaterialIcon name="sensors" />
                ניהול קוראים
              </NavItem>
              <NavItem to="/reader-settings" onClick={handleNavClick}>
                <MaterialIcon name="router" />
                {t('nav.readers')}
              </NavItem>
              <NavItem to="/technician-wizard" onClick={handleNavClick}>
                <MaterialIcon name="engineering" />
                אשף טכנאים
              </NavItem>
            </>
          )}
          <NavItem to="/settings" onClick={handleNavClick}>
            <MaterialIcon name="tune" />
            {t('nav.general')}
          </NavItem>
          {isAdmin && (
            <NavItem to="/users" onClick={handleNavClick}>
              <MaterialIcon name="group" />
              {t('nav.users')}
            </NavItem>
          )}
        </Section>
      </SidebarContainer>
    </>
  );
}
