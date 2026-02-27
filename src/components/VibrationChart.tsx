import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface VibrationChartProps {
  data: number[];
  samplingRate: number;
}

export const VibrationChart: React.FC<VibrationChartProps> = ({ data, samplingRate }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;
    const margin = { top: 10, right: 10, bottom: 20, left: 40 };

    svg.selectAll("*").remove();

    const x = d3.scaleLinear()
      .domain([0, data.length - 1])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
      .domain([-2, 2]) // Acceleration in m/s^2, typical vibrations are small
      .range([height - margin.bottom, margin.top]);

    const line = d3.line<number>()
      .x((_, i) => x(i))
      .y(d => y(d))
      .curve(d3.curveMonotoneX);

    svg.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#10b981")
      .attr("stroke-width", 2)
      .attr("d", line as any);

    // Grid lines
    svg.append("g")
      .attr("transform", `translate(0,${y(0)})`)
      .call(d3.axisBottom(x).ticks(0).tickSize(0))
      .attr("opacity", 0.2);

    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5))
      .call(g => g.select(".domain").remove());

  }, [data]);

  return (
    <div className="w-full h-48 bg-black/5 rounded-xl overflow-hidden border border-black/5">
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};
