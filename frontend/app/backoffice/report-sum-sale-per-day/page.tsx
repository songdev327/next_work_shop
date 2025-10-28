'use client'

import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import Swal from 'sweetalert2'
import axios from 'axios'
import config from '@/app/config'

type DayRow = { date: string; amount: number }

const SHOP_KEY = 'shopId'

export default function ReportSumSalePerDay() {
  const [arrYear, setArrYear] = useState<number[]>([])
  const arrMonth: string[] = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน',
    'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม',
    'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ]

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [data, setData] = useState<DayRow[]>([])
  const [totalAmount, setTotalAmount] = useState(0)

  const [shopId, setShopId] = useState<number>(1)
  const [shopName, setShopName] = useState<string>('')

  useEffect(() => {
    setArrYear(Array.from({ length: 5 }, (_, index) => dayjs().year() - index))

    const sid = Number(localStorage.getItem(SHOP_KEY) || '1')
    setShopId(sid)
    setShopName(localStorage.getItem('shopName') || '')
    fetchData(sid) // ส่ง sid ทันทีเพื่อกัน state ยังไม่อัพเดต
  }, [])

  const fetchData = async (sid?: number) => {
    try {
      const payload = {
        year: selectedYear,
        month: selectedMonth,
        shopId: Number(sid ?? shopId), // ✅ ส่ง shopId ทุกครั้ง
      }

      const headers = {
        Authorization: 'Bearer ' + localStorage.getItem(config.token),
      }

      const res = await axios.post<{ results: DayRow[] }>(
        `${config.apiServer}/api/report/sumPerDayInYearAndMonth`,
        payload,
        { headers }
      )

      setData(res.data.results)
      setTotalAmount(sumTotalAmount(res.data.results))
    } catch (e) {
      Swal.fire({ title: 'Error', text: (e as Error).message, icon: 'error' })
    }
  }

  const sumTotalAmount = (rows: DayRow[]) =>
    rows.reduce((sum, r) => sum + r.amount, 0)

  return (
    <div className='card mt-3'>
      <div className='card-header'>
        สรุปยอดขายรายวัน
        <span className='badge bg-info text-dark ms-2'>[{shopId}] {shopName || '-'}</span>
      </div>
      <div className='card-body'>
        <div className='row'>
          <div className='col-md-3'>
            <div>ปี</div>
            <select
              className='form-control'
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            >
              {arrYear.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div className='col-md-3'>
            <div>เดือน</div>
            <select
              className='form-control'
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            >
              {arrMonth.map((m, i) => (
                <option key={i} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className='col-md-3'>
            <div>&nbsp;</div>
            <button className='btn btn-primary' onClick={() => fetchData(shopId)}>
              <i className='fa fa-search me-2' />
              แสดงรายการ
            </button>
          </div>
        </div>

        <table className='table table-bordered table-striped mt-3'>
          <thead>
            <tr>
              <th>วันที่</th>
              <th className='text-end' style={{ width: '100px' }}>ยอดขาย</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => (
              <tr key={idx}>
                <td>{dayjs(item.date).format('DD')}</td>
                <td className='text-end'>{item.amount.toLocaleString('th-TH')}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>รวม</th>
              <th className='text-end'>{totalAmount.toLocaleString('th-TH')}</th>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
