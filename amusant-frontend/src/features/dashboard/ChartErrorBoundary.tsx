import { Component, type ReactNode } from 'react';

export default class ChartErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <div className="chart-empty" role="status">
        No se pudo cargar el gráfico. Consulta «Ver datos por día» o recarga la página.
      </div>;
    }
    return this.props.children;
  }
}
