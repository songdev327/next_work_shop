'use client'

import { useEffect, useState } from 'react'
import config from '@/app/config'

export default function Navbar() {
  const [shopName, setShopName] = useState<string>('')
  const [shopId, setShopId] = useState<string>('')

  useEffect(() => {
    // 1) อ่านจาก localStorage ก่อน
    const name = localStorage.getItem('shopName') ?? ''
    const id = localStorage.getItem('shopId') ?? ''
    console.log(shopId);

    if (name) setShopName(name)
    if (id) setShopId(id)

    // 2) ถ้ายังไม่มี ลองอ่านจาก token (เผื่อบาง flow ยังไม่ได้ set localStorage)
    if (!id) {
      const token = localStorage.getItem(config.token || 'token')
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1] || ''))
          if (payload?.shopId) setShopId(String(payload.shopId))
        } catch { }
      }
    }
  }, [])

  return (
    <>
      <nav className="app-header navbar navbar-expand navbar-white navbar-light">
        <div className="container-fluid">
          {/* แถวเดียว 3 โซน */}
          <div className="d-flex align-items-center w-100">

            {/* ซ้าย: ปุ่มเปิด sidebar */}
            <ul className="navbar-nav">
              <li className="nav-item">
                <a className="nav-link" data-lte-toggle="sidebar" href="#" role="button">
                  <i className="bi bi-list bg-white" />
                </a>
              </li>
            </ul>

            {/* กลาง: ชื่อร้าน (ถูกดันให้อยู่ตรงกลางด้วย flex-grow และ text-center) */}
            {/* <div className="flex-grow-1 d-flex justify-content-center align-items-center">
              <span
                className="text-primary fw-semibold"
                style={{
                  fontSize: '1.5rem',          // ปรับขนาดตัวอักษร (1.25–1.75 ก็ได้)
                  letterSpacing: '0.3px',
                  textShadow: '0 1px 2px rgb(0,0,0,.25)', // ให้อ่านง่ายบนพื้นเข้ม
                }}
              >
                ร้าน: {shopName || '-'}
              </span>
            </div> */}

            {/* ขวา: เมนูผู้ใช้ */}
            <ul className="navbar-nav ms-auto">
              <span
                className="text-white fw-semibold"
                style={{
                  fontSize: '1.5rem',          // ปรับขนาดตัวอักษร (1.25–1.75 ก็ได้)
                  letterSpacing: '0.3px',
                  textShadow: '0 1px 2px rgb(0,0,0,.25)', // ให้อ่านง่ายบนพื้นเข้ม
                }}
              >
                ร้าน: {shopName || '-'}
              </span>
              <li className="nav-item dropdown user-menu">

                <a href="#" className="nav-link dropdown-toggle" data-bs-toggle="dropdown">
                  <img
                    src="../dist/img/cat-pos.png"
                    className="user-image rounded-circle shadow"
                    alt="User"
                  />
                </a>
                <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end">
                  <li className="user-header text-bg-primary"></li>
                </ul>
              </li>
            </ul>

          </div>
        </div>
      </nav>

    </>
  )
}
