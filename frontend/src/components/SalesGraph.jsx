import React, { useState, useEffect, useRef } from 'react';
import Chart from 'react-apexcharts';
import api from "../api/axios";
import LoadingAnimation from './LoadingAnimation';

const SalesGraph = ({ range = 'last_month' }) => {
  const chartContainerRef = useRef(null);
  const lastWidthRef = useRef(0);
  const [chartWidth, setChartWidth] = useState(null);
  const [chartData, setChartData] = useState({
    sales: [],
    expenses: [],
    categories: [],
    lastUpdated: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    let resizeTimer = null;

    const syncChartWidth = (measuredWidth) => {
      const nextWidth = Math.floor(measuredWidth);
      if (nextWidth > 0 && nextWidth !== lastWidthRef.current) {
        lastWidthRef.current = nextWidth;
        setChartWidth(nextWidth);
        window.dispatchEvent(new Event('resize'));
      }
    };

    // Capture exact initial container width on mount
    if (container.clientWidth > 0) {
      const initialWidth = Math.floor(container.clientWidth);
      lastWidthRef.current = initialWidth;
      setChartWidth(initialWidth);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.floor(entry.contentRect.width);
      if (nextWidth <= 0 || nextWidth === lastWidthRef.current) return;

      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncChartWidth(nextWidth);
      }, 200);
    });

    observer.observe(container);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      observer.disconnect();
    };
  }, [loading, error]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Use the dynamic endpoint with range parameter
        const response = await api.get('/dashboard-graph', {
          params: { range: range }
        });
        
        if (!response.data) {
          throw new Error('No data received from API');
        }
        
        const data = response.data;
        
        // Transform the data for the chart
        const transformedData = {
          sales: data.monthlyData.map(item => item.sales),
          expenses: data.monthlyData.map(item => item.expenses),
          categories: data.monthlyData.map(item => item.label),
          lastUpdated: new Date(data.updatedAt).toLocaleString()
        };
        
        setChartData(transformedData);
        setLoading(false);
      } catch (err) {
        setError(err.message || 'An error occurred while fetching graph data');
        setLoading(false);
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [range]); // Re-fetch when range changes

  const options = {
    series: [{
      name: 'Sales',
      data: chartData.sales,
      color: '#0d00c7'
    }, {
      name: 'Expenses',
      data: chartData.expenses,
      color: '#000540'
    }],
    chart: {
      type: 'bar',
      height: 400,
      width: chartWidth || '100%',
      redrawOnParentResize: true,
      redrawOnWindowResize: true,
      toolbar: {
        show: true,
        tools: {
          download: true,
          selection: true,
          zoom: true,
          zoomin: true,
          zoomout: true,
          pan: true,
          reset: true
        }
      },
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
        dynamicAnimation: {
          enabled: true,
          speed: 200
        }
      }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '75%',
        endingShape: 'rounded',
        dataLabels: {
          position: 'top'
        }
      },
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      show: true,
      width: 2,
