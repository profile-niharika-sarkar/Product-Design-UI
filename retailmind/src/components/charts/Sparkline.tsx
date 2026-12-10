import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { chartMs } from '@/motion/tokens.ts';
import { viz } from '@/theme/colors.ts';

export function Sparkline({ values, color = viz.series, height = 36, id }: { values: number[]; color?: string; height?: number; id: string }) {
  const animate = useAnimationsEnabled();
  const data = values.map((v, i) => ({ i, v }));
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
          <defs>
            <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#spark-${id})`} dot={false} isAnimationActive={animate} animationDuration={chartMs} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
