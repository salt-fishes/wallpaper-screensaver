const CELLS = [
  { x: 0.06, y: 0.12, align: 'left' },
  { x: 0.5, y: 0.12, align: 'center' },
  { x: 0.94, y: 0.12, align: 'right' },
  { x: 0.06, y: 0.5, align: 'left' },
  { x: 0.5, y: 0.5, align: 'center' },
  { x: 0.94, y: 0.5, align: 'right' },
  { x: 0.06, y: 0.88, align: 'left' },
  { x: 0.5, y: 0.88, align: 'center' },
  { x: 0.94, y: 0.88, align: 'right' },
];

export default function PositionGrid({ position, align, onChange }) {
  const pos = position || { x: 0.5, y: 0.5 };

  return (
    <div className="position-grid" role="group" aria-label="时钟位置">
      {CELLS.map((cell) => {
        const active =
          align === cell.align &&
          Math.abs(pos.x - cell.x) < 0.09 &&
          Math.abs(pos.y - cell.y) < 0.09;
        return (
          <button
            key={`${cell.x}-${cell.y}`}
            className={`position-cell ${active ? 'active' : ''}`}
            onClick={() => onChange(cell, cell.align)}
            title={`${cell.align === 'left' ? '左' : cell.align === 'right' ? '右' : '中'} · ${cell.y < 0.3 ? '上' : cell.y > 0.7 ? '下' : '中'}`}
            aria-label={`位置 ${cell.align} ${cell.y}`}
          >
            <span className="position-cell-dot" />
          </button>
        );
      })}
    </div>
  );
}
