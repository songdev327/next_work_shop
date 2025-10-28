'use client';

import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Chart as ChartJS } from 'chart.js/auto';
import Swal from 'sweetalert2';
import axios, { AxiosError } from 'axios';
import config from '@/app/config';



type DayIncome = { date: string; amount: number };
type MonthIncome = { month: string; amount: number };
type SumPerDayRes = { results: DayIncome[] };
type SumPerMonthRes = { results: MonthIncome[] };

export default function Dashboard() {
  const [incomePerDays, setIncomePerDays] = useState<DayIncome[]>([]);
  const [incomePerMonths, setIncomePerMonths] = useState<MonthIncome[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [monthName] = useState<string[]>([
    'มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
    'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'
  ]);
  const [selectedYear, setSelectedYear] = useState<number>(dayjs().year());
  const [month, setMonth] = useState<number>(dayjs().month() + 1);
  const [chartPerDay, setChartPerDay] = useState<ChartJS | null>(null);
  const [chartPerMonth, setChartPerMonth] = useState<ChartJS | null>(null);
  const [shopId, setShopId] = useState<number | null>(null);
  const [shopName, setShopName] = useState<string>('');

  

  useEffect(() => {
    setYears(Array.from({ length: 5 }, (_, i) => dayjs().year() - i));
    // โหลด shopId ตอนเริ่มต้น
    const sid = Number(localStorage.getItem('shopId') || '0');
    const sname = localStorage.getItem('shopName') || '';
    setShopId(sid || null);
    setShopName(sname);
  }, []);

  // มี shopId แล้วค่อยดึงข้อมูล
  useEffect(() => {
    if (shopId) fetchData();
  }, [shopId]);

  const fetchData = () => {
    fetchDataSumPerDayInYearAndMonth();
    fetchDataSumPerMonthInYear();
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { position: 'top' as const }, title: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { family: 'Kanit' } } },
      y: { beginAtZero: true, grid: { color: '#f0f0f0' }, ticks: { font: { family: 'Kanit' } } }
    }
  };

  const createBarChartDays = (data: DayIncome[]) => {
    const ctx = document.getElementById('chartPerDay') as HTMLCanvasElement | null;
    if (!ctx) return;
    if (chartPerDay) chartPerDay.destroy();

    const chart = new ChartJS(ctx, {
      type: 'bar',
      data: {
        labels: Array.from({ length: dayjs(`${selectedYear}-${month}-01`).daysInMonth() }, (_, i) => i + 1),
        datasets: [{
          label: 'รายได้รวมรายวัน (บาท)',
          data: data.map(d => d.amount),
          backgroundColor: 'rgba(54, 162, 235, 0.7)',
          borderColor: 'rgb(54, 162, 235)',
          borderWidth: 1,
          borderRadius: 5,
        }],
      },
      options: chartOptions
    });
    setChartPerDay(chart);
  };

  const createBarChartMonths = (data: MonthIncome[]) => {
    const ctx = document.getElementById('chartPerMonth') as HTMLCanvasElement | null;
    if (!ctx) return;
    if (chartPerMonth) chartPerMonth.destroy();

    const chart = new ChartJS(ctx, {
      type: 'bar',
      data: {
        labels: monthName,
        datasets: [{
          label: 'รายได้รวมรายเดือน (บาท)',
          data: data.map(d => d.amount),
          backgroundColor: 'rgba(54, 162, 235, 0.7)',
          borderColor: 'rgb(54, 162, 235)',
          borderWidth: 1,
          borderRadius: 5,
        }],
      },
      options: chartOptions
    });
    setChartPerMonth(chart);
  };

  // ---------- API ----------
  const fetchDataSumPerDayInYearAndMonth = async () => {
    console.log(incomePerDays);
    try {
      if (!shopId) return;
      const payload = { year: selectedYear, month, shopId };
      const token = localStorage.getItem(config.token) ?? '';

      const res = await axios.post<SumPerDayRes>(
        `${config.apiServer}/api/report/sumPerDayInYearAndMonth`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setIncomePerDays(res.data.results);
      createBarChartDays(res.data.results);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: error.response?.data?.error || error.message });
    }
  };

  const fetchDataSumPerMonthInYear = async () => {
    console.log(incomePerMonths);
    try {
      if (!shopId) return;
      const payload = { year: selectedYear, shopId };
      const token = localStorage.getItem(config.token) ?? '';

      const res = await axios.post<SumPerMonthRes>(
        `${config.apiServer}/api/report/sumPerMonthInYear`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setIncomePerMonths(res.data.results);
      createBarChartMonths(res.data.results);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: error.response?.data?.error || error.message });
    }
  };

  return (
    <div className="card mt-3" style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)' }}>
      <div className="card-header fw-bold">Dashboard
        <span className="badge bg-info text-dark ml-2">
          [{shopId ?? '-'}] {shopName || '-'}
        </span>
      </div>
      <div className="card-body">
        <div className="row align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label fw-bold">ปี</label>
            <select className="form-control" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
              {years.map((item) => (<option key={item} value={item}>{item}</option>))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label fw-bold">เดือน</label>
            <select className="form-control" value={month} onChange={(e) => setMonth(parseInt(e.target.value))}>
              {monthName.map((item, index) => (<option key={index} value={index + 1}>{item}</option>))}
            </select>
          </div>
          <div className="col-md-3">
            <button className="btn btn-primary mt-3" onClick={fetchData}>
              <i className="fa fa-search me-2" />
              แสดงข้อมูล
            </button>
          </div>
          <div className="col-md-3 text-end">
            {/* แสดงร้านที่กำลังดูอยู่ */}
            <div className="small text-muted mt-3">ร้าน: [{localStorage.getItem('shopId')}] {localStorage.getItem('shopName') || '-'}</div>
          </div>
        </div>

        <div className="h5 fw-bold mt-4">สรุปยอดขายรายวัน</div>
        <canvas id="chartPerDay" height={80} />

        <div className="h5 fw-bold mt-5">สรุปยอดขายรายเดือน</div>
        <canvas id="chartPerMonth" height={80} />
      </div>
    </div>
  );
}
