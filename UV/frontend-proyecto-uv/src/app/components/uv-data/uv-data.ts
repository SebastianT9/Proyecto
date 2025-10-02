import { Component, OnInit } from '@angular/core';
import { UVData } from '../../models/uv-data.model';
import { ApiService } from '../../services/api';
import { Color, ScaleType } from '@swimlane/ngx-charts';
import { LineChartModule } from '@swimlane/ngx-charts';
import { FormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule } from '@angular/material/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { interval } from 'rxjs';
import { startWith, switchMap } from 'rxjs/operators';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';


interface Stats {
  average: number;
  max: number;
  min: number;
  hoursAboveThreshold: number;
}

interface DateRange {
  start: Date | null;
  end: Date | null;
}

@Component({
  
  selector: 'app-uv-data',
  templateUrl: './uv-data.html',
  styleUrls: ['./uv-data.css'],
  imports: [
    CommonModule,
    LineChartModule, 
    DatePipe,
    DecimalPipe,
    FormsModule,
    MatDatepickerModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatNativeDateModule,
    MatSelectModule,    // <-- Agrega esta línea
    MatOptionModule,
     MatIconModule,  // <-- Añade esta línea
    MatButtonModule // <-- Asegúrate que también está importado
  ],
  standalone: true
})
export class UvDataComponent implements OnInit {

   uvLevels = [
    { color: '#4CAF50', name: 'Bajo', range: '0-2' },
    { color: '#FFEB3B', name: 'Moderado', range: '3-5' },
    { color: '#FF9800', name: 'Alto', range: '6-7' },
    { color: '#F44336', name: 'Muy Alto', range: '8-10' },
    { color: '#9C27B0', name: 'Extremo', range: '11+' }
  ]
  
  // Propiedades del gráfico
  
  uvChartData: any[] = [];
  colorScheme: Color = {
    name: 'uv-scale',
    selectable: true,
    group: ScaleType.Ordinal,
    domain: ['#4CAF50', '#FFEB3B', '#FF9800', '#F44336', '#9C27B0']
  
  };

  chartOptions = {
    showXAxis: true,
    showYAxis: true,
    gradient: false,
    showLegend: false,
    showXAxisLabel: true,
    xAxisLabel: 'Fecha/Hora',
    showYAxisLabel: true,
    yAxisLabel: 'Índice UV',
    autoScale: true,
    animations: true
  };

  // Datos y estado
  currentUV: { value: number, riskLevel: string, recommendation: string } | null = null;
  stats: Stats | null = null;
  allData: UVData[] = [];
  filteredData: UVData[] = [];
  
  dateRange: DateRange = {
    start: new Date(new Date().setDate(new Date().getDate() - 7)),
    end: new Date()
  };

  constructor(private apiService: ApiService) {}
  currentStartDate: Date = new Date();
currentEndDate: Date = new Date();
daysToShow = 7; // Cantidad de días a mostrar
timeRangeStart: Date = new Date();
timeRangeEnd: Date = new Date();
hoursToShow: number = 6; // Rango inicial de 6 horas
liveChartData: any[] = [];
historyChartData: any[] = [];
selectedDay: Date | null = null;
availableDays: Date[] = [];
showDailyDetail: boolean = false;

