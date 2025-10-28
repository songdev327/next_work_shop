'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import MyModal from '../components/MyModal';
import axios from 'axios';
import config from '../../config';

type Role = 'superadmin' | 'admin' | 'user';

export default function UserPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [id, setId] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [levelOptions, setLevelOptions] = useState<string[]>(['admin', 'user']);
  const [levelSelected, setLevelSelected] = useState<string>('admin');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<number>(0);

  const [shops, setShops] = useState<any[]>([]);
  const [shopId, setShopId] = useState<number | null>(null);
  const [shopName, setShopName] = useState<string>('');
  const [role, setRole] = useState<Role>('admin');

  // โหลดบริบทผู้ใช้ที่ล็อกอิน
  useEffect(() => {
    const uid = Number(localStorage.getItem('next_user_id') || '0');
    const lvl = (localStorage.getItem('next_level') || 'admin') as Role;
    const sId = Number(localStorage.getItem('shopId') || '0');
    const sName = localStorage.getItem('shopName') || '';

    setCurrentUserId(uid);
    setRole(lvl);

    if (lvl === 'superadmin') {
      setShopId(null);        // ให้เลือกเอง
      fetchShops();
      fetchData(undefined);   // ดูได้ทั้งหมด หรือจะรอให้เลือก shop ก่อนก็ได้
      setLevelOptions(['superadmin', 'admin', 'user']); // superadmin สร้างได้ทุกระดับ
    } else {
      setShopId(sId || null); // ล็อกด้วย shop ของตัวเอง
      setShopName(sName);
      fetchData(sId || undefined); // โหลดเฉพาะร้านตัวเอง
    }
  }, []);

  const fetchShops = async () => {
    try {
      const res = await axios.get(config.apiServer + '/api/shop/list');
      setShops(res.data.results);
    } catch (e: any) {
      Swal.fire({ title: 'error', text: e.message, icon: 'error' });
    }
  };

  // โหลดรายชื่อผู้ใช้ (กรองตาม shopId เมื่อมี)
  const fetchData = async (sId?: number) => {
    try {
      const qs = sId ? `?shopId=${sId}` : '';
      const response = await axios.get(config.apiServer + '/api/user/list' + qs);
      setUsers(response.data.results);
    } catch (e: any) {
      Swal.fire({ title: 'error', text: e.message, icon: 'error' });
    }
  };

  const handleSave = async () => {
    try {
      // บังคับมี shopId สำหรับ admin/user และตอน superadmin สร้าง
      if (!shopId) {
        Swal.fire({ icon: 'warning', title: 'กรุณาเลือกร้าน', timer: 1200, showConfirmButton: false });
        return;
      }

      const payload = {
        id,
        name,
        level: levelSelected,
        username,
        password,
        shopId, // บันทึกผูกกับร้านที่กำลังทำงาน
      };

      if (id === 0) {
        await axios.post(config.apiServer + '/api/user/create', payload);
      } else {
        await axios.put(config.apiServer + '/api/user/update', payload);
        setId(0);
      }

      // รีเฟรชตามร้านปัจจุบัน
      fetchData(shopId || undefined);
      document.getElementById('modalUser_btnClose')?.click();
    } catch (e: any) {
      Swal.fire({ title: 'error', text: e.message, icon: 'error' });
    }
  };

  const handleClearForm = () => {
    setId(0);
    setName('');
    setLevelSelected(role === 'superadmin' ? 'admin' : 'admin'); // ดีฟอลต์เป็น admin
    setUsername('');
    setPassword('');
    // shopId คงตามบริบท (admin/user ล็อกอยู่แล้ว)
  };

  const handleEdit = (id: number) => {
    setId(id);
    const user = users.find((u) => u.id === id);
    setName(user.name);
    setLevelSelected(user.level);
    setUsername(user.username);
    setPassword(user.password || ''); // ถ้า list ไม่ส่ง password มาก็ปล่อยว่างไว้
    // superadmin อาจแก้ร้านของ user ได้:
    if (role === 'superadmin' && user.shopId) setShopId(user.shopId);
  };

  const handleDelete = async (id: number) => {
    try {
      const button = await Swal.fire({
        title: 'ยืนยันการลบ',
        text: 'คุณต้องการลบผู้ใช้งานนี้หรือไม่?',
        icon: 'warning',
        showCancelButton: true,
        showConfirmButton: true,
      });
      if (button.isConfirmed) {
        await axios.delete(config.apiServer + '/api/user/remove/' + id);
        fetchData(shopId || undefined);
      }
    } catch (e) {
      Swal.fire({ 
        title: 'error', 
        text: e , 
        icon: 'error' 
      });
    }
  };

  // เมื่อ superadmin เปลี่ยนร้านใน dropdown
  const handleChangeShop = (val: string) => {
    const sId = Number(val) || 0;
    setShopId(sId || null);
    fetchData(sId || undefined);
  };

  return (
    <div className="card mt-3">
      <div className="card-header">
        ผู้ใช้งาน
        <span className="badge bg-info text-dark ml-2">
          [{shopId ?? '-'}] {shopName || '-'}
        </span>
      </div>
      <div className="card-body">
        <button
          className="btn btn-primary"
          data-bs-toggle="modal"
          data-bs-target="#modalUser"
          onClick={handleClearForm}
        >
          <i className="fa fa-plus me-2" />
          เพิ่มผู้ใช้งาน
        </button>

        {/* ถ้า superadmin ให้เลือกดูตามร้านได้ */}
        {role === 'superadmin' ? (
          <div className="mt-3">
            <div>เลือกร้าน (สำหรับแสดง/จัดการผู้ใช้)</div>
            <select className="form-control" value={shopId ?? ''} onChange={(e) => handleChangeShop(e.target.value)}>
              <option value="">-- ทุกร้าน --</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{`[${s.id}] ${s.name}`}</option>
              ))}
            </select>
          </div>
        ) : (
          // admin/user: แสดงชื่อร้าน read-only เพื่อกันพลาด
          <div className="mt-3">
            <div>ร้านปัจจุบัน</div>
            <input className="form-control" value={shopName} readOnly />
          </div>
        )}

        <table className="table table-bordered table-striped mt-3">
          <thead>
            <tr>
              <th>ชื่อ</th>
              <th>username</th>
              <th>ระดับผู้ใช้งาน</th>
              {role === 'superadmin' && <th>ร้าน</th>}
              <th style={{ width: '110px' }}></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.username}</td>
                <td>{user.level}</td>
                {role === 'superadmin' && <td>{user.Shop?.name || `#${user.shopId}`}</td>}
                <td className="text-center">
                  {currentUserId !== user.id && (
                    <>
                      <button
                        className="btn btn-primary me-2"
                        data-bs-toggle="modal"
                        data-bs-target="#modalUser"
                        onClick={() => handleEdit(user.id)}
                      >
                        <i className="fa fa-edit" />
                      </button>
                      <button className="btn btn-danger" onClick={() => handleDelete(user.id)}>
                        <i className="fa fa-trash" />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <MyModal id="modalUser" title="ผู้ใช้งาน">
        <div>ชื่อ</div>
        <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} />

        <div className="mt-3">ระดับผู้ใช้งาน</div>
        <select className="form-control" value={levelSelected} onChange={(e) => setLevelSelected(e.target.value)}>
          {levelOptions.map((lv) => (
            <option key={lv} value={lv}>{lv}</option>
          ))}
        </select>

        {/* superadmin เลือกร้านได้ / admin-user แสดงชื่อร้านอย่างเดียว */}
        {role === 'superadmin' ? (
          <>
            <div className="mt-3">เลือกร้าน</div>
            <select className="form-control" value={shopId ?? ''} onChange={(e) => setShopId(parseInt(e.target.value))}>
              <option value="">-- เลือกร้าน --</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {`[${s.id}] ${s.name}`}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <div className="mt-3">ร้าน</div>
            <input className="form-control" value={shopName} readOnly />
          </>
        )}

        <div className="mt-3">username</div>
        <input className="form-control" value={username} onChange={(e) => setUsername(e.target.value)} />

        <div className="mt-3">password</div>
        <input className="form-control" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        <button className="btn btn-primary mt-3" onClick={handleSave}>
          <i className="fa fa-check me-2" />
          บันทึก
        </button>
      </MyModal>
    </div>
  );
}
