'use client'

import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import axios from 'axios'
import config from '@/app/config'
import Swal from 'sweetalert2'

type MonthRow = { month: string; amount: number }

const SHOP_KEY = 'shopId'

export default function ReportSumSalePerMonth() {
  const [data, setData] = useState<MonthRow[]>([])
  const [totalAmount, setTotalAmount] = useState(0)
  const [arrYear, setArrYear] = useState<number[]>([])
  const [selectedYear, setSelectedYear] = useState(dayjs().year())

  const [shopId, setShopId] = useState<number>(1)
  const [shopName, setShopName] = useState<string>('')

  useEffect(() => {
    setArrYear(Array.from({ length: 10 }, (_, i) => dayjs().year() - i))

    const sid = Number(localStorage.getItem(SHOP_KEY) || '1')
    setShopId(sid)
    setShopName(localStorage.getItem('shopName') || '')
    fetchData(sid)
  }, [])

  const fetchData = async (sid?: number) => {
    try {
      const payload = {
        year: selectedYear,
        shopId: Number(sid ?? shopId), // ✅ ส่ง shopId ทุกครั้ง
      }

      const headers = {
        Authorization: 'Bearer ' + localStorage.getItem(config.token),
      }

      const res = await axios.post<{ results: MonthRow[] }>(
        `${config.apiServer}/api/report/sumPerMonthInYear`,
        payload,
        { headers }
      )

      setData(res.data.results)
      setTotalAmount(sumTotalAmount(res.data.results))
    } catch (e) {
      Swal.fire({ title: 'Error', text: (e as Error).message, icon: 'error' })
    }
  }

  const sumTotalAmount = (rows: MonthRow[]) =>
    rows.reduce((sum, r) => sum + r.amount, 0)

  return (
    <div className="card mt-3">
      <div className="card-header">
        สรุปยอดขายรายเดือน
        <span className="badge bg-info text-dark ms-2">[{shopId}] {shopName || '-'}</span>
      </div>
      <div className="card-body">
        <div className="row">
          <div className="col-md-3">
            <div>ปี</div>
            <select
              className="form-control"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            >
              {arrYear.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <div>&nbsp;</div>
            <button className="btn btn-primary" onClick={() => fetchData(shopId)}>
              <i className="fa fa-search me-2" />
              แสดงรายการ
            </button>
          </div>
        </div>

        <table className="table table-bordered table-striped mt-3">
          <thead>
            <tr>
              <th>เดือน</th>
              <th className="text-end" style={{ width: '100px' }}>ยอดขาย</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => (
              <tr key={idx}>
                <td>{item.month}</td>
                <td className="text-end">{item.amount.toLocaleString('th-TH')}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>รวม</td>
              <td className="text-end">{totalAmount.toLocaleString('th-TH')}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