  ngOnInit(): void {
  this.currentEndDate = new Date();
  this.currentStartDate = new Date();
  this.currentStartDate.setDate(this.currentEndDate.getDate() - this.daysToShow);
  
  // Cargar datos históricos
  this.loadUVData();
  
  // Configurar actualización en tiempo real
  interval(60000).pipe(
    startWith(0),
    switchMap(() => this.apiService.getLatestUVData())
  ).subscribe({
    next: (data) => {
      if (data) {
        // Agregar nuevo dato al conjunto de datos en vivo
        this.allData.push(data);
        this.updateLiveData(data);
        
        // Actualizar el dato actual
        this.setCurrentUV(data);
      }
    },
    error: (err) => console.error('Error en actualización en tiempo real:', err)
  });
}

// Nuevo método para actualizar datos en vivo
updateLiveData(newData: UVData): void {
  // Mantener solo los últimos 60 minutos (o el rango que prefieras)
  const oneHourAgo = new Date();
  oneHourAgo.setHours(oneHourAgo.getHours() - 1);
  
  // Filtrar datos para mantener solo los recientes
  const recentData = this.allData.filter(item => 
    new Date(item.timestamp) >= oneHourAgo);
  
  // Procesar para la gráfica en vivo
  this.liveChartData = [{
    name: 'UV en Tiempo Real',
    series: recentData.map(item => ({
      name: new Date(item.timestamp),
      value: item.value,
      extra: this.getUVLevelInfo(item.value)
    }))
  }];
}

moveChartWindow(direction: number): void {
  if (direction === -1) {
    // Mover hacia atrás
    this.currentStartDate.setDate(this.currentStartDate.getDate() - this.daysToShow);
    this.currentEndDate.setDate(this.currentEndDate.getDate() - this.daysToShow);
  } else {
    // Mover hacia adelante (hasta hoy máximo)
    const newEndDate = new Date(this.currentEndDate);
    newEndDate.setDate(newEndDate.getDate() + this.daysToShow);
    
    if (newEndDate <= new Date()) {
      this.currentStartDate.setDate(this.currentStartDate.getDate() + this.daysToShow);
      this.currentEndDate = newEndDate;
    }
  }
  
  this.loadUVData();
}

loadUVData(): void {
  const start = this.currentStartDate.toISOString();
  const end = this.currentEndDate.toISOString();
  
  this.apiService.getUVDataByDate(start, end).subscribe({
    next: (data) => {
      this.allData = data;
      this.extractAvailableDays(data);
      this.applyFilters();
    },
    error: (err) => {
      console.error('Error loading UV data:', err);
    }
  });
}
private extractAvailableDays(data: UVData[]): void {
  const uniqueDays = new Set<string>();
  
  data.forEach(item => {
    const date = new Date(item.timestamp);
    const dateStr = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
    uniqueDays.add(dateStr);
  });
  
  this.availableDays = Array.from(uniqueDays)
    .map(dayStr => new Date(dayStr))
    .sort((a, b) => b.getTime() - a.getTime());
  
  if (this.availableDays.length > 0 && !this.selectedDay) {
    this.selectedDay = this.availableDays[0];
  }
}

// Nuevo método para manejar el cambio de día
onDayChange(): void {
  if (this.selectedDay) {
    this.showDailyDetail = true;
    this.updateHistoryChartForDay(this.selectedDay);
  }
}

// Nuevo método para actualizar la gráfica con datos de un día específico
private updateHistoryChartForDay(day: Date): void {
  const startOfDay = new Date(day);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(day);
  endOfDay.setHours(23, 59, 59, 999);
  
  const dailyData = this.allData.filter(item => {
    const itemDate = new Date(item.timestamp);
    return itemDate >= startOfDay && itemDate <= endOfDay;
  });
  
  this.historyChartData = [{
    name: `Historial UV - ${day.toLocaleDateString()}`,
    series: dailyData.map(item => ({
      name: new Date(item.timestamp),
      value: item.value,
      extra: this.getUVLevelInfo(item.value)
    }))
  }];
}

selectedRange = '1'; // Valor por defecto: 24 horas

// Agrega este método
onRangeChange(): void {
  if (this.selectedRange !== '0') {
    const days = parseInt(this.selectedRange);
    this.dateRange.end = new Date();
    this.dateRange.start = new Date();
    this.dateRange.start.setDate(this.dateRange.end.getDate() - days);
    this.loadUVData();
  }
}

// Modifica applyFilters para manejar ambos casos
applyFilters(): void {
  this.allData.sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  
  this.filteredData = this.allData.filter(item => {
    const itemDate = new Date(item.timestamp);
    return (!this.dateRange.start || itemDate >= this.dateRange.start) &&
           (!this.dateRange.end || itemDate <= this.dateRange.end);
  });

  if (this.selectedRange === '1') {
    const last24Hours = new Date();
    last24Hours.setHours(last24Hours.getHours() - 24);
    this.filteredData = this.filteredData.filter(item => 
      new Date(item.timestamp) >= last24Hours);
  }

  this.processChartData(this.filteredData);
  this.calculateStats();
  
  if (this.filteredData.length > 0) {
    this.setCurrentUV(this.filteredData[this.filteredData.length - 1]);
  }
  
  // Si no estamos mostrando un día específico, actualizar la gráfica de historial completa
  if (!this.showDailyDetail) {
    this.historyChartData = [{
      name: 'Historial UV',
      series: this.filteredData.map(item => ({
        name: new Date(item.timestamp),
        value: item.value,
        extra: this.getUVLevelInfo(item.value)
      }))
    }];
  }
}

calculateStats(): void {
  if (this.filteredData.length === 0) {
    this.stats = null;
    return;
  }

  // Filtrar valores que no sean 0
  const nonZeroValues = this.filteredData
    .map(item => item.value)
    .filter(value => value !== 0);

  // Si no hay datos después de filtrar, establecer stats como null
  if (nonZeroValues.length === 0) {
    this.stats = null;
    return;
  }

  const threshold = 5;
  
  this.stats = {
    average: nonZeroValues.reduce((a, b) => a + b, 0) / nonZeroValues.length,
    max: Math.max(...nonZeroValues),
    min: Math.min(...nonZeroValues),
    hoursAboveThreshold: nonZeroValues.filter(v => v > threshold).length
  };
}
  getUVBackground(): string {
    if (!this.currentUV) return '#f5f5f5';
    const value = this.currentUV.value;
    
    if (value <= 2) return '#4CAF50';
    if (value <= 5) return '#FFEB3B';
    if (value <= 7) return '#FF9800';
    if (value <= 10) return '#F44336';
    return '#9C27B0';
  }

