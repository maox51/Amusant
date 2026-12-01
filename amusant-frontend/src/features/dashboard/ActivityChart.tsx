import { useEffect, useRef } from 'react';
import { init, use as registerECharts, graphic } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { dayLabel, type DailyReading } from './dailyReading';

registerECharts([LineChart, GridComponent, TooltipComponent, CanvasRenderer]);

export default function ActivityChart({ daily }: { daily: DailyReading[] }) {
  const element = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!element.current) return;
    const chart = init(element.current);
    chart.setOption({
      animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      grid: { top: 22, right: 24, bottom: 20, left: 12, containLabel: true },
      tooltip: { trigger: 'axis', confine: true, valueFormatter: (value: unknown) => String(value), axisPointer: { type: 'line' } },
      xAxis: {
        type: 'category', boundaryGap: false, data: daily.map((point) => dayLabel(point.date)),
        axisLine: { lineStyle: { color: '#d6e2e7' } }, axisTick: { show: false },
        axisLabel: { color: '#536c7b', hideOverlap: true, margin: 14 },
      },
      yAxis: {
        type: 'value', minInterval: 1, min: 0, max: daily.every((point) => point.readings === 0) ? 1 : undefined,
        axisLabel: { color: '#536c7b' }, splitLine: { lineStyle: { color: '#e6eef1', type: 'dashed' } },
      },
      series: [{
        name: 'Lecturas', type: 'line', data: daily.map(({ readings }) => readings),
        symbol: 'circle', symbolSize: 8, showSymbol: daily.length <= 7,
        lineStyle: { width: 3, color: '#087d80' }, itemStyle: { color: '#087d80' },
        areaStyle: { color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#3bbdb675' }, { offset: 1, color: '#3bbdb605' },
        ]) },
      }],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element.current);
    return () => { observer.disconnect(); chart.dispose(); };
  }, [daily]);

  return <div ref={element} className="activity-chart" aria-hidden="true" />;
}
