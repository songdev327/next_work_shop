'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'
import Swal from 'sweetalert2'
import config from '@/app/config'
import dayjs from 'dayjs'
import MyModal from '../components/MyModal'

interface User { name: string }
interface Taste { name: string }
interface FoodSize { name: string }
interface Food { name: string }
interface BillSaleDetail {
  Food: Food
  Taste?: Taste
  FoodSize?: FoodSize
  foodSizeId?: number | null
  price: number
  moneyAdded: number | null
}
interface BillSale {
  id: string
  payDate: string
  amount: number
  tableNo: number
  User: User
  BillSaleDetails: BillSaleDetail[]
}

const SHOP_KEY = 'shopId';

export default function Page() {
  const [billSales, setBillSales] = useState<BillSale[]>([])
  const [fromDate, setFromDate] = useState<Date>(new Date())
  const [toDate, setToDate] = useState<Date>(new Date())
  const [sumAmount, setSumAmount] = useState<number>(0)
  const [billSaleDetails, setBillSaleDetails] = useState<BillSaleDetail[]>([])
  const [shopId, setShopId] = useState<number>(1)
  const [shopName, setShopName] = useState<string>('')

  // อ่านจาก localStorage ครั้งแรก
  useEffect(() => {
    const sid = Number(localStorage.getItem(SHOP_KEY) || '1')
    setShopId(sid)
    setShopName(localStorage.getItem('shopName') || '')
    // สำคัญ: เรียก fetchData ด้วย sid ที่อ่านได้ทันที
    fetchData(sid)
  }, [])

  // ใช้ sid ที่ส่งเข้ามาก่อน ถ้าไม่ส่งให้ใช้ state ปัจจุบัน
  const fetchData = async (sid?: number) => {
    try {
      const payload = {
        startDate: new Date(fromDate),
        endDate: new Date(toDate),
        shopId: Number(sid ?? shopId),
      }

      const res = await axios.post<{ results: BillSale[] }>(
        `${config.apiServer}/api/billSale/list`,
        payload
      )

      setBillSales(res.data.results)
      setSumAmount(handleSumAmount(res.data.results))
    } catch (error) {
      Swal.fire({ title: 'error', text: (error as Error).message, icon: 'error' })
    }
  }

  const handleSumAmount = (rows: BillSale[]): number =>
    rows.reduce((sum, row) => sum + row.amount, 0)

  const handCancelBill = async (id: string) => {
    try {
      const button = await Swal.fire({
        title: 'ยืนยันการยกเลิกบิล',
        text: 'คุณต้องการยกเลิกบิลนี้หรือไม่?',
        icon: 'warning',
        showCancelButton: true,
        showConfirmButton: true
      })
      if (button.isConfirmed) {
        await axios.delete(`${config.apiServer}/api/billSale/remove/${id}`)
        fetchData(shopId) // รีโหลดด้วย shopId ปัจจุบัน
      }
    } catch (error) {
      Swal.fire({ title: 'error', text: (error as Error).message, icon: 'error' })
    }
  }

  return (
    <>
      <div className="card mt-3">
        <div className="card-header">
          รายงานการขาย
          <span className="badge bg-info text-dark ms-2">[{shopId}] {shopName || '-'}</span>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-2">
              <div>จากวันที่</div>
              <input
                type="date"
                className="form-control"
                value={dayjs(fromDate).format('YYYY-MM-DD')}
                onChange={(e) => setFromDate(new Date(e.target.value))}
              />
            </div>
            <div className="col-md-2">
              <div>ถึงวันที่</div>
              <input
                type="date"
                className="form-control"
                value={dayjs(toDate).format('YYYY-MM-DD')}
                onChange={(e) => setToDate(new Date(e.target.value))}
              />
            </div>
            <div className="col-md-2">
              <div>&nbsp;</div>
              {/* กดแล้วส่ง shopId ปัจจุบันไปแน่ๆ */}
              <button className="btn btn-primary" onClick={() => fetchData(shopId)}>
                <i className="fa fa-search me-2"></i>แสดงรายการ
              </button>
            </div>
          </div>

          <table className="table table-bordered mt-3">
            <thead>
              <tr>
                <th style={{ width: '250px' }} className="text-center">ยกเลิกบิล</th>
                <th style={{ width: '200px' }} className="text-center">วันที่</th>
                <th>รหัสบิล</th>
                <th style={{ width: '150px' }}>พนักงานขาย</th>
                <th style={{ width: '100px' }} className="text-end">โต๊ะ</th>
                <th style={{ width: '100px' }} className="text-end">จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody>
              {billSales.map((billSale) => (
                <tr key={billSale.id}>
                  <td className="text-center">
                    <button className="btn btn-danger me-2" onClick={() => handCancelBill(billSale.id)}>
                      <i className="fa fa-times me-2"></i>ยกเลิกบิล
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => setBillSaleDetails(billSale.BillSaleDetails)}
                      data-bs-toggle="modal"
                      data-bs-target="#modalBillSaleDetail"
                    >
                      <i className="fa fa-info me-2"></i>รายละเอียด
                    </button>
                  </td>
                  <td>{dayjs(billSale.payDate).format('DD/MM/YYYY HH:mm')}</td>
                  <td>{billSale.id}</td>
                  <td>{billSale.User.name}</td>
                  <td className="text-end">{billSale.tableNo}</td>
                  <td className="text-end">{billSale.amount.toLocaleString('th-TH')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={5}>รวม</th>
                <th className="text-end">{sumAmount.toLocaleString('th-TH')}</th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <MyModal id="modalBillSaleDetail" title="รายละเอียดบิล">
        <table className="table table-bordered table-striped">
          <thead>
            <tr>
              <th>รายการ</th>
              <th className="text-end">ราคา</th>
              <th>รสชาติ</th>
              <th>ขนาด</th>
            </tr>
          </thead>
          <tbody>
            {billSaleDetails.map((detail, index) => (
              <tr key={index}>
                <td>{detail.Food.name}</td>
                <td className="text-end">
                  {(detail.price + (detail.moneyAdded ?? 0)).toLocaleString('th-TH')}
                </td>
                <td>{detail.Taste?.name}</td>
                <td>{detail.foodSizeId ? `${detail.FoodSize?.name} +${detail.moneyAdded ?? 0}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </MyModal>
    </>
  )
}
