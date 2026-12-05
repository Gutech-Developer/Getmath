"use client";

import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  formatJangkauanFullDate,
  formatJangkauanNumber,
  formatJangkauanShortDate,
} from "@/mocks/jangkauanSistem";
import type { JangkauanDailyPoint } from "@/types/jangkauanSistem";

export function JangkauanTrendChart({
  data,
}: {
  data: JangkauanDailyPoint[];
}) {
  const chartData = data.map((point) => ({
    ...point,
    label: formatJangkauanShortDate(point.date),
    fullLabel: formatJangkauanFullDate(point.date),
  }));

  return (
    <div className="h-[300px] w-full" aria-label="Grafik tren siswa selesai">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 24, right: 12, left: 12, bottom: 0 }}
        >
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#9CA3AF" }}
            dy={8}
            interval={chartData.length > 12 ? "preserveStartEnd" : 0}
            minTickGap={12}
          />
          <Tooltip
            cursor={{ fill: "rgba(31, 35, 117, 0.04)" }}
            formatter={(value) => [
              `${formatJangkauanNumber(Number(value))} siswa`,
              "Siswa selesai",
            ]}
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.fullLabel ?? ""
            }
            contentStyle={{
              borderRadius: 10,
              border: "1px solid #E5E7EB",
              fontSize: 12,
            }}
          />
          <Bar
            dataKey="count"
            fill="#1F2375"
            radius={[2, 2, 0, 0]}
            maxBarSize={40}
          >
            <LabelList
              dataKey="count"
              position="top"
              style={{ fontSize: 11, fill: "#1F2375" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function JangkauanDailyTable({
  data,
  total,
}: {
  data: JangkauanDailyPoint[];
  total: number;
}) {
  return (
    <div className="max-h-[360px] overflow-y-auto thinnest-scrollbar">
      <table className="w-full text-sm">
        <caption className="sr-only">
          Rincian siswa selesai per tanggal
        </caption>
        <thead className="sticky top-0 bg-lottie-teal/5">
          <tr>
            <th
              scope="col"
              className="px-3 py-2 text-left text-xs font-semibold text-lottie-teal"
            >
              Tanggal selesai
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-right text-xs font-semibold text-lottie-teal"
            >
              Siswa selesai
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr
              key={point.date}
              className="border-t border-lottie-teal/10 transition hover:bg-lottie-teal/5"
            >
              <td className="px-3 py-2 text-xs text-[#4B5563]">
                {formatJangkauanFullDate(point.date)}
              </td>
              <td className="px-3 py-2 text-right text-xs text-[#4B5563]">
                {formatJangkauanNumber(point.count)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-lottie-teal/15">
            <td className="px-3 py-2 text-xs font-semibold text-lottie-teal">
              Total periode
            </td>
            <td className="px-3 py-2 text-right text-xs font-semibold text-lottie-teal">
              {formatJangkauanNumber(total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
