import { collections, linkedTitles, type Note } from "../domain/notes";
type Point = { x: number; y: number };
export class Atlas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private positions = new Map<string, Point>();
  private edges: [string, string][] = [];
  private connected = new Set<string>();
  private width = 0;
  private height = 0;
  private zoom = 1;
  private offset: Point = { x: 0, y: 0 };
  private pointer: {
    x: number;
    y: number;
    startX: number;
    startY: number;
    node?: string;
    moved: boolean;
  } | null = null;
  private observer: ResizeObserver;
  private frame = 0;
  private start = performance.now();
  private running = true;
  private hover: string | null = null;
  private reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  constructor(
    private container: HTMLElement,
    private notes: Note[],
    private selected: string,
    private onSelect: (id: string) => void,
    private query = "",
  ) {
    const byTitle = new Map(
      notes.map((note) => [note.title.toLowerCase(), note.id]),
    );
    const seen = new Set<string>();
    this.connected.add(selected);
    for (const note of notes) {
      for (const title of linkedTitles(note.body)) {
        const otherId = byTitle.get(title.toLowerCase());
        if (!otherId || otherId === note.id) continue;
        const key = [note.id, otherId].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        this.edges.push([note.id, otherId]);
        if (note.id === selected) this.connected.add(otherId);
        if (otherId === selected) this.connected.add(note.id);
      }
    }
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    container.prepend(this.canvas);
    this.ctx = this.canvas.getContext("2d")!;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.canvas.addEventListener("pointerdown", (event) => {
      const p = this.local(event);
      this.pointer = {
        x: p.x,
        y: p.y,
        startX: p.x,
        startY: p.y,
        node: this.hit(p) ?? undefined,
        moved: false,
      };
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      const p = this.local(event);
      if (this.pointer) {
        const dx = p.x - this.pointer.x,
          dy = p.y - this.pointer.y;
        this.pointer.moved ||=
          Math.hypot(p.x - this.pointer.startX, p.y - this.pointer.startY) > 5;
        if (this.pointer.node) {
          const point = this.positions.get(this.pointer.node)!;
          point.x += dx / this.zoom;
          point.y += dy / this.zoom;
        } else {
          this.offset.x += dx;
          this.offset.y += dy;
        }
        this.pointer.x = p.x;
        this.pointer.y = p.y;
      }
      this.hover = this.hit(p);
      this.canvas.style.cursor = this.hover
        ? "pointer"
        : this.pointer
          ? "grabbing"
          : "grab";
    });
    this.canvas.addEventListener("pointerup", () => {
      const select = this.pointer?.node;
      const moved = this.pointer?.moved;
      this.pointer = null;
      if (select && !moved) this.onSelect(select);
    });
    this.canvas.addEventListener("pointercancel", () => {
      this.pointer = null;
    });
    this.canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        this.scale(event.deltaY < 0 ? 1.08 : 0.92);
      },
      { passive: false },
    );
    this.resize();
    this.draw();
  }
  private resize() {
    const rect = this.container.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    const ratio = Math.min(devicePixelRatio, 2);
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!this.positions.size) this.layout();
  }
  private layout() {
    const radiusX = Math.min(this.width * 0.33, 330);
    const radiusY = Math.min(this.height * 0.33, 210);
    this.notes.forEach((note, i) => {
      if (i === 0) {
        this.positions.set(note.id, { x: 0, y: 0 });
        return;
      }
      const angle =
        ((i - 1) / Math.max(1, this.notes.length - 1)) * Math.PI * 2 -
        Math.PI / 2;
      this.positions.set(note.id, {
        x: Math.cos(angle) * radiusX,
        y: Math.sin(angle) * radiusY,
      });
    });
  }
  private local(event: PointerEvent): Point {
    const r = this.canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }
  private screen(point: Point): Point {
    return {
      x: point.x * this.zoom + this.width / 2 + this.offset.x,
      y: point.y * this.zoom + this.height / 2 + this.offset.y,
    };
  }
  private hit(point: Point): string | null {
    for (const note of this.notes) {
      const pos = this.screen(this.positions.get(note.id)!);
      if (
        Math.hypot(pos.x - point.x, pos.y - point.y) <
        (note.id === this.selected ? 24 : 17)
      )
        return note.id;
    }
    return null;
  }
  scale(factor: number) {
    this.zoom = Math.max(0.45, Math.min(2.4, this.zoom * factor));
  }
  reset() {
    this.zoom = 1;
    this.offset = { x: 0, y: 0 };
    this.layout();
  }
  toggle() {
    this.running = !this.running;
    return this.running;
  }
  filter(query: string) {
    this.query = query.toLowerCase();
  }
  private draw = () => {
    const c = this.ctx,
      w = this.width,
      h = this.height;
    const time =
      this.reducedMotion || !this.running
        ? 0
        : (performance.now() - this.start) / 1000;
    c.clearRect(0, 0, w, h);
    // A deterministic star field keeps the composition stable while editing notes.
    for (let i = 0; i < 125; i++) {
      const x = (((i * 173.7 + 29) % 997) / 997) * w;
      const y = (((i * 137.1 + 71) % 991) / 991) * h;
      c.fillStyle = `rgba(184,175,222,${0.1 + (i % 4) * 0.035})`;
      c.beginPath();
      c.arc(x, y, i % 9 === 0 ? 1.2 : 0.65, 0, Math.PI * 2);
      c.fill();
    }
    const center = this.screen({ x: 0, y: 0 });
    c.strokeStyle = "#a99ada0a";
    c.lineWidth = 1;
    for (const r of [110, 210, 305]) {
      c.beginPath();
      c.ellipse(
        center.x,
        center.y,
        r * this.zoom * 1.2,
        r * this.zoom,
        -0.2,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    for (const [index, [from, to]] of this.edges.entries()) {
      const a = this.screen(this.positions.get(from)!);
      const b = this.screen(this.positions.get(to)!);
      const active = from === this.selected || to === this.selected;
      c.strokeStyle = active ? "#a69cdb65" : "#89809f1a";
      c.lineWidth = active ? 1.2 : 0.8;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
      if (active && time) {
        const t = (time * 0.1 + index * 0.13) % 1;
        c.fillStyle = "#d1c8ffb0";
        c.beginPath();
        c.arc(
          a.x + (b.x - a.x) * t,
          a.y + (b.y - a.y) * t,
          1.7,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
    for (const note of this.notes) {
      const p = this.screen(this.positions.get(note.id)!);
      const active = note.id === this.selected,
        hovered = note.id === this.hover;
      const matches =
        !this.query ||
        `${note.title} ${note.tags.join(" ")} ${note.body}`
          .toLowerCase()
          .includes(this.query);
      c.globalAlpha = matches ? 1 : 0.16;
      const color = collections[note.collection].color;
      const radius = active ? 11 : hovered ? 8 : 5.5;
      const glow = c.createRadialGradient(
        p.x,
        p.y,
        0,
        p.x,
        p.y,
        active ? 65 : 32,
      );
      glow.addColorStop(0, color + (active ? "42" : "22"));
      glow.addColorStop(1, color + "00");
      c.fillStyle = glow;
      c.beginPath();
      c.arc(p.x, p.y, active ? 65 : 32, 0, Math.PI * 2);
      c.fill();
      if (active) {
        c.strokeStyle = color + "55";
        c.beginPath();
        c.arc(p.x, p.y, 22 + Math.sin(time * 1.3) * 2, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = color + "18";
        c.beginPath();
        c.arc(p.x, p.y, 34, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = color;
      c.beginPath();
      c.arc(p.x, p.y, radius, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff9";
      c.beginPath();
      c.arc(p.x - 1.5, p.y - 1.5, radius * 0.32, 0, Math.PI * 2);
      c.fill();
      c.font = `${active ? "500 12" : "11"}px system-ui, sans-serif`;
      c.textAlign = "center";
      const maxLength = this.width < 420 ? 16 : 29;
      const title =
        note.title.length > maxLength
          ? note.title.slice(0, maxLength - 2) + "…"
          : note.title;
      const textWidth = c.measureText(title).width;
      c.fillStyle = "#14121ceb";
      c.fillRect(p.x - textWidth / 2 - 5, p.y + radius + 9, textWidth + 10, 19);
      c.fillStyle = active
        ? "#f3efff"
        : this.connected.has(note.id)
          ? "#c8c2d9"
          : "#898394";
      c.fillText(title, p.x, p.y + radius + 23);
      c.globalAlpha = 1;
    }
    this.frame = requestAnimationFrame(this.draw);
  };
  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.canvas.remove();
  }
}
