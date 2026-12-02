import { defineMermaidSetup } from '@slidev/types'

// Dark Mermaid diagrams in Harness colors. Use classDef in a diagram for per-node accents.
export default defineMermaidSetup(() => ({
  theme: 'base',
  themeVariables: {
    darkMode: true,
    background: 'transparent',
    fontFamily: 'Geist, system-ui, sans-serif',
    fontSize: '18px',
    primaryColor: '#151a24',
    primaryBorderColor: '#00ade4',
    primaryTextColor: '#eef1f5',
    secondaryColor: '#1e293b',
    tertiaryColor: '#0b0d12',
    lineColor: '#5b6b82',
    textColor: '#eef1f5',
    clusterBkg: 'rgba(0,173,228,0.06)',
    clusterBorder: '#2a3446',
    edgeLabelBackground: '#0b0d12',
  },
  flowchart: { curve: 'basis', padding: 14, htmlLabels: true },
}))
