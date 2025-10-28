'use client'

import { useEffect, useState } from 'react';
import '../../public/plugins/fontawesome-free/css/all.min.css';
import '../../public/plugins/tempusdominus-bootstrap-4/css/tempusdominus-bootstrap-4.min.css';
import '../../public/dist/css/adminlte.min.css';

import Navbar from './components/navbar';
import Sidebar from './components/sidebar';

export default function DashboardLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const [themeClass, setThemeClass] = useState<string>('shop-theme-1');

  useEffect(() => {
    const rawShopId = Number(localStorage.getItem('shopId')) || 1;
    const themeNumber = ((rawShopId - 1) % 4) + 1; // วนค่า 1–4
    const className = `shop-theme-${themeNumber}`;

    setThemeClass(className);

    // ลบคลาสเดิมทั้งหมดก่อน แล้วค่อยเพิ่ม
    document.body.classList.remove(
      'shop-theme-1',
      'shop-theme-2',
      'shop-theme-3',
      'shop-theme-4'
    );
    document.body.classList.add(className);
  }, []);

  return (
    <div className={`hold-transition sidebar-mini layout-fixed ${themeClass}`}>
      <div className="wrapper">
        <Navbar />
        <Sidebar />

        <div className="content-wrapper">
          <section className="content">
            <div className="container-fluid">
              {children}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}