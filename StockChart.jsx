import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const money = (value) => `$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default function StockChart({ data = [] }) {
  if (!data.length) return <div className="chart-empty">Price history will appear here.</div>;
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs><linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b8f36b" stopOpacity={0.28} /><stop offset="95%" stopColor="#b8f36b" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="#28352c" vertical={false} />
          <XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} tickLine={false} axisLine={false} minTickGap={30} />
          <YAxis domain={["auto", "auto"]} tickFormatter={(value) => `$${value}`} tickLine={false} axisLine={false} width={66} />
          <Tooltip contentStyle={{ background: "#18221b", border: "1px solid #35443a", borderRadius: 12 }} formatter={(value) => [money(value), "Close"]} labelStyle={{ color: "#b3c0b5" }} />
          <Area type="monotone" dataKey="close" stroke="#b8f36b" strokeWidth={2} fill="url(#priceFill)" dot={false} activeDot={{ r: 4, fill: "#b8f36b" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