  // Modifica el método processChartData para el historial
private processChartData(data: UVData[]): void {
  this.historyChartData = [{
    name: 'Historial UV',
    series: data.map(item => ({
      name: new Date(item.timestamp),
      value: item.value,
      extra: this.getUVLevelInfo(item.value)
    }))
  }];
}

  private setCurrentUV(data: UVData): void {
    const value = data.value;
    this.currentUV = {
      value,
      ...this.getUVLevelInfo(value)
    };
  }

  setCurrentUVFromChart(event: any): void {
    if (event?.series && event?.value) {
      this.currentUV = {
        value: event.value,
        ...this.getUVLevelInfo(event.value)
      };
    }
  }

  private getUVLevelInfo(value: number): { riskLevel: string, recommendation: string } {
    if (value <= 2) return { 
      riskLevel: 'Bajo', 
      recommendation: 'Protector solar opcional' 
    };
    if (value <= 5) return { 
      riskLevel: 'Moderado', 
      recommendation: 'Usa protector SPF 30+' 
    };
    if (value <= 7) return { 
      riskLevel: 'Alto', 
      recommendation: 'Usa sombrero y protector SPF 50+' 
    };
    if (value <= 10) return { 
      riskLevel: 'Muy Alto', 
      recommendation: 'Evita el sol al mediodía' 
    };
    return { 
      riskLevel: 'Extremo', 
      recommendation: 'Permanece en interiores' 
    };
  }

  getUVCardClass(): string {
    if (!this.currentUV) return 'uv-level-default';
    const value = this.currentUV.value;
    
    if (value <= 2) return 'uv-level-low';
    if (value <= 5) return 'uv-level-moderate';
    if (value <= 7) return 'uv-level-high';
    if (value <= 10) return 'uv-level-veryhigh';
    return 'uv-level-extreme';
  }
}