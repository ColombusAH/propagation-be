import { ReactNode, useState } from 'react';
import styled from 'styled-components';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';

interface LayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

const LayoutContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: ${props => props.theme.colors.background};
`;

const ContentWrapper = styled.div`
  display: flex;
  flex: 1;
`;

const Main = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: ${props => props.theme.spacing.lg};
  max-width: calc(100% - 240px);
  
  @media (max-width: ${props => props.theme.breakpoints.tablet}) {
    max-width: 100%;
    padding: ${props => props.theme.spacing.md};
  }
`;

export function Layout({ children, showNav = true }: LayoutProps) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  return (
    <LayoutContainer>
      {showNav && <TopBar onMenuClick={() => setSidebarOpen(true)} />}
      <ContentWrapper>
        {showNav && (
          <Sidebar
            isOpen={isSidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
        )}
        <Main>{children}</Main>
      </ContentWrapper>
    </LayoutContainer>
  );
}
