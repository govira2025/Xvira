import React, { StrictMode, Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';

import { Buffer } from 'buffer';
window.global = window;
window.Buffer = Buffer;


import App from './App.tsx';
import './index.css';

// Import your Publishable Key
const PUBLISHABLE_KEY = "pk_test_YWxsb3dpbmctdGVycmFwaW4tNDU0LmNsZXJrLmFjY291bnRzLmRldiQ";

if (false) {
  console.warn("Missing VITE_CLERK_PUBLISHABLE_KEY in .env");
}

class ErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: {children: ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <div style={{padding: '20px', color: 'red', background: 'white', zIndex: 9999, position: 'relative'}}>
        <h1>Something went wrong.</h1>
        <pre>{this.state.error?.toString()}</pre>
        <pre>{this.state.error?.stack}</pre>      
      </div>;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {PUBLISHABLE_KEY ? (
        
          <App />
        
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>
);
