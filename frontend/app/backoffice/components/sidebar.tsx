'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import config from '@/app/config';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import LoginIcon from '@mui/icons-material/Login';

type Role = 'superadmin' | 'admin' | 'user' | '';

export default function Sidebar() {
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('');
  const router = useRouter();

  useEffect(() => {
    const n = localStorage.getItem('next_name') || '';
    setName(n);
    getRole();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(config.token);
    if (!token) router.push('/signin');
  }, [router]);

  const getRole = async () => {
    try {
      const token = localStorage.getItem(config.token);
      if (!token) return;
      const headers = { Authorization: 'Bearer ' + token };
      const res = await axios.get(`${config.apiServer}/api/user/getLevelByToken`, { headers });
      setRole(res.data.level as Role);
      // ถ้าต้องการใช้ shopId ตรงนี้ก็รับ res.data.shopId มาเก็บไว้ได้
    } catch (e) {
      Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
    }
  };

  const signOut = async () => {
    try {
      const confirm = await Swal.fire({
        title: 'ออกจากระบบ',
        text: 'คุณต้องการออกจากระบบ',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#dc3545',
      });
      if (confirm.isConfirmed) {
        localStorage.removeItem(config.token);
        localStorage.removeItem('next_name');
        localStorage.removeItem('next_user_id');
        localStorage.removeItem('shopId');
        localStorage.removeItem('shopName');
        localStorage.removeItem('next_level');
        router.push('/signin');
      }
    } catch (e) {
      Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
    }
  };

  const canSee = (allowed: Role[]) => allowed.includes(role);

  return (
    <aside className="main-sidebar sidebar-dark-primary elevation-4">
      <a href="" className="brand-link">
        <span className="brand-text font-weight-light text-center fw-bold">
          FOOD POS SYSTEM
        </span>
      </a>

      <div className="sidebar">
        <div className="d-flex flex-column align-items-center mt-1">
          <img
            src="../dist/img/cat-pos.png"
            className="img-circle elevation-2"
            alt="User Image"
            style={{ width: '9.375rem', height: '9.375rem', objectFit: 'cover' }}
          />
          <div className="mt-1 text-center">
            <a className="d-block">{name}</a>
            <button className="text-danger fw-bold mt-1" onClick={signOut}>
              Log out <LoginIcon className="ml-1" />
            </button>
          </div>
        </div>

        <nav className="mt-2">
          <ul className="nav nav-pills nav-sidebar flex-column" data-widget="treeview" role="menu" data-accordion="false">
            {/* Dashboard: superadmin + admin */}
            {canSee(['superadmin','admin']) && (
              <li className="nav-item">
                <Link href="/backoffice/dashboard" className="nav-link">
                  <i className="nav-icon fas fa-tachometer-alt" />
                  <p>Dashboard</p>
                </Link>
              </li>
            )}

            {/* Sale: superadmin + admin + user */}
            {canSee(['superadmin','admin','user']) && (
              <li className="nav-item">
                <Link href="/backoffice/sale" className="nav-link">
                  <i className="nav-icon fas fa-dollar-sign" />
                  <p>ขายสินค้า</p>
                </Link>
              </li>
            )}

            {/* จัดการหมวด/ขนาด/รส/อาหาร: superadmin + admin */}
            {canSee(['superadmin','admin']) && (
              <>
                <li className="nav-item">
                  <Link href="/backoffice/food-type" className="nav-link">
                    <i className="nav-icon fas fa-th" />
                    <p>ประเภทอาหาร</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/food-size" className="nav-link">
                    <i className="nav-icon fas fa-list" />
                    <p>ขนาด</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/taste" className="nav-link">
                    <i className="nav-icon fas fa-file-alt" />
                    <p>รสชาติอาหาร</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/food" className="nav-link">
                    <i className="nav-icon fas fa-utensils" />
                    <p>อาหาร</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/food-paginate" className="nav-link">
                    <i className="nav-icon fas fa-utensils" />
                    <p>อาหาร (แบ่งหน้า)</p>
                  </Link>
                </li>
              </>
            )}

            {/* ร้านค้า: superadmin เท่านั้น */}
            {canSee(['superadmin']) && (
              <li className="nav-item">
                <Link href="/backoffice/shop" className="nav-link">
                  <i className="nav-icon fas fa-building" />
                  <p>ร้านค้า</p>
                </Link>
              </li>
            )}

            {/* ข้อมูลร้าน: superadmin + admin */}
            {canSee(['superadmin','admin']) && (
              <li className="nav-item">
                <Link href="/backoffice/organization" className="nav-link">
                  <i className="nav-icon fas fa-building" />
                  <p>ข้อมูลร้าน</p>
                </Link>
              </li>
            )}

            {/* ผู้ใช้งาน: superadmin + admin */}
            {canSee(['superadmin','admin']) && (
              <li className="nav-item">
                <Link href="/backoffice/user" className="nav-link">
                  <i className="nav-icon fas fa-users" />
                  <p>ผู้ใช้งาน</p>
                </Link>
              </li>
            )}

            {/* รายงาน: superadmin + admin */}
            {canSee(['superadmin','admin']) && (
              <>
                <li className="nav-item">
                  <Link href="/backoffice/report-bill-sale" className="nav-link">
                    <i className="nav-icon fas fa-file-alt" />
                    <p>รายงานการขาย</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/report-sum-sale-per-day" className="nav-link">
                    <i className="nav-icon fas fa-calendar" />
                    <p>สรุปยอดขายรายวัน</p>
                  </Link>
                </li>
                <li className="nav-item">
                  <Link href="/backoffice/report-sum-sale-per-month" className="nav-link">
                    <i className="nav-icon fas fa-calendar" />
                    <p>สรุปยอดขายรายเดือน</p>
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
