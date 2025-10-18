'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { formatDate, formatTemperature } from '@/lib/utils/format';
import { FileText, Download, Calendar, CheckCircle, AlertCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('Daily Report');
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('All Locations');
  const [fridgeType, setFridgeType] = useState('All Types');
  const [showExceptionsOnly, setShowExceptionsOnly] = useState(false);
  const [reportData, setReportData] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalReadings: 0,
    normalReadings: 0,
    outOfRange: 0,
    complianceRate: 0,
  });
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseClient();

  useEffect(() => {
    generateReportPreview();
  }, [fromDate, toDate, showExceptionsOnly, location, fridgeType]);

  const generateReportPreview = async () => {
    setLoading(true);

    try {
      let query = supabase
        .from('temperature_readings')
        .select('*, fridge:fridges(name, location, type, min_temp, max_temp)')
        .gte('recorded_at', `${fromDate}T00:00:00`)
        .lte('recorded_at', `${toDate}T23:59:59`)
        .order('recorded_at', { ascending: false });

      const { data } = await query;

      if (data) {
        let filteredData = data;

        // Filter by exceptions only
        if (showExceptionsOnly) {
          filteredData = filteredData.filter((reading: any) => {
            const fridge = reading.fridge;
            return (
              reading.temperature < fridge.min_temp ||
              reading.temperature > fridge.max_temp
            );
          });
        }
        
        // Filter by location
        if (location !== 'All Locations') {
          filteredData = filteredData.filter((reading: any) => {
            return reading.fridge.location === location;
          });
        }
        
        // Filter by fridge type
        if (fridgeType !== 'All Types') {
          filteredData = filteredData.filter((reading: any) => {
            return reading.fridge.type === fridgeType;
          });
        }

        setReportData(filteredData);

        // Calculate stats
        const total = data.length;
        const outOfRange = data.filter((reading: any) => {
          const fridge = reading.fridge;
          return (
            reading.temperature < fridge.min_temp ||
            reading.temperature > fridge.max_temp
          );
        }).length;
        const normal = total - outOfRange;
        const compliance = total > 0 ? Math.round((normal / total) * 100) : 0;

        setStats({
          totalReadings: total,
          normalReadings: normal,
          outOfRange,
          complianceRate: compliance,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(18);
    doc.text('Fridge Temperature Report', 14, 20);

    doc.setFontSize(10);
    doc.text(`Report Type: ${reportType}`, 14, 30);
    doc.text(`Date Range: ${formatDate(fromDate)} to ${formatDate(toDate)}`, 14, 36);
    doc.text(`Generated: ${formatDate(new Date().toISOString())}`, 14, 42);

    // Summary Stats
    doc.setFontSize(12);
    doc.text('Summary Statistics', 14, 52);

    const summaryData = [
      ['Total Readings', stats.totalReadings.toString()],
      ['Normal Readings', stats.normalReadings.toString()],
      ['Out of Range', stats.outOfRange.toString()],
      ['Compliance Rate', `${stats.complianceRate}%`],
    ];

    autoTable(doc, {
      startY: 56,
      head: [['Metric', 'Value']],
      body: summaryData,
      theme: 'grid',
      headStyles: { fillColor: [31, 41, 55] },
    });

    // Readings Table
    doc.setFontSize(12);
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.text('Temperature Readings', 14, finalY);

    const tableData = reportData.map((reading: any) => {
      const fridge = reading.fridge;
      const isOutOfRange =
        reading.temperature < fridge.min_temp ||
        reading.temperature > fridge.max_temp;

      return [
        formatDate(reading.recorded_at, 'MMM dd, HH:mm'),
        fridge.name,
        fridge.location,
        fridge.type,
        formatTemperature(reading.temperature),
        `${fridge.min_temp}°C to ${fridge.max_temp}°C`,
        isOutOfRange ? 'Out of Range' : 'Normal',
      ];
    });

    autoTable(doc, {
      startY: finalY + 4,
      head: [['Date & Time', 'Fridge', 'Location', 'Type', 'Temperature', 'Range', 'Status']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [31, 41, 55] },
      styles: { fontSize: 8 },
      columnStyles: {
        6: {
          cellWidth: 25,
        },
      },
      didParseCell: (data: any) => {
        if (data.column.index === 6 && data.cell.text[0] === 'Out of Range') {
          data.cell.styles.textColor = [239, 68, 68];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // Save PDF
    const fileName = `fridge-report-${fromDate}-to-${toDate}.pdf`;
    doc.save(fileName);
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-1">Reports & Analytics</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Generate and export temperature monitoring reports (up to 5 years of data)
        </p>
      </div>

      {/* Report Generation Form */}
      <div className="bg-card rounded-lg shadow-sm border border-border p-4 md:p-6">
        <div className="mb-4 md:mb-6">
          <h2 className="text-base md:text-lg font-semibold text-foreground mb-1">Generate Report</h2>
          <p className="text-xs md:text-sm text-muted-foreground">
            Configure and generate custom temperature reports for auditing purposes
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mb-4 md:mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option>Daily Report</option>
              <option>Weekly Report</option>
              <option>Monthly Report</option>
            </select>
            <p className="text-xs text-muted-foreground mt-1">Up to 5 years ago</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
            <p className="text-xs text-muted-foreground mt-1">Maximum range: 5 years</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Location</label>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option>All Locations</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Fridge Type</label>
            <select
              value={fridgeType}
              onChange={(e) => setFridgeType(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option>All Types</option>
              <option>Display</option>
              <option>Freezer</option>
              <option>Cold Room</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showExceptionsOnly}
                onChange={(e) => setShowExceptionsOnly(e.target.checked)}
                className="w-4 h-4 text-primary border-input rounded focus:ring-primary"
              />
              <span className="text-sm text-foreground">Show exceptions only</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            onClick={generateReportPreview}
            disabled={loading}
            className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <FileText className="w-4 h-4" />
            <span>{loading ? 'Generating...' : 'Generate Report'}</span>
          </button>

          <button
            onClick={exportToPDF}
            disabled={reportData.length === 0}
            className="flex items-center justify-center space-x-2 px-4 py-2.5 border border-border text-foreground rounded-md hover:bg-accent transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <Download className="w-4 h-4" />
            <span>Export to PDF</span>
          </button>
        </div>
      </div>

      {/* Report Preview */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <div className="p-4 md:p-6 border-b border-border">
          <h2 className="text-base md:text-lg font-semibold text-foreground mb-1">Report Preview</h2>
          <p className="text-xs md:text-sm text-muted-foreground">{reportData.length} reading{reportData.length !== 1 ? 's' : ''} found for the selected criteria</p>
        </div>

        {/* Summary Stats - Simplified to match screenshot */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 p-4 md:p-6 border-b border-border">
          <div className="text-center p-3 md:p-4 bg-accent/50 rounded-lg">
            <div className="flex flex-col items-center justify-center gap-1">
              <Calendar className="w-5 h-5 md:w-6 md:h-6 text-blue-600 dark:text-blue-400" />
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Total Readings</p>
              <p className="text-xl md:text-2xl font-bold text-foreground">{stats.totalReadings}</p>
            </div>
          </div>
          <div className="text-center p-3 md:p-4 bg-accent/50 rounded-lg">
            <div className="flex flex-col items-center justify-center gap-1">
              <CheckCircle className="w-5 h-5 md:w-6 md:h-6 text-green-600 dark:text-green-400" />
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Normal Readings</p>
              <p className="text-xl md:text-2xl font-bold text-green-600 dark:text-green-400">{stats.normalReadings}</p>
            </div>
          </div>
          <div className="text-center p-3 md:p-4 bg-accent/50 rounded-lg">
            <div className="flex flex-col items-center justify-center gap-1">
              <AlertCircle className="w-5 h-5 md:w-6 md:h-6 text-red-600 dark:text-red-400" />
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Out of Range</p>
              <p className="text-xl md:text-2xl font-bold text-red-600 dark:text-red-400">{stats.outOfRange}</p>
            </div>
          </div>
          <div className="text-center p-3 md:p-4 bg-accent/50 rounded-lg">
            <div className="flex flex-col items-center justify-center gap-1">
              <FileText className="w-5 h-5 md:w-6 md:h-6 text-blue-600 dark:text-blue-400" />
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Compliance Rate</p>
              <p className="text-xl md:text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.complianceRate}%</p>
            </div>
          </div>
        </div>

        {/* Readings Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-accent/50">
              <tr>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Date & Time</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Fridge</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Location</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Temperature</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Range</th>
                <th scope="col" className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10">
                    <p className="text-muted-foreground">Loading report data...</p>
                  </td>
                </tr>
              ) : reportData.length > 0 ? (
                reportData.map((reading: any) => {
                  const fridge = reading.fridge;
                  const isOutOfRange =
                    reading.temperature < fridge.min_temp ||
                    reading.temperature > fridge.max_temp;

                  return (
                    <tr key={reading.id} className="hover:bg-accent/30 transition-colors">
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm text-foreground">{formatDate(reading.recorded_at, 'MMM dd, HH:mm')}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm text-foreground">{fridge.name}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm text-foreground">{fridge.location}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm text-foreground">{fridge.type}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm font-medium text-foreground">{formatTemperature(reading.temperature)}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm text-muted-foreground">{`${fridge.min_temp}°C to ${fridge.max_temp}°C`}</td>
                      <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm">
                        <span className={`px-2 py-1 inline-flex text-xs font-semibold rounded-full ${
                          isOutOfRange
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                            : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                        }`}>
                          {isOutOfRange ? 'Out of Range' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-10 md:py-16">
                    <FileText className="mx-auto h-10 w-10 md:h-12 md:w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No data available</h3>
                    <p className="mt-1 text-xs md:text-sm text-muted-foreground">There is no data to display for the selected criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
