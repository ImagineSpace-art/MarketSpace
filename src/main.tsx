import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'
import App from './App.tsx'

// Find the HTML element where the React application will be displayed.
const rootElement = document.getElementById('root')

// Stop with a clear error if the HTML page does not contain the root element.
if (!rootElement) {
  throw new Error('Could not find the root element in the HTML page.')
}

// Create the React application and display it inside the root element.
const root = createRoot(rootElement)

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)
