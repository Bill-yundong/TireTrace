import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import type { SensorData, Alert, TireMetadata } from '../types';

export async function exportPDF(
  containerEl: HTMLElement,
  title: string = 'TireTrace 数据分析报告'
): Promise<void> {
  const canvas = await html2canvas(containerEl, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
  });

  const imgData = canvas.toDataURL('image/png');
  const imgWidth = canvas.width;
  const imgHeight = canvas.height;

  const pdfWidth = 297;
  const pdfHeight = 210;
  const margin = 15;

  const pdf = new jsPDF({
    orientation: imgWidth > imgHeight ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const isLandscape = imgWidth > imgHeight;
  const pageW = isLandscape ? pdfWidth : pdfHeight;
  const pageH = isLandscape ? pdfHeight : pdfWidth;

  pdf.setFontSize(16);
  pdf.text(title, margin, margin + 5);
  pdf.setFontSize(9);
  pdf.text(`生成时间: ${new Date().toLocaleString('zh-CN')}`, margin, margin + 12);

  const contentW = pageW - margin * 2;
  const contentH = pageH - margin * 2 - 20;
  const scale = Math.min(contentW / imgWidth, contentH / imgHeight);
  const drawW = imgWidth * scale;
  const drawH = imgHeight * scale;

  pdf.addImage(imgData, 'PNG', margin, margin + 18, drawW, drawH);
  pdf.save(`TireTrace_报告_${formatDateForFile()}.pdf`);
}

export function exportExcel(
  sensorData: SensorData[],
  alerts: Alert[],
  tireMetadata: TireMetadata[],
): void {
  const wb = XLSX.utils.book_new();

  const sensorRows = sensorData
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5000)
    .map(d => ({
      '时间': new Date(d.timestamp).toLocaleString('zh-CN'),
      '轮胎ID': d.tireId,
      '车辆ID': d.vehicleId,
      '车队ID': d.fleetId,
      '胎压(kPa)': Number(d.pressure.toFixed(1)),
      '温度(°C)': Number(d.temperature.toFixed(1)),
      '电量(%)': Number(d.batteryLevel.toFixed(1)),
      '信号强度(%)': Number(d.signalStrength.toFixed(1)),
    }));
  const ws1 = XLSX.utils.json_to_sheet(sensorRows);
  ws1['!cols'] = [
    { wch: 20 }, { wch: 25 }, { wch: 15 },
    { wch: 12 }, { wch: 12 }, { wch: 10 },
    { wch: 10 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, '传感器数据');

  const alertRows = alerts
    .sort((a, b) => b.timestamp - a.timestamp)
    .map(a => ({
      '时间': new Date(a.timestamp).toLocaleString('zh-CN'),
      '级别': levelLabel(a.level),
      '类型': typeLabel(a.type),
      '信息': a.message,
      '轮胎ID': a.tireId,
      '车辆ID': a.vehicleId,
      '当前值': a.value,
      '阈值': a.threshold,
      '已确认': a.acknowledged ? '是' : '否',
    }));
  const ws2 = XLSX.utils.json_to_sheet(alertRows);
  ws2['!cols'] = [
    { wch: 20 }, { wch: 8 }, { wch: 10 },
    { wch: 30 }, { wch: 25 }, { wch: 15 },
    { wch: 10 }, { wch: 10 }, { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, '预警明细');

  const tireRows = tireMetadata.map(t => ({
    '轮胎ID': t.tireId,
    '车辆ID': t.vehicleId,
    '位置': t.position,
    '品牌': t.brand,
    '型号': t.model,
    '生产日期': t.manufactureDate,
    '已行驶(km)': t.currentKm,
    '预期寿命(km)': t.expectedLifespanKm,
    '使用率(%)': Number(((t.currentKm / t.expectedLifespanKm) * 100).toFixed(1)),
    '状态': statusLabel(t.status),
  }));
  const ws3 = XLSX.utils.json_to_sheet(tireRows);
  ws3['!cols'] = [
    { wch: 25 }, { wch: 15 }, { wch: 6 },
    { wch: 10 }, { wch: 20 }, { wch: 12 },
    { wch: 12 }, { wch: 14 }, { wch: 10 },
    { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, ws3, '轮胎生命周期');

  XLSX.writeFile(wb, `TireTrace_报表_${formatDateForFile()}.xlsx`);
}

function formatDateForFile(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
}

function levelLabel(level: string): string {
  const map: Record<string, string> = {
    emergency: '紧急',
    critical: '严重',
    warning: '警告',
    normal: '正常',
  };
  return map[level] || level;
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    low_pressure: '低压',
    high_pressure: '高压',
    low_temperature: '低温',
    high_temperature: '高温',
    rapid_leak: '快速漏气',
    battery_low: '电量低',
  };
  return map[type] || type;
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: '使用中',
    maintenance: '维保中',
    replacement_due: '待更换',
    retired: '已退役',
  };
  return map[status] || status;
}
