const SPARKS = [
  { tx: '-36px', ty: '-38px', color: '#6366f1', delay: '0ms', size: '7px' },
  { tx: '0px', ty: '-48px', color: '#22c55e', delay: '20ms', size: '8px' },
  { tx: '36px', ty: '-38px', color: '#f59e0b', delay: '10ms', size: '7px' },
  { tx: '48px', ty: '-8px', color: '#ec4899', delay: '30ms', size: '6px' },
  { tx: '40px', ty: '28px', color: '#38bdf8', delay: '15ms', size: '7px' },
  { tx: '12px', ty: '44px', color: '#a855f7', delay: '25ms', size: '6px' },
  { tx: '-20px', ty: '42px', color: '#22c55e', delay: '10ms', size: '7px' },
  { tx: '-46px', ty: '18px', color: '#facc15', delay: '35ms', size: '6px' },
  { tx: '-48px', ty: '-12px', color: '#f43f5e', delay: '20ms', size: '7px' },
  { tx: '-20px', ty: '-22px', color: '#38bdf8', delay: '90ms', size: '5px' },
  { tx: '22px', ty: '-24px', color: '#facc15', delay: '100ms', size: '5px' },
  { tx: '28px', ty: '14px', color: '#818cf8', delay: '110ms', size: '5px' },
  { tx: '-26px', ty: '16px', color: '#fb7185', delay: '95ms', size: '5px' },
  { tx: '2px', ty: '-30px', color: '#ffffff', delay: '120ms', size: '5px' },
];

export default function FireworksBurst({ compact = false }) {
  return (
    <div
      className={`fireworks-burst ${compact ? 'compact' : ''}`}
      aria-hidden="true"
    >
      <span className="firework-ring" />
      {SPARKS.map((spark, index) => (
        <span
          key={index}
          className="firework-spark"
          style={{
            '--tx': spark.tx,
            '--ty': spark.ty,
            '--spark-color': spark.color,
            '--spark-delay': spark.delay,
            '--spark-size': spark.size,
          }}
        />
      ))}
    </div>
  );
}
