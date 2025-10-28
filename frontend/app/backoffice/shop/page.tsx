'use client'

import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import config from '@/app/config'
import axios from 'axios'
import MyModal from '../components/MyModal'

export default function ShopPage() {
  const [shops, setShops] = useState<any[]>([])
  const [id, setId] = useState<number>(0)
  const [name, setName] = useState<string>('')
  const [address, setAddress] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [promptpay, setPromptpay] = useState<string>('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const res = await axios.get(`${config.apiServer}/api/shop/list`)
      setShops(res.data.results)
    } catch (e) {
      Swal.fire({ 
        title: 'error', 
        text: e.message, 
        icon: 'error' })
    }
  }

 const handleSave = async () => {
  try {
    let payload

    if (id === 0) {
      // ✅ สร้างร้านค้าใหม่ ไม่ต้องส่ง id
      payload = {
        name,
        address,
        phone,
        email,
        promptpay,
        logo: 'default-logo.png', // ✅ เพิ่มค่าเริ่มต้นให้โลโก้
      }
      await axios.post(`${config.apiServer}/api/shop/create`, payload)
    } else {
      // ✅ อัปเดตร้านค้าที่มีอยู่แล้ว
      payload = {
        id,
        name,
        address,
        phone,
        email,
        promptpay,
      }
      await axios.put(`${config.apiServer}/api/shop/update`, payload)
    }

    fetchData()
    document.getElementById('modalShop_btnClose')?.click()

    Swal.fire({
      title: 'บันทึกสำเร็จ',
      icon: 'success',
      timer: 1200,
      showConfirmButton: false
    })
  } catch (e) {
    Swal.fire({ title: 'error', text: e.message, icon: 'error' })
  }
}


  const handleClearForm = () => {
    setId(0)
    setName('')
    setAddress('')
    setPhone('')
    setPromptpay('')
    setEmail('')
  }

  const handleEdit = (shop: any) => {
    setId(shop.id)
    setName(shop.name)
    setAddress(shop.address)
    setPhone(shop.phone)
    setEmail(shop.email)
    setPromptpay(shop.promptpay)
  }

  const handleDelete = async (id: number) => {
    try {
      const confirm = await Swal.fire({
        title: 'ยืนยันการลบ',
        text: 'คุณต้องการลบร้านค้านี้หรือไม่?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ใช่',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
      })
      if (confirm.isConfirmed) {
        await axios.delete(`${config.apiServer}/api/shop/remove/${id}`)
        fetchData()
      }
    } catch (e) {
      Swal.fire({ title: 'error', text: e.message, icon: 'error' })
    }
  }

  return (
    <div className="card mt-3">
      <div className="card-header">ข้อมูลร้านค้า</div>
      <div className="card-body">
        <button
          className="btn btn-primary"
          data-bs-toggle="modal"
          data-bs-target="#modalShop"
          onClick={handleClearForm}
        >
          <i className="fa fa-plus me-2"></i>
          เพิ่มร้านค้า
        </button>

        <table className="table table-bordered table-striped mt-3">
          <thead>
            <tr>
              <th>ชื่อร้าน</th>
              <th>ที่อยู่</th>
              <th>เบอร์โทร</th>
              <th>พร้อมเพย์</th>
              <th style={{ width: '120px' }}></th>
            </tr>
          </thead>
          <tbody>
            {shops.map((shop) => (
              <tr key={shop.id}>
                <td>{shop.name}</td>
                <td>{shop.address}</td>
                <td>{shop.phone}</td>
                <td>{shop.promptpay}</td>
                <td className="text-center">
                  <button
                    className="btn btn-primary btn-sm me-2"
                    data-bs-toggle="modal"
                    data-bs-target="#modalShop"
                    onClick={() => handleEdit(shop)}
                  >
                    <i className="fa fa-edit"></i>
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(shop.id)}
                  >
                    <i className="fa fa-trash"></i>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <MyModal id="modalShop" title="จัดการร้านค้า">
        <div>ชื่อร้าน</div>
        <input className="form-control" value={name} onChange={e => setName(e.target.value)} />

        <div className="mt-3">ที่อยู่</div>
        <input className="form-control" value={address} onChange={e => setAddress(e.target.value)} />

        <div className="mt-3">เบอร์โทร</div>
        <input className="form-control" value={phone} onChange={e => setPhone(e.target.value)} />

        <div className="mt-3">Gmail</div>
        <input className="form-control" value={email} onChange={e => setEmail(e.target.value)} />

        <div className="mt-3">พร้อมเพย์</div>
        <input className="form-control" value={promptpay} onChange={e => setPromptpay(e.target.value)} />

        <button className="btn btn-primary mt-3" onClick={handleSave}>
          <i className="fa fa-check me-2"></i>บันทึก
        </button>
      </MyModal>
    </div>
  )
}
