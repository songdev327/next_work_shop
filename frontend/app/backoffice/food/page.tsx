'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Swal from 'sweetalert2'
import config from '@/app/config'
import MyModal from '../components/MyModal'

// ===== TYPE DEFINITIONS =====
type FoodType = {
  id: number
  name: string
}

type Food = {
  id: number
  name: string
  remark: string
  price: number
  img: string
  foodTypeId: number
  foodType: string
  FoodType: FoodType
}

const SHOP_KEY = 'shopId'

export default function Page() {
  const [foodTypeId, setFoodTypeId] = useState(0)
  const [foodTypes, setFoodTypes] = useState<FoodType[]>([])
  const [name, setName] = useState('')
  const [remark, setRemark] = useState('')
  const [id, setId] = useState(0)
  const [price, setPrice] = useState(0)
  const [img, setImg] = useState('')
  const [myFile, setMyFile] = useState<File | null>(null)
  const [foods, setFoods] = useState<Food[]>([])
  const [foodType, setFoodType] = useState<'food' | 'drink'>('food')
  const [shopId, setShopId] = useState<number | null>(null)
  const [shopName, setShopName] = useState<string>('');

  // ✅ helper: อ่าน shopId ล่าสุดจาก localStorage (fallback เป็น state หรือ 1)
  const getCurrentShopId = () =>
    Number(localStorage.getItem(SHOP_KEY)) || shopId || 1

  // ✅ ดึง shopId ครั้งแรกตอน mount
  useEffect(() => {
    const saved =
      Number(localStorage.getItem(SHOP_KEY)) ||
      Number(localStorage.getItem('next_shop_id')) ||
      1
    localStorage.setItem(SHOP_KEY, String(saved)) // บังคับใช้ key เดียว
    setShopId(saved)
  }, [])

  // ✅ โหลดข้อมูลหลังทราบ shopId
  useEffect(() => {
    const sname = localStorage.getItem('shopName') || '';
    setShopName(sname);

    if (shopId !== null) {
      fetchDataFoodTypes(shopId)
      fetchData(shopId)
    }
  }, [shopId])

  const fetchDataFoodTypes = async (sid?: number) => {
    try {
      const useId = Number(sid ?? getCurrentShopId())
      const res = await axios.get(
        `${config.apiServer}/api/foodType/list?shopId=${useId}`
      )
      const results: FoodType[] = res.data.results || []
      setFoodTypes(results)
      if (results.length > 0) setFoodTypeId(results[0].id)
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const handleSelectedFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setMyFile(e.target.files[0])
    }
  }

  const fetchData = async (sid?: number) => {
    try {
      const useId = Number(sid ?? getCurrentShopId())
      const res = await axios.get(
        `${config.apiServer}/api/food/list?shopId=${useId}`
      )
      setFoods(res.data.results || [])
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const handleSave = async () => {
    try {
      const useId = Number(getCurrentShopId())

      const uploaded = await handleUpload()
      const payload = {
        foodTypeId,
        name,
        remark,
        price,
        img: uploaded || img, // เผื่อกรณีไม่ได้อัปโหลดใหม่ตอนแก้ไข
        id,
        foodType,
        shopId: useId, // ✅ ส่ง shopId ที่อ่านสด
      }

      if (id === 0) {
        await axios.post(`${config.apiServer}/api/food/create`, payload)
      } else {
        await axios.put(`${config.apiServer}/api/food/update`, payload)
        setId(0)
      }

      Swal.fire({
        icon: 'success',
        title: 'บันทึกข้อมูล',
        text: 'บันทึกข้อมูลสำเร็จ',
        timer: 1000,
        showConfirmButton: false,
      })

      fetchData(useId)
      document.getElementById('modalFood_btnClose')?.click()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const handleUpload = async () => {
    try {
      if (!myFile) return img // ถ้าไม่ได้เลือกไฟล์ ให้คืนค่ารูปเดิม (ตอนแก้ไข)
      const formData = new FormData()
      formData.append('myFile', myFile as Blob)

      const res = await axios.post(
        `${config.apiServer}/api/food/upload`,
        formData
      )
      return res.data.fileName as string
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const getFoodTypeName = (ft: string): string =>
    ft === 'food' ? 'อาหาร' : 'เครื่องดื่ม'

  const handleRemove = async (removeId: number) => {
    try {
      const button = await Swal.fire({
        title: 'ยืนยันการลบ',
        text: 'คุณต้องการลบใช่หรือไม่',
        icon: 'question',
        showCancelButton: true,
        showConfirmButton: true,
      })

      if (button.isConfirmed) {
        await axios.delete(`${config.apiServer}/api/food/remove/${removeId}`)
        fetchData(getCurrentShopId())
      }
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'error', text: (e as Error).message })
    }
  }

  const handleEdit = (item: Food) => {
    setId(item.id)
    setFoodTypeId(item.foodTypeId)
    setName(item.name)
    setRemark(item.remark)
    setPrice(item.price)
    setFoodType(item.foodType as 'food' | 'drink')
    setImg(item.img)
    setMyFile(null)
  }

  const clearForm = () => {
    setId(0)
    setName('')
    setRemark('')
    setPrice(0)
    setFoodType('food')
    setImg('')
    setMyFile(null)
      ; (document.getElementById('myFile') as HTMLInputElement).value = ''
  }

  return (
    <>
      <div className="mt-3 card">
        <div className="card-header">อาหาร
           <span className="badge bg-info text-dark ml-2">
          [{shopId ?? '-'}] {shopName || '-'}
        </span>
        </div>
        <div className="card-body">
          <button
            className="btn btn-primary"
            data-bs-toggle="modal"
            data-bs-target="#modalFood"
            onClick={clearForm}
          >
            <i className="fas fa-plus me-2"></i>
            เพิ่มรายการ
          </button>

          <table className="table mt-3 table-bordered table-striped">
            <thead>
              <tr>
                <th style={{ width: '100px' }}>ภาพ</th>
                <th style={{ width: '200px' }}>ประเภท</th>
                <th style={{ width: '100px' }}>ชนิด</th>
                <th style={{ width: '200px' }}>ชื่อ</th>
                <th>หมายเหตุ</th>
                <th style={{ width: '100px' }} className="text-end">
                  ราคา
                </th>
                <th style={{ width: '110px' }}></th>
              </tr>
            </thead>
            <tbody>
              {foods.map((item) => (
                <tr key={item.id}>
                  <td>
                    <img
                      src={`${config.apiServer}/uploads/${item.img}`}
                      alt={item.name}
                      width="100"
                    />
                  </td>
                  <td>{item.FoodType?.name}</td>
                  <td>{getFoodTypeName(item.foodType)}</td>
                  <td>{item.name}</td>
                  <td>{item.remark}</td>
                  <td className="text-end">{item.price}</td>
                  <td className="text-center">
                    <button
                      className="btn btn-primary me-2"
                      data-bs-toggle="modal"
                      data-bs-target="#modalFood"
                      onClick={() => handleEdit(item)}
                    >
                      <i className="fa fa-edit"></i>
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleRemove(item.id)}
                    >
                      <i className="fa fa-times"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MyModal id="modalFood" title="อาหาร">
        <div>ประเภทอาหาร</div>
        <select
          className="form-select"
          value={foodTypeId}
          onChange={(e) => setFoodTypeId(parseInt(e.target.value))}
        >
          {foodTypes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <div className="mt-3">ภาพ</div>
        {img !== '' && (
          <img
            className="mb-2 img-fluid"
            src={`${config.apiServer}/uploads/${img}`}
            alt={name}
            width="100"
          />
        )}
        <input
          type="file"
          id="myFile"
          className="form-control"
          onChange={handleSelectedFile}
        />

        <div className="mt-3">ชื่ออาหาร</div>
        <input
          className="form-control"
          onChange={(e) => setName(e.target.value)}
          value={name}
        />

        <div className="mt-3">หมายเหตุ</div>
        <input
          className="form-control"
          onChange={(e) => setRemark(e.target.value)}
          value={remark}
        />

        <div className="mt-3">ราคา</div>
        <input
          className="form-control"
          type="number"
          onChange={(e) => setPrice(parseInt(e.target.value || '0'))}
          value={price}
        />

        <div className="mt-3">ประเภทอาหาร</div>
        <div className="mt-1">
          <input
            type="radio"
            name="foodType"
            value="food"
            checked={foodType === 'food'}
            onChange={(e) => setFoodType(e.target.value as 'food' | 'drink')}
          />
          อาหาร
          <input
            type="radio"
            className="ms-2"
            name="foodType"
            value="drink"
            checked={foodType === 'drink'}
            onChange={(e) => setFoodType(e.target.value as 'food' | 'drink')}
          />
          เครื่่องดื่ม
        </div>

        <button className="btn btn-primary mt-3" onClick={handleSave}>
          <i className="fas fa-check me-2"></i>
          บันทึก
        </button>
      </MyModal>
    </>
  )
}
