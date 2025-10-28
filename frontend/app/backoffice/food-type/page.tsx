'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Swal from 'sweetalert2'
import config from '@/app/config'
import MyModal from '../components/MyModal'

type FoodType = {
  id: number
  name: string
  remark: string
}

export default function Page() {
  const [items, setItems] = useState<FoodType[]>([])
  const [id, setId] = useState<number>(0)
  const [name, setName] = useState<string>('')
  const [remark, setRemark] = useState<string>('')
  const [shopId, setShopId] = useState<number | null>(null)
  const [shopName, setShopName] = useState<string>('');

  // ดึง shopId จาก localStorage ครั้งแรก
  useEffect(() => {
    const sid = Number(localStorage.getItem('shopId') || '1')
    const sname = localStorage.getItem('shopName') || '';
    setShopId(sid)
    setShopName(sname);
  }, [])

  // โหลดรายการเมื่อรู้ shopId แล้ว
  useEffect(() => {
    if (shopId !== null) fetchList(shopId)
  }, [shopId])

  const fetchList = async (sid: number) => {
    try {
      const res = await axios.get(`${config.apiServer}/api/foodType/list?shopId=${sid}`)
      setItems(res.data.results || [])
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const clearForm = () => {
    setId(0)
    setName('')
    setRemark('')
  }

  const handleSave = async () => {
    try {
      const sid = shopId ?? Number(localStorage.getItem('shopId') || '1')
      const payload = { id, name, remark, shopId: sid }

      if (!name.trim()) {
        Swal.fire({ icon: 'warning', text: 'กรุณากรอกชื่อประเภทอาหาร' })
        return
      }

      if (id === 0) {
        await axios.post(`${config.apiServer}/api/foodType/create`, payload)
      } else {
        await axios.put(`${config.apiServer}/api/foodType/update`, payload)
      }

      Swal.fire({ icon: 'success', title: 'บันทึกข้อมูลสำเร็จ', timer: 1000, showConfirmButton: false })
      clearForm()
      fetchList(sid)
      document.getElementById('modalFoodType_btnClose')?.click()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const handleEdit = (item: FoodType) => {
    setId(item.id)
    setName(item.name)
    setRemark(item.remark || '')
  }

  const handleRemove = async (removeId: number) => {
    try {
      const { isConfirmed } = await Swal.fire({ title: 'ยืนยันการลบ?', icon: 'question', showCancelButton: true })
      if (!isConfirmed) return
      await axios.delete(`${config.apiServer}/api/foodType/remove/${removeId}`)
      const sid = shopId ?? Number(localStorage.getItem('shopId') || '1')
      fetchList(sid)
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  return (
    <>
      <div className="card mt-3">
        <div className="card-header">ประเภทอาหาร/เครื่องดื่ม
           <span className="badge bg-info text-dark ml-2">
          [{shopId ?? '-'}] {shopName || '-'}
        </span>
        </div>
        <div className="card-body">
          <button
            className="btn btn-primary"
            data-bs-toggle="modal"
            data-bs-target="#modalFoodType"
            onClick={clearForm}
          >
            <i className="fa fa-plus me-2" />
            เพิ่มรายการ
          </button>

          <table className="table table-bordered table-striped mt-3">
            <thead>
              <tr>
                <th>ชื่อ</th>
                <th>หมายเหตุ</th>
                <th style={{ width: 110 }} />
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td>{it.name}</td>
                  <td>{it.remark}</td>
                  <td className="text-center">
                    <button
                      className="btn btn-primary me-2"
                      data-bs-toggle="modal"
                      data-bs-target="#modalFoodType"
                      onClick={() => handleEdit(it)}
                    >
                      <i className="fa fa-edit" />
                    </button>
                    <button className="btn btn-danger" onClick={() => handleRemove(it.id)}>
                      <i className="fa fa-times" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MyModal id="modalFoodType" title="ประเภทอาหาร/เครื่องดื่ม">
        <div className="mt-2">ชื่อประเภท</div>
        <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} />

        <div className="mt-2">หมายเหตุ</div>
        <input className="form-control" value={remark} onChange={(e) => setRemark(e.target.value)} />

        <button className="btn btn-primary mt-3" onClick={handleSave}>
          <i className="fa fa-check me-2" />
          บันทึก
        </button>
      </MyModal>
    </>
  )
}
