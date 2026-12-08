import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'
import App from './App.tsx'

// Find the HTML element where React will display the application.
const rootElement = document.getElementById('root')

// Stop with a clear error if the root element is missing from index.html.
if (!rootElement) {
  throw new Error('Could not find the root element in index.html.')
}

// Create the React application and render the main App component.
const reactRoot = createRoot(rootElement)

reactRoot.render(
  <StrictMode>
    <App />
  </StrictMode>,
)
