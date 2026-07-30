import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { Toaster } from 'sonner'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-center"
      theme="dark"
      toastOptions={{
        style: {
          background: 'hsl(240 10% 8%)',
          border: '1px solid hsl(240 4% 16%)',
          color: 'hsl(0 0% 98%)',
        },
      }}
    />
  </React.StrictMode>,
)
