'use client'

import { useEffect, useState, ChangeEvent } from 'react'
import Swal from 'sweetalert2'
import config from '@/app/config'
import axios from 'axios'

interface Organization {
  id?: number
  name: string
  address: string
  phone: string
  email: string
  website: string
  logo: string
  promptpay: string
  taxCode: string
  shopId?: number
}

const OrganizationPage = () => {
  const [shopId, setShopId] = useState<number | null>(null)

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [logo, setLogo] = useState('')
  const [promptpay, setPromptpay] = useState('')
  const [taxCode, setTaxCode] = useState('')
  const [fileSelected, setFileSelected] = useState<File | null>(null)
  const [shopName, setShopName] = useState<string>('');

  // ดึง shopId ครั้งแรก
  useEffect(() => {
    const sid = Number(localStorage.getItem('shopId') || '0')
    setShopId(isNaN(sid) ? 0 : sid)
    const sname = localStorage.getItem('shopName') || '';

    setShopName(sname);
  }, [])

  // โหลดข้อมูลเมื่อได้ shopId
  useEffect(() => {
    if (shopId !== null && shopId > 0) {
      fetchData(shopId)
    } else {
      // ถ้าไม่มี org ให้เริ่มเป็นค่าว่าง
      clearForm()
    }
  }, [shopId])

  const clearForm = () => {
    setName(''); setAddress(''); setPhone(''); setEmail('')
    setWebsite(''); setLogo(''); setPromptpay(''); setTaxCode('')
    setFileSelected(null)
  }

  const fetchData = async (sid: number) => {
    try {
      const res = await axios.get<{ result: Organization | null }>(
        `${config.apiServer}/api/organization/info`,
        { params: { shopId: sid, t: Date.now() } } // กัน cache
      )
      const org = res.data.result
      if (org) {
        setName(org.name || '')
        setAddress(org.address || '')
        setPhone(org.phone || '')
        setEmail(org.email || '')
        setWebsite(org.website || '')
        setLogo(org.logo || '')
        setPromptpay(org.promptpay || '')
        setTaxCode(org.taxCode || '')
      } else {
        clearForm()
      }
    } catch (error) {
      Swal.fire({ title: 'error', icon: 'error', text: (error as Error).message })
    }
  }

  const save = async () => {
    try {
      if (!shopId) throw new Error('ไม่พบ shopId')

      const fileName = await uploadFile() // ถ้าไม่เลือกไฟล์ จะคืนค่า logo เดิม
      const payload: Organization = {
        name, address, phone, email, website,
        logo: fileName,
        promptpay, taxCode,
        shopId
      }

      await axios.post(`${config.apiServer}/api/organization/create`, payload)

      Swal.fire({ title: 'success', icon: 'success', text: 'บันทึกข้อมูลร้านสำเร็จ', timer: 1000 })
      fetchData(shopId)
    } catch (error) {
      Swal.fire({ title: 'error', icon: 'error', text: (error as Error).message })
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) setFileSelected(e.target.files[0])
  }

  // อัปโหลดไฟล์: เก็บไฟล์อย่างเดียวแล้วคืนชื่อไฟล์ (ไม่อัปเดต DB ใน endpoint นี้)
  const uploadFile = async (): Promise<string> => {
    if (!fileSelected) return logo
    const formData = new FormData()
    formData.append('file', fileSelected)
    const response = await axios.post<{ fileName: string }>(`${config.apiServer}/api/organization/upload`, formData)
    setLogo(response.data.fileName)
    return response.data.fileName
  }

  return (
    <div className="card mt-3">
      <div className="card-header"><h5>ข้อมูลร้าน
        <span className="badge bg-info text-dark ml-2">
          [{shopId ?? '-'}] {shopName || '-'}
        </span></h5></div>
      <div className="card-body">
        <div className="text-muted mb-2">ร้านปัจจุบัน: [{shopId ?? '-'}]</div>

        <div>ชื่อ</div>
        <input className="form-control" value={name} onChange={e => setName(e.target.value)} />

        <div className="mt-3">ที่อยู่</div>
        <input className="form-control" value={address} onChange={e => setAddress(e.target.value)} />

        <div className="mt-3">เบอร์โทร</div>
        <input className="form-control" value={phone} onChange={e => setPhone(e.target.value)} />

        <div className="mt-3">อีเมล</div>
        <input className="form-control" value={email} onChange={e => setEmail(e.target.value)} />

        <div className="mt-3">เว็บไซต์</div>
        <input className="form-control" value={website} onChange={e => setWebsite(e.target.value)} />

        <div className="mt-3">โลโก้</div>
        {logo && <img src={`${config.apiServer}/uploads/${logo}`} alt="logo" className="img-fluid mb-2 mt-2" width={100} />}
        <input type="file" className="form-control" onChange={handleFileChange} />

        <div className="mt-3">เลขประจำตัวผู้เสียภาษี</div>
        <input className="form-control" value={taxCode} onChange={e => setTaxCode(e.target.value)} />

        <div className="mt-3">เลขบัญชีพร้อมเพย์</div>
        <input className="form-control" value={promptpay} onChange={e => setPromptpay(e.target.value)} />

        <button onClick={save} className="btn btn-primary mt-3">
          <i className="fa fa-save me-2"></i>บันทึก
        </button>
      </div>
    </div>
  )
}

export default OrganizationPage

