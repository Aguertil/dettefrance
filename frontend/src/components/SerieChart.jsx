import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { periode, valeurSerie } from '../data/format';

function Infobulle({ active, payload, unite }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={{ background: '#fff', border: '2px solid #000', padding: '8px 10px', fontFamily: 'var(--titre)' }}>
      <strong>{periode(p.date)}</strong>
      <div>{valeurSerie(p.valeur, unite)}</div>
    </div>
  );
}

export default function SerieChart({ serie }) {
  return (
    <div style={{ width: '100%', height: 360 }}>
      <ResponsiveContainer>
        <LineChart data={serie.points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e3e3e3" />
          <XAxis dataKey="date" tickFormatter={(d) => d.slice(0, 4)} minTickGap={44} tickLine={false} axisLine={{ stroke: '#000' }} tick={{ fill: '#000', fontSize: 13, fontFamily: 'Archivo' }} />
          <YAxis width={64} domain={['auto', 'auto']} tickFormatter={(v) => v.toLocaleString('fr-FR', { notation: v > 1e6 ? 'compact' : 'standard' })} tickLine={false} axisLine={false} tick={{ fill: '#5c5c5c', fontSize: 13, fontFamily: 'Archivo' }} />
          <Tooltip content={<Infobulle unite={serie.unite} />} cursor={{ stroke: '#000' }} />
          <Line dataKey="valeur" stroke="#d4211b" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
