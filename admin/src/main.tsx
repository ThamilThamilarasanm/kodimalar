import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Layout } from './components/Layout.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { SignInGate } from './SignIn.tsx';
import './styles.css';
import { applyTokens } from './theme/applyTokens.ts';

applyTokens(document.documentElement);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SignInGate>
      <Layout>
        <ProductsPage />
      </Layout>
    </SignInGate>
  </StrictMode>,
);
