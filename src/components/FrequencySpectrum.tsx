import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface FrequencySpectrumProps {
  magnitudes: Float32Array;
  maxFreq: number;
}

export const FrequencySpectrum: React.FC<FrequencySpectrumProps> = ({ magnitudes, maxFreq }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || magnitudes.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;
    const margin = { top: 10, right: 10, bottom: 30, left: 40 };

    svg.selectAll("*").remove();

    const x = d3.scaleLinear<number, number>()
      .domain([0, maxFreq])
      .range([margin.left, width - margin.right]);

    let maxMagnitude = 0;
    for (let i = 0; i < magnitudes.length; i++) {
      if (magnitudes[i] > maxMagnitude) maxMagnitude = magnitudes[i];
    }
    const y = d3.scaleLinear<number, number>()
      .domain([0, maxMagnitude || 1] as number[])
      .range([height - margin.bottom, margin.top]);

    const area = d3.area<number>()
      .x((_, i) => x((i / magnitudes.length) * maxFreq))
      .y0(height - margin.bottom)
      .y1(d => y(d))
      .curve(d3.curveMonotoneX);

    svg.append("path")
      .datum(Array.from(magnitudes) as number[])
      .attr("fill", "rgba(16, 185, 129, 0.2)")
      .attr("stroke", "#10b981")
      .attr("stroke-width", 2)
      .attr("d", area as any);

    // X Axis
    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat(d => `${d}Hz`));

    // Y Axis
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(3))
      .call(g => g.select(".domain").remove());

  }, [magnitudes, maxFreq]);

  return (
    <div className="w-full h-64 bg-black/5 rounded-xl overflow-hidden border border-black/5">
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};
