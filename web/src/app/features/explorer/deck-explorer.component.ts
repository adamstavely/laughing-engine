import { Component, ElementRef, OnDestroy, effect, input, viewChild } from '@angular/core';
import { Deck } from '@deck.gl/core';

type DeckInstance = InstanceType<typeof Deck>;
import { OrthographicView } from '@deck.gl/core';
import { ScatterplotLayer } from '@deck.gl/layers';
import type { ExplorerGraphPayload } from '../../data/graph.model';
import { columnarToScatterPoints } from '../../data/explorer-graph';

const CLUSTER_PALETTE: [number, number, number][] = [
  [138, 98, 48],
  [42, 95, 143],
  [107, 71, 160],
  [45, 122, 79],
  [176, 48, 48],
  [160, 92, 32],
  [30, 122, 112],
  [160, 68, 110],
  [80, 80, 120],
  [100, 140, 90],
  [140, 100, 60],
  [90, 110, 130],
];

@Component({
  selector: 'app-deck-explorer',
  standalone: true,
  template: `<div class="deck-host" #host></div>`,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        min-height: 320px;
      }
      .deck-host {
        width: 100%;
        height: 100%;
        position: relative;
        border-radius: 4px;
        overflow: hidden;
      }
    `,
  ],
})
export class DeckExplorerComponent implements OnDestroy {
  readonly payload = input.required<ExplorerGraphPayload>();
  private readonly host = viewChild<ElementRef<HTMLDivElement>>('host');

  private deck: DeckInstance | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      const data = this.payload();
      const el = this.host()?.nativeElement;
      if (!el) return;

      if (!this.deck) {
        this.deck = new Deck({
          parent: el,
          views: new OrthographicView({ flipY: false }),
          initialViewState: {
            target: [0, 0, 0],
            zoom: -0.5,
            minZoom: -4,
            maxZoom: 8,
          },
          controller: true,
          layers: this.buildLayers(data),
        });
        this.resizeObserver = new ResizeObserver(() => this.deck?.setProps({}));
        this.resizeObserver.observe(el);
        return;
      }
      this.deck.setProps({ layers: this.buildLayers(data) });
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.deck?.finalize();
    this.deck = null;
  }

  private buildLayers(data: ExplorerGraphPayload) {
    const points = columnarToScatterPoints(data);
    return [
      new ScatterplotLayer({
        id: 'nodes',
        data: points,
        pickable: true,
        radiusScale: 1,
        radiusMinPixels: 2,
        radiusMaxPixels: 8,
        getPosition: (d: { x: number; y: number }) => [d.x, d.y, 0],
        getRadius: 4,
        getFillColor: (d: { clusterId: number }) => {
          const c = CLUSTER_PALETTE[d.clusterId % CLUSTER_PALETTE.length];
          return [...c, 210];
        },
      }),
    ];
  }
}
