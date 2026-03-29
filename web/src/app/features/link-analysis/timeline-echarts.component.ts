import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import * as echarts from 'echarts';
import type { Edge } from '../../data/graph.model';
import { WorkspaceStoreService } from '../../core/state/workspace-store.service';
import { COLOR_AXIS_LABEL, COLOR_EDGE_SELECTED, COLOR_NODE_DEFAULT } from '../../data/graph-colors';

/** datazoom fires many times per second while dragging — debounce store updates to avoid Sigma/FA2 storms. */
const TIME_RANGE_DEBOUNCE_MS = 150;

@Component({
  selector: 'app-timeline-echarts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="tl-host" #host></div>`,
  styles: [
    `
      :host {
        display: block;
        height: 130px;
        border-top: 1px solid var(--border);
        background: var(--bg-deep);
      }
      .tl-host {
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class TimelineEchartsComponent implements AfterViewInit, OnDestroy {
  readonly edges = input.required<Edge[]>();
  private readonly host = viewChild<ElementRef<HTMLDivElement>>('host');
  private readonly workspace = inject(WorkspaceStoreService);

  private chart: echarts.ECharts | null = null;
  private timeRangeDebounce: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      this.edges();
      this.workspace.timelineSlice();
      if (this.chart) this.render();
    });
  }

  ngAfterViewInit(): void {
    const el = this.host()?.nativeElement;
    if (!el) return;
    this.chart = echarts.init(el, undefined, { renderer: 'canvas' });
    this.render();
    window.addEventListener('resize', this.onResize);
  }

  ngOnDestroy(): void {
    if (this.timeRangeDebounce != null) {
      clearTimeout(this.timeRangeDebounce);
      this.timeRangeDebounce = null;
    }
    window.removeEventListener('resize', this.onResize);
    this.chart?.dispose();
    this.chart = null;
  }

  private readonly onResize = () => this.chart?.resize();

  private render(): void {
    if (!this.chart) return;
    const edges = this.edges();
    const tl = this.workspace.timelineSlice();
    const t0 = tl?.timeStart ?? 2017;
    const t1 = tl?.timeEnd ?? 2024;
    const sel = tl?.selectedEdge;

    const pts = edges
      .filter((e) => e.year != null)
      .map((e) => {
        const x = e.year! + (e.month ?? 0) / 12;
        return [x, 0.5, e.id] as [number, number, string];
      });

    this.chart.setOption({
      animation: false,
      grid: { left: 48, right: 24, top: 16, bottom: 28 },
      xAxis: {
        type: 'value',
        min: 2017,
        max: 2024,
        splitLine: { show: false },
        axisLabel: { fontFamily: 'JetBrains Mono', fontSize: 9, color: COLOR_AXIS_LABEL },
      },
      yAxis: { type: 'value', show: false, min: 0, max: 1 },
      dataZoom: [
        {
          type: 'slider',
          filterMode: 'none',
          start: ((t0 - 2017) / (2024 - 2017)) * 100,
          end: ((t1 - 2017) / (2024 - 2017)) * 100,
          height: 18,
          bottom: 4,
        },
      ],
      series: [
        {
          type: 'scatter',
          symbolSize: 6,
          data: pts.map(([x, y, id]) => ({
            value: [x, y],
            edgeId: id,
            itemStyle: {
              color: id === sel ? COLOR_EDGE_SELECTED : COLOR_NODE_DEFAULT,
            },
            symbolSize: id === sel ? 8 : 5,
          })),
        },
      ],
    });

    this.chart.off('click');
    this.chart.on('click', (params: unknown) => {
      const d = params as { data?: { edgeId?: string } };
      const id = d.data?.edgeId;
      if (id) this.workspace.api.getState().selectEdge(id);
    });

    this.chart.off('datazoom');
    this.chart.on('datazoom', () => {
      const opt = this.chart?.getOption() as {
        dataZoom?: Array<{ start?: number; end?: number }>;
      };
      const dz = opt?.dataZoom?.[0];
      if (!dz || dz.start == null || dz.end == null) return;
      const span = 2024 - 2017;
      const start = 2017 + (dz.start / 100) * span;
      const end = 2017 + (dz.end / 100) * span;
      if (this.timeRangeDebounce != null) clearTimeout(this.timeRangeDebounce);
      this.timeRangeDebounce = setTimeout(() => {
        this.timeRangeDebounce = null;
        this.workspace.api.getState().setTimeRange(start, end);
      }, TIME_RANGE_DEBOUNCE_MS);
    });
  }
}
