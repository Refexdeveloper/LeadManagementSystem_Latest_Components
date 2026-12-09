import { useMemo, useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import { REGION_FILTER_OPTIONS, resolvePrimaryLeadRegion } from './leadProductFilters.js';

const REGION_COLORS = [
  '#3b82f6', // Chennai
  '#8b5cf6', // Bengaluru
  '#ec4899', // Mumbai
  '#f59e0b', // Hyderabad
  '#10b981', // Delhi NCR
  '#06b6d4',
  '#6366f1',
  '#f97316',
  '#14b8a6',
  '#a855f7',
  '#0ea5e9',
  '#84cc16',
  '#e11d48',
  '#64748b',
];

const KNOWN_REGION_ORDER = REGION_FILTER_OPTIONS.filter((r) => r !== 'All Regions');

function getRegionColor(name, nameToIndex) {
  const index = nameToIndex.get(name);
  return index != null ? REGION_COLORS[index % REGION_COLORS.length] : REGION_COLORS[13];
}

const MOBILE_CHART_MAX = 767;

export default function LeadSourceCharts({ leads }) {
  const canRenderCharts = typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined';
  const isMobile = useMediaQuery(`(max-width: ${MOBILE_CHART_MAX}px)`);
  const totalLeads = Array.isArray(leads) ? leads.length : 0;
  const [selectedRegionName, setSelectedRegionName] = useState(null);
  const donutOuter = isMobile ? 86 : 112;
  const donutInner = isMobile ? 48 : 58;

  const regionData = useMemo(() => {
    const counts = {};
    const list = Array.isArray(leads) ? leads : [];

    list.forEach((lead) => {
      const region = resolvePrimaryLeadRegion(lead);
      const key = region || '(No region)';
      counts[key] = (counts[key] || 0) + 1;
    });

    const uniqueNames = Object.keys(counts);
    const orderedKnown = KNOWN_REGION_ORDER.filter((name) => uniqueNames.includes(name));
    const unknown = uniqueNames
      .filter((name) => !KNOWN_REGION_ORDER.includes(name))
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    const ordered = [...orderedKnown, ...unknown];
    const nameToIndex = new Map(ordered.map((name, i) => [name, i]));

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: getRegionColor(name, nameToIndex),
    }));
  }, [leads]);

  const selectedRegion = regionData.find((s) => s.name === selectedRegionName) || regionData[0];

  useEffect(() => {
    if (!regionData?.length) return;
    if (!selectedRegionName) setSelectedRegionName(regionData[0].name);
  }, [regionData, selectedRegionName]);

  const chartRegionData = useMemo(() => {
    if (!isMobile) return regionData;
    return [...regionData].sort((a, b) => (b.value || 0) - (a.value || 0)).slice(0, 6);
  }, [regionData, isMobile]);

  const renderSliceLabel = useCallback((props) => {
    const { cx, cy, midAngle, outerRadius, index } = props || {};
    if (cx == null || cy == null || midAngle == null || outerRadius == null || index == null) return null;

    const name = regionData?.[index]?.name;
    const value = regionData?.[index]?.value;
    if (!name) return null;

    const RAD = Math.PI / 180;
    const angle = -midAngle * RAD;

    const startRadius = outerRadius;
    const elbowRadius = outerRadius + 18;
    const labelOffsetX = Math.min(150, Math.max(90, String(name).length * 7));

    const startX = cx + startRadius * Math.cos(angle);
    const startY = cy + startRadius * Math.sin(angle);

    const elbowX = cx + elbowRadius * Math.cos(angle);
    const elbowY = cy + elbowRadius * Math.sin(angle);

    const isLeft = Math.cos(angle) < 0;
    const labelX = elbowX + (isLeft ? -labelOffsetX : labelOffsetX);
    const labelY = elbowY;

    return (
      <g>
        <path
          d={`M ${startX} ${startY} L ${elbowX} ${elbowY} L ${labelX} ${labelY}`}
          stroke="#0f172a"
          strokeWidth={1}
          fill="none"
        />
        <circle cx={elbowX} cy={elbowY} r={3} fill="#0f172a" />
        <text
          x={labelX}
          y={labelY}
          textAnchor={isLeft ? 'end' : 'start'}
          dominantBaseline="middle"
          fill="#0f172a"
          fontSize={12}
          fontWeight={700}
        >
          {`${name} (${value})`}
        </text>
      </g>
    );
  }, [regionData]);

  return (
    <section className="mb-0 w-full max-w-full overflow-visible min-w-0">
      <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5">
        <div className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-600 rounded-2xl shadow-xl shadow-indigo-500/25">
          <i className="ri-map-pin-line text-white text-xl"></i>
        </div>
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 bg-clip-text text-transparent">
          Region Analytics
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 w-full max-w-full overflow-visible min-w-0">
        <div className="p-0 overflow-visible min-w-0 w-full max-w-full">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-4 sm:mb-6 flex items-center gap-2">
            <span className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></span>
            Leads by Region
          </h3>
          <div className="flex items-center justify-center mb-4 w-full max-w-full min-w-0 overflow-visible">
            {canRenderCharts ? (
              <div className={`w-full max-w-full min-w-0 mx-auto pr-2 sm:pr-3 md:pr-4 overflow-visible ${isMobile ? 'h-[200px] sm:h-[220px]' : 'h-[280px]'}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart margin={{ top: 6, right: isMobile ? 8 : 92, bottom: 8, left: isMobile ? 8 : 92 }}>
                    <defs>
                      <filter id="donutShadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0f172a" floodOpacity="0.18" />
                      </filter>
                    </defs>
                    <circle cx="50%" cy="50%" r={donutOuter} fill="none" stroke="#e5e7eb" strokeWidth={isMobile ? 8 : 10} opacity="0.75" />
                    <circle cx="50%" cy="50%" r={donutInner - (isMobile ? 5 : 6)} fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
                    <g filter="url(#donutShadow)">
                      <Pie
                        data={chartRegionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={donutInner}
                        outerRadius={donutOuter}
                        paddingAngle={isMobile ? 5 : 6}
                        dataKey="value"
                        animationBegin={0}
                        animationDuration={1000}
                        stroke="#ffffff"
                        strokeWidth={isMobile ? 2 : 3}
                        cornerRadius={isMobile ? 8 : 14}
                        onClick={(data) => {
                          const name = data?.name;
                          if (name) setSelectedRegionName(name);
                        }}
                        label={isMobile ? false : renderSliceLabel}
                        labelLine={false}
                      >
                        {chartRegionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </g>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                        backdropFilter: 'blur(10px)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="w-full h-[280px] rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/70 flex items-center justify-center text-slate-500 text-sm font-medium">
                Pie chart unavailable in this runtime.
              </div>
            )}
          </div>
          {isMobile && chartRegionData.length > 0 ? (
            <ul className="mt-4 w-full max-w-full min-w-0 space-y-2 border-t border-slate-200/80 pt-4">
              {chartRegionData.map((entry) => {
                const active = entry.name === selectedRegionName;
                return (
                  <li key={entry.name} className="w-full min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedRegionName(entry.name)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-xs sm:text-sm min-h-[48px] transition-colors border ${
                        active ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white/90 border-slate-200/90 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                        <span className="font-semibold text-slate-900 break-words whitespace-normal leading-snug">
                          {entry.name}
                        </span>
                      </span>
                      <span className="shrink-0 font-bold text-slate-800 tabular-nums">{entry.value}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-3 p-4 rounded-2xl border border-white/60 bg-white/60 backdrop-blur-xl shadow-inner">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: selectedRegion?.color || '#64748b' }}></span>
                  <p className="text-sm font-bold text-slate-900 truncate min-w-0">
                    {selectedRegion?.name || '—'}
                  </p>
                </div>
                <p className="text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
                  {selectedRegion ? `${selectedRegion.value} leads` : ''}
                </p>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {selectedRegion && totalLeads
                  ? `${((selectedRegion.value / totalLeads) * 100).toFixed(1)}% of all leads`
                  : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
